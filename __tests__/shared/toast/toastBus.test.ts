import { TOAST_CONFIG } from '../../../src/constants';
import { getActiveToasts, toast } from '../../../src/shared/toast';

describe('toastBus', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    toast.clear();
  });

  afterEach(() => {
    toast.clear();
    jest.useRealTimers();
  });

  it('emits typed toast variants and auto-dismisses after duration', () => {
    toast.info('Filters cleared');
    expect(getActiveToasts()).toHaveLength(1);
    expect(getActiveToasts()[0]).toMatchObject({
      type: 'info',
      message: 'Filters cleared',
      durationMs: TOAST_CONFIG.DEFAULT_DURATION_MS,
    });

    jest.advanceTimersByTime(TOAST_CONFIG.DEFAULT_DURATION_MS);
    expect(getActiveToasts()).toHaveLength(0);

    toast.error('Server unavailable');
    expect(getActiveToasts()[0].durationMs).toBe(TOAST_CONFIG.ERROR_DURATION_MS);

    jest.advanceTimersByTime(TOAST_CONFIG.ERROR_DURATION_MS - 1);
    expect(getActiveToasts()).toHaveLength(1);

    jest.advanceTimersByTime(1);
    expect(getActiveToasts()).toHaveLength(0);
  });

  it('deduplicates identical toasts and enforces MAX_VISIBLE cap', () => {
    toast.warning('Slow connection');
    toast.warning('Slow connection');
    expect(getActiveToasts()).toHaveLength(1);

    toast.success('Refreshed', { id: 'custom-1' });
    toast.info('Notice 2', { id: 'custom-2' });
    toast.error('Error 3', { id: 'custom-3' });

    expect(getActiveToasts()).toHaveLength(TOAST_CONFIG.MAX_VISIBLE);
    expect(getActiveToasts().map(item => item.id)).toEqual([
      'custom-3',
      'custom-2',
    ]);
  });

  it('ignores blank messages and supports manual hide and sticky durationMs=0', () => {
    expect(toast.info('   ')).toBe('');
    expect(getActiveToasts()).toHaveLength(0);

    const id = toast.show({
      type: 'success',
      message: 'Pinned notice',
      durationMs: 0,
    });

    jest.advanceTimersByTime(60000);
    expect(getActiveToasts()).toHaveLength(1);

    toast.hide(id);
    expect(getActiveToasts()).toHaveLength(0);
  });
});
