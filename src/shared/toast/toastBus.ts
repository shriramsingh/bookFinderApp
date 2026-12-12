import { TOAST_CONFIG } from '../../constants';
import { ToastItem, ToastOptions, ToastType } from './toast.types';

type ToastListener = (items: readonly ToastItem[]) => void;

const listeners = new Set<ToastListener>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

let activeToasts: ToastItem[] = [];
let toastCounter = 0;

function emit(): void {
  const snapshot = activeToasts;
  listeners.forEach(listener => listener(snapshot));
}

function clearTimer(id: string): void {
  const existing = timers.get(id);
  if (existing !== undefined) {
    clearTimeout(existing);
    timers.delete(id);
  }
}

function hide(id: string): void {
  clearTimer(id);
  const next = activeToasts.filter(item => item.id !== id);
  if (next.length !== activeToasts.length) {
    activeToasts = next;
    emit();
  }
}

function clear(): void {
  timers.forEach(timer => clearTimeout(timer));
  timers.clear();
  if (activeToasts.length > 0) {
    activeToasts = [];
    emit();
  }
}

function show(options: ToastOptions): string {
  const message = options.message.trim();
  if (!message) {
    return '';
  }

  const type: ToastType = options.type ?? 'info';
  const defaultDuration =
    type === 'error'
      ? TOAST_CONFIG.ERROR_DURATION_MS
      : TOAST_CONFIG.DEFAULT_DURATION_MS;
  const durationMs = options.durationMs ?? defaultDuration;

  const existingDuplicate = activeToasts.find(item =>
    options.id
      ? item.id === options.id
      : item.type === type && item.message === message,
  );

  const id =
    options.id ?? existingDuplicate?.id ?? `toast-${++toastCounter}`;

  if (existingDuplicate) {
    clearTimer(existingDuplicate.id);
  }

  const nextItem: ToastItem = {
    id,
    type,
    title: options.title?.trim() || undefined,
    message,
    durationMs,
    action: options.action,
    createdAt: Date.now(),
  };

  const withoutDuplicate = activeToasts.filter(item => item.id !== id);
  const nextList = [nextItem, ...withoutDuplicate];

  const retained = nextList.slice(0, TOAST_CONFIG.MAX_VISIBLE);
  const evicted = nextList.slice(TOAST_CONFIG.MAX_VISIBLE);
  evicted.forEach(item => clearTimer(item.id));

  activeToasts = retained;
  emit();

  if (durationMs > 0) {
    const timer = setTimeout(() => {
      hide(id);
    }, durationMs);
    timers.set(id, timer);
  }

  return id;
}

type ShorthandOptions = Omit<ToastOptions, 'type' | 'message'>;

function createVariantEmitter(type: ToastType) {
  return (message: string, options?: ShorthandOptions): string =>
    show({ ...options, type, message });
}

export function subscribeToToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener(activeToasts);
  return () => {
    listeners.delete(listener);
  };
}

export function getActiveToasts(): readonly ToastItem[] {
  return activeToasts;
}

export const toast = {
  show,
  info: createVariantEmitter('info'),
  success: createVariantEmitter('success'),
  warning: createVariantEmitter('warning'),
  error: createVariantEmitter('error'),
  hide,
  clear,
} as const;
