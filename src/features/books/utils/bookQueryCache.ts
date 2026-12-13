import { CACHE_CONFIG } from '../../../constants';
import { Book } from '../types/book.types';

export interface CachedBookQueryEntry {
  items: Book[];
  totalCount: number;
  nextPage: number | null;
  loadedPages: number[];
  seenIds: number[];
  seenWorkKeys?: string[];
  duplicatesRemoved?: number;
  cachedAt: number;
}

export interface BookQueryCache {
  get: (signature: string) => CachedBookQueryEntry | null;
  set: (signature: string, entry: CachedBookQueryEntry) => void;
  delete: (signature: string) => void;
  clear: () => void;
}

export function createBookQueryCache(options?: {
  ttlMs?: number;
  maxEntries?: number;
  maxItemsPerEntry?: number;
}): BookQueryCache {
  const ttlMs = options?.ttlMs ?? CACHE_CONFIG.TTL_MS;
  const maxEntries = options?.maxEntries ?? CACHE_CONFIG.MAX_ENTRIES;
  const maxItemsPerEntry =
    options?.maxItemsPerEntry ?? CACHE_CONFIG.MAX_ITEMS_PER_ENTRY;
  const store = new Map<string, CachedBookQueryEntry>();

  return {
    get(signature: string): CachedBookQueryEntry | null {
      const entry = store.get(signature);
      if (!entry) {
        return null;
      }

      if (Date.now() - entry.cachedAt > ttlMs) {
        store.delete(signature);
        return null;
      }

      // Refresh LRU recency.
      store.delete(signature);
      store.set(signature, entry);
      return entry;
    },

    set(signature: string, entry: CachedBookQueryEntry): void {
      // Bound cached item count per key so deep pagination does not retain unbounded memory.
      if (entry.items.length > maxItemsPerEntry) {
        return;
      }

      store.delete(signature);
      store.set(signature, entry);

      while (store.size > maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey === undefined) {
          break;
        }
        store.delete(oldestKey);
      }
    },

    delete(signature: string): void {
      store.delete(signature);
    },

    clear(): void {
      store.clear();
    },
  };
}
