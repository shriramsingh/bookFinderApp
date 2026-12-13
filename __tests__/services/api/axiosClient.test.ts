import NetInfo from '@react-native-community/netinfo';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { API_CONFIG, HTTP_STATUS, STRINGS } from '../../../src/constants';
import {
  AppApiError,
  createApiClient,
  isAbortError,
  isTimeoutAxiosError,
  normalizeAxiosError,
} from '../../../src/services/api';
import { resetNetworkStatusForTests } from '../../../src/services/network';
import { getActiveToasts, toast } from '../../../src/shared/toast';

describe('axiosClient & apiError', () => {
  afterEach(() => {
    toast.clear();
    resetNetworkStatusForTests();
    jest.restoreAllMocks();
  });

  it('configures baseURL and timeout from API_CONFIG', () => {
    const client = createApiClient();
    expect(client.defaults.baseURL).toBe(API_CONFIG.BASE_URL);
    expect(client.defaults.timeout).toBe(API_CONFIG.TIMEOUT_MS);
  });

  it('serializes spaces as %20 and preserves literal commas in query URLs', () => {
    const client = createApiClient();
    const uri = client.getUri({
      url: '/books/',
      params: {
        search: 'sherlock holmes',
        languages: 'en,fr',
        ids: '1342,11,84',
        page: 2,
      },
    });

    expect(uri).toBe(
      'https://gutendex.com/books/?search=sherlock%20holmes&languages=en,fr&ids=1342,11,84&page=2',
    );
  });

  it('strips undefined, null, and empty string params in request interceptor', async () => {
    const client = createApiClient();
    let capturedParams: Record<string, unknown> | undefined;

    client.defaults.adapter = async config => {
      capturedParams = config.params as Record<string, unknown>;
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      };
    };

    await client.get('/books/', {
      params: {
        search: 'holmes',
        page: undefined,
        languages: null,
        topic: '',
      },
    });

    expect(capturedParams).toEqual({ search: 'holmes' });
  });

  it('normalizes canceled requests as non-retryable ABORTED AppApiError', () => {
    const canceled = new axios.CanceledError('aborted');
    const normalized = normalizeAxiosError(canceled);

    expect(normalized).toBeInstanceOf(AppApiError);
    expect(normalized.code).toBe('ABORTED');
    expect(normalized.isRetryable).toBe(false);
    expect(normalized.message).toBe(STRINGS.errors.aborted);
    expect(isAbortError(normalized)).toBe(true);
  });

  it('normalizes timeout errors as retryable TIMEOUT AppApiError', () => {
    const timeoutErr = new AxiosError('timeout', 'ECONNABORTED');
    const normalized = normalizeAxiosError(timeoutErr);

    expect(normalized.code).toBe('TIMEOUT');
    expect(normalized.isRetryable).toBe(true);
    expect(normalized.message).toBe(STRINGS.errors.timeout);
  });

  it('distinguishes OFFLINE vs SERVER_UNREACHABLE for non-response failures', async () => {
    const networkErr = new AxiosError('Network Error', 'ERR_NETWORK');

    const offlineErr = normalizeAxiosError(networkErr, {
      isDeviceOffline: true,
    });
    expect(offlineErr.code).toBe('OFFLINE');
    expect(offlineErr.isRetryable).toBe(true);
    expect(offlineErr.message).toBe(STRINGS.errors.offline);

    const serverErr = normalizeAxiosError(networkErr, {
      isDeviceOffline: false,
    });
    expect(serverErr.code).toBe('SERVER_UNREACHABLE');
    expect(serverErr.isRetryable).toBe(true);
    expect(serverErr.message).toBe(STRINGS.errors.serverUnreachable);

    const client = createApiClient();
    client.defaults.adapter = async config => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    };

    jest.spyOn(NetInfo, 'fetch').mockResolvedValueOnce({
      type: 'none',
      isConnected: false,
      isInternetReachable: false,
      details: null,
    } as never);
    await expect(client.get('/books/')).rejects.toMatchObject({
      code: 'OFFLINE',
      message: STRINGS.errors.offline,
    });

    jest.spyOn(NetInfo, 'fetch').mockResolvedValueOnce({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: true,
      details: null,
    } as never);
    await expect(client.get('/books/')).rejects.toMatchObject({
      code: 'SERVER_UNREACHABLE',
      message: STRINGS.errors.serverUnreachable,
    });
  });

  it('normalizes Android OkHttp ERR_NETWORK after elapsed timeout or native timeout text as TIMEOUT', () => {
    const networkErr = new AxiosError('Network Error', 'ERR_NETWORK');
    const normalized = normalizeAxiosError(networkErr, {
      elapsedMs: 45000,
      timeoutMs: 45000,
    });

    expect(normalized.code).toBe('TIMEOUT');
    expect(normalized.isRetryable).toBe(true);
    expect(normalized.message).toBe(STRINGS.errors.timeout);

    const okhttpTimeoutErr = new AxiosError('Network Error', 'ERR_NETWORK');
    okhttpTimeoutErr.request = { _response: 'Read timed out' };
    expect(isTimeoutAxiosError(okhttpTimeoutErr)).toBe(true);
    expect(normalizeAxiosError(okhttpTimeoutErr).code).toBe('TIMEOUT');
  });

  it('normalizes 5xx, 429, 404, and 4xx responses appropriately', () => {
    const serverErr = new AxiosError('Server Error', 'ERR_BAD_RESPONSE', undefined, undefined, {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: {},
    });
    expect(normalizeAxiosError(serverErr).code).toBe('SERVER');
    expect(normalizeAxiosError(serverErr).message).toBe(
      STRINGS.errors.server(503),
    );
    expect(normalizeAxiosError(serverErr).isRetryable).toBe(true);

    const rateLimitErr = new AxiosError('Too Many', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: HTTP_STATUS.TOO_MANY_REQUESTS,
      statusText: 'Too Many Requests',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: {},
    });
    expect(normalizeAxiosError(rateLimitErr).code).toBe('RATE_LIMITED');
    expect(normalizeAxiosError(rateLimitErr).isRetryable).toBe(true);

    const notFoundErr = new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: HTTP_STATUS.NOT_FOUND,
      statusText: 'Not Found',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { detail: 'No Book matches the given query.' },
    });
    const normalizedNotFound = normalizeAxiosError(notFoundErr);
    expect(normalizedNotFound.code).toBe('NOT_FOUND');
    expect(normalizedNotFound.message).toBe('No Book matches the given query.');
    expect(normalizedNotFound.isRetryable).toBe(false);

    const clientErr = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: HTTP_STATUS.BAD_REQUEST,
      statusText: 'Bad Request',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { detail: 'Invalid page.' },
    });
    const normalizedClient = normalizeAxiosError(clientErr);
    expect(normalizedClient.code).toBe('CLIENT');
    expect(normalizedClient.message).toBe('Invalid page.');
    expect(normalizedClient.isRetryable).toBe(false);
  });

  it('emits error or warning toast on server failures when showErrorToast is enabled', async () => {
    const client = createApiClient();

    client.defaults.adapter = async config => {
      throw new AxiosError('Server down', 'ERR_BAD_RESPONSE', config, undefined, {
        status: 503,
        statusText: 'Service Unavailable',
        headers: new AxiosHeaders(),
        config,
        data: {},
      });
    };

    await expect(
      client.get('/books/', { showErrorToast: true }),
    ).rejects.toMatchObject({ code: 'SERVER' });

    expect(getActiveToasts()[0]).toMatchObject({
      type: 'error',
      message: STRINGS.errors.server(503),
    });

    client.defaults.adapter = async config => {
      throw new AxiosError('Rate limited', 'ERR_BAD_REQUEST', config, undefined, {
        status: HTTP_STATUS.TOO_MANY_REQUESTS,
        statusText: 'Too Many Requests',
        headers: new AxiosHeaders(),
        config,
        data: {},
      });
    };

    await expect(
      client.get('/books/', { showErrorToast: true }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });

    expect(getActiveToasts()[0]).toMatchObject({
      type: 'warning',
      message: STRINGS.errors.rateLimited,
    });
  });
});
