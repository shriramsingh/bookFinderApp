import NetInfo from '@react-native-community/netinfo';
import {
  API_ENDPOINTS,
  API_RETRY_CONFIG,
  API_SORT_VALUES,
  STRINGS,
} from '../../../../src/constants';
import { fetchBooks } from '../../../../src/features/books/api/booksApi';
import { AppApiError, axiosClient } from '../../../../src/services/api';
import {
  isCachedDeviceOffline,
  resetNetworkStatusForTests,
} from '../../../../src/services/network';
import { getActiveToasts, toast } from '../../../../src/shared/toast';
import { makeBooksResponseDto, sherlockBookDto } from '../../../fixtures/bookFixtures';

describe('booksApi', () => {
  afterEach(() => {
    toast.clear();
    resetNetworkStatusForTests();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('omits default sort=popular, languages=all, and page=1 while forwarding search and signal', async () => {
    const controller = new AbortController();
    const getSpy = jest.spyOn(axiosClient, 'get').mockResolvedValueOnce({
      data: makeBooksResponseDto([sherlockBookDto], null, 1),
    });

    const page = await fetchBooks({
      search: '  sherlock holmes  ',
      page: 1,
      languages: 'all',
      sort: API_SORT_VALUES.POPULAR,
      signal: controller.signal,
    });

    expect(getSpy).toHaveBeenCalledWith(API_ENDPOINTS.BOOKS, {
      params: {
        search: 'sherlock holmes',
        page: undefined,
        languages: undefined,
        sort: undefined,
        topic: undefined,
        ids: undefined,
      },
      signal: controller.signal,
    });
    expect(page.items).toHaveLength(1);
    expect(page.items[0].id).toBe(1661);
  });

  it('forwards explicit pagination, language, sort, topic, and ids params', async () => {
    const getSpy = jest.spyOn(axiosClient, 'get').mockResolvedValueOnce({
      data: makeBooksResponseDto(
        [sherlockBookDto],
        'https://gutendex.com/books/?page=3',
        100,
      ),
    });

    const page = await fetchBooks({
      search: '',
      page: 2,
      languages: 'en,fr',
      sort: API_SORT_VALUES.DESCENDING,
      topic: 'mystery',
      ids: '1661,1342',
    });

    expect(getSpy).toHaveBeenCalledWith(API_ENDPOINTS.BOOKS, {
      params: {
        search: undefined,
        page: 2,
        languages: 'en,fr',
        sort: 'descending',
        topic: 'mystery',
        ids: '1661,1342',
      },
      signal: undefined,
    });
    expect(page.nextPage).toBe(3);
    expect(page.totalCount).toBe(100);
  });

  it('retries once on transient 503 server error and succeeds on retry', async () => {
    jest.useFakeTimers();

    const getSpy = jest
      .spyOn(axiosClient, 'get')
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER',
          status: 503,
          message: 'Service busy',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        data: makeBooksResponseDto([sherlockBookDto], null, 1),
      });

    const promise = fetchBooks({ search: 'sherlock' });
    await jest.advanceTimersByTimeAsync(API_RETRY_CONFIG.RETRY_DELAY_MS);
    const page = await promise;

    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].id).toBe(1661);
    expect(getActiveToasts()[0]?.message).toBe(
      STRINGS.toast.messages.serverRetryWarning,
    );
  });

  it('does not retry 4xx errors and aborts immediately during retry delay', async () => {
    jest.useFakeTimers();

    const clientErr = new AppApiError({
      code: 'CLIENT',
      status: 400,
      message: 'Bad request',
      isRetryable: false,
    });
    const getSpy = jest
      .spyOn(axiosClient, 'get')
      .mockRejectedValueOnce(clientErr);

    await expect(fetchBooks({ search: 'bad' })).rejects.toBe(clientErr);
    expect(getSpy).toHaveBeenCalledTimes(1);

    const controller = new AbortController();
    getSpy.mockRejectedValueOnce(
      new AppApiError({
        code: 'SERVER',
        status: 503,
        message: 'Busy',
        isRetryable: true,
      }),
    );

    const abortedPromise = fetchBooks({
      search: 'abort-mid-retry',
      signal: controller.signal,
    });
    await Promise.resolve();
    controller.abort();

    await expect(abortedPromise).rejects.toMatchObject({ code: 'ABORTED' });
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('respects skipTransientRetry and timeoutMs overrides', async () => {
    const serverErr = new AppApiError({
      code: 'SERVER',
      status: 503,
      message: 'Busy',
      isRetryable: true,
    });
    const getSpy = jest
      .spyOn(axiosClient, 'get')
      .mockRejectedValueOnce(serverErr);

    await expect(
      fetchBooks({
        search: 'sherlock',
        timeoutMs: 12000,
        skipTransientRetry: true,
      }),
    ).rejects.toBe(serverErr);

    expect(getSpy).toHaveBeenCalledWith(API_ENDPOINTS.BOOKS, {
      params: expect.objectContaining({ search: 'sherlock' }),
      signal: undefined,
      timeout: 12000,
    });
    expect(getSpy).toHaveBeenCalledTimes(1);
  });

  it('fails fast with OFFLINE when device connectivity is known offline', async () => {
    let listener: ((state: unknown) => void) | undefined;
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation(cb => {
      listener = cb as (state: unknown) => void;
      return jest.fn();
    });
    const getSpy = jest.spyOn(axiosClient, 'get');

    isCachedDeviceOffline();
    listener?.({ isConnected: false, isInternetReachable: false });

    await expect(fetchBooks({ search: 'sherlock' })).rejects.toMatchObject({
      code: 'OFFLINE',
      message: STRINGS.errors.offline,
    });
    expect(getSpy).not.toHaveBeenCalled();
  });

  it('skips automatic transient retry if initial attempt already exceeded retry time budget', async () => {
    const serverErr = new AppApiError({
      code: 'SERVER',
      status: 504,
      message: STRINGS.errors.server(504),
      isRetryable: true,
    });
    const getSpy = jest
      .spyOn(axiosClient, 'get')
      .mockRejectedValueOnce(serverErr);
    jest
      .spyOn(Date, 'now')
      .mockReturnValueOnce(1000)
      .mockReturnValueOnce(1000 + API_RETRY_CONFIG.MAX_ELAPSED_FOR_RETRY_MS + 500);

    await expect(fetchBooks({ search: 'slow' })).rejects.toBe(serverErr);
    expect(getSpy).toHaveBeenCalledTimes(1);
  });
});
