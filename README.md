# BookFinder

A modular React Native + TypeScript **Book Search** application powered by the [Gutendex (Project Gutenberg) API](https://gutendex.com/books/).

Built with feature-scoped architecture, a resilient Axios + connectivity layer, responsive multi-device UI, strict TypeScript separation, and an isolated unit/component/integration test suite.

- **Standalone Android APK (`v1.0.0`):** [Download `app-release.apk`](https://github.com/shriramsingh/bookFinderApp/releases/download/v1.0.0/app-release.apk) · [Release Notes](https://github.com/shriramsingh/bookFinderApp/releases/tag/v1.0.0)

---

## Core Capabilities

| Requirement | Implementation |
| :--- | :--- |
| Top search bar & debounced querying | [SearchBar.tsx](src/features/books/components/SearchBar.tsx), `400 ms` debounce via [useDebounce.ts](src/shared/hooks/useDebounce.ts), instant `0 ms` clear/reset bypass |
| Gutendex API + parameters | `search`, multi-select `languages`, curated `topic`, `sort` (`popular`, `ascending`, `descending`), `ids` (auto-routed on numeric/comma queries), and `page`, with literal comma serialization in [axiosClient.ts](src/services/api/axiosClient.ts) |
| Virtualized `FlatList` rows | [BookSearchScreen.tsx](src/features/books/screens/BookSearchScreen.tsx) & [BookCard.tsx](src/features/books/components/BookCard.tsx) showing cover thumbnail, cleaned title, author, language badge(s), `#ID`, and download count |
| Infinite scroll & deduplication | `onEndReachedThreshold={0.4}`, [BookListFooter.tsx](src/features/books/components/BookListFooter.tsx), synchronous `isFetchingMoreRef` lock + `loadedPagesRef` + dual-key `seenIdsRef`/`seenWorkKeysRef` dedupe with bounded empty-page auto-advance in [useBookSearch.ts](src/features/books/hooks/useBookSearch.ts) |
| Outdated request cancellation | Immediate `AbortController` cancellation on query/filter divergence + monotonic `requestSeqRef` sequence check |
| Loading, empty, error, retry & EOL states | [ListStateView.tsx](src/features/books/components/ListStateView.tsx) (`Clear Filters (Keep Search)` + full reset recovery), inline footer retry, pull-to-refresh error banner, and end-of-list indicator |
| Safe-area & smooth scrolling | `SafeAreaProvider`, `SafeAreaView`, `useSafeAreaInsets`, `React.memo`, exact `getItemLayout`, and `removeClippedSubviews` on Android |

---

## Key Features

- **Search & Gutenberg ID Lookup**: Text queries hit `?search=<query>`; numeric or comma-separated IDs (e.g., `1342` or `1342, 11, 84`) automatically route to `?ids=` via [bookSearchHelpers.ts](src/features/books/utils/bookSearchHelpers.ts). Clearing the search bar or resetting filters bypasses the `400 ms` debounce for instant restoration.
- **Canonical Duplicate Suppression**: Deduplicates repeated Project Gutenberg editions of the same work + language set across pages (`seenIdsRef` + `buildBookWorkKey`), cleans MARC `$b` title metadata in [bookMapper.ts](src/features/books/utils/bookMapper.ts), shows hidden-duplicate summary counts, auto-advances past all-duplicate pages, and preserves distinct edition IDs on explicit `ids` lookups.
- **Scalable Filter & Sort UX**: Two-row adaptive toolbar ([FilterBar.tsx](src/features/books/components/FilterBar.tsx)) with pinned `Filters (N)` badge, split active Sort pill (`Sort: ID ↑ | ×`), one-tap `Reset`, and wrapping removable chips (`English, French ×`, `Topic: Children ×`) without horizontal truncation; Bottom Sheet ([FilterSortModal.tsx](src/features/books/components/FilterSortModal.tsx)) supports `Sort By`, multi-select `Languages (Multi-select)` across 8 major Gutenberg languages, and 8 curated `Topic` chips (`Children`, `Fiction`, `Mystery`, `Adventure`, `History`, `Science`, `Poetry`, `Philosophy`).
- **Context-Aware Errors & Offline Auto-Recovery**: Integrates `@react-native-community/netinfo` ([networkStatus.ts](src/services/network/networkStatus.ts)) with [apiError.ts](src/services/api/apiError.ts) so the UI distinguishes **`OFFLINE`** (`"No internet connection"` + header `Offline` badge), **`SERVER_UNREACHABLE`**, **`TIMEOUT`**, **`SERVER`** (`5xx`), **`RATE_LIMITED`** (`429`), **`NOT_FOUND`** (`404`), and **`CLIENT`** (`4xx`). Transient `SERVER_UNREACHABLE`/`TIMEOUT` failures upgrade to `OFFLINE` if connectivity drops mid-request and auto-retry once the device comes back online.
- **Responsive Across Devices & Orientations**: Powered by [useResponsiveLayout.ts](src/shared/hooks/useResponsiveLayout.ts):
  - **Narrow phones (`< 360dp`)**: Compact cover sizing (`58×87`), tighter horizontal spacing, and `2` visible language badges + overflow count.
  - **Standard phones**: Single-column cards (`CARD_HEIGHT = 132`) with crisp framed cover art ([BookCoverImage.tsx](src/shared/components/BookCoverImage.tsx)).
  - **Tablets & wide landscape (`>= 680dp` usable width)**: Centered `760dp` max-width container, **2-column `FlatList` grid**, centered `600dp` [BottomSheetModal.tsx](src/shared/components/BottomSheetModal.tsx) sheets, side-by-side detail CTA buttons, and edge-to-edge header backgrounds respecting horizontal notch insets.
- **Bounded Session Cache & Global Toasts**: In-memory LRU TTL cache ([bookQueryCache.ts](src/features/books/utils/bookQueryCache.ts): `180s` TTL, max `20` queries, max `64` items/entry; bypassed on pull-to-refresh and explicit retry) plus a safe-area-aware animated [ToastHost.tsx](src/shared/toast/ToastHost.tsx) for server notices, fallback alerts, and back-online recovery.
- **Book Detail Modal**: Full title, author lifespan years, full language names (`English (EN)`), downloads, Gutenberg ID, deduplicated `Subjects` tags, and external Reader / EPUB links via `Linking` ([BookDetailModal.tsx](src/features/books/components/BookDetailModal.tsx)).

---

## Architecture & Project Structure

```text
BookFinder/
├── index.js
├── jest.config.js
├── jest.setup.js                     # Global @react-native-community/netinfo Jest mock setup
├── __tests__/                        # Isolated test suites & fixtures mirroring src/
│   ├── App.test.tsx
│   ├── fixtures/bookFixtures.ts
│   ├── services/api/axiosClient.test.ts
│   ├── shared/
│   │   ├── components/
│   │   │   ├── BookCoverImage.test.tsx
│   │   │   └── ErrorBoundary.test.tsx
│   │   ├── hooks/
│   │   │   ├── useDebounce.test.ts
│   │   │   └── useResponsiveLayout.test.ts
│   │   ├── toast/
│   │   │   ├── ToastHost.test.tsx
│   │   │   └── toastBus.test.ts
│   │   └── utils/formatters.test.ts
│   └── features/books/
│       ├── api/booksApi.test.ts
│       ├── components/
│       │   ├── BookCard.test.tsx
│       │   ├── BookDetailModal.test.tsx
│       │   ├── BookListFooter.test.tsx
│       │   ├── FilterBar.test.tsx
│       │   ├── FilterSortModal.test.tsx
│       │   ├── ListStateView.test.tsx
│       │   └── SearchBar.test.tsx
│       ├── hooks/useBookSearch.test.ts
│       ├── screens/BookSearchScreen.test.tsx
│       └── utils/
│           ├── bookMapper.test.ts
│           ├── bookQueryCache.test.ts
│           └── bookSearchHelpers.test.ts
└── src/
    ├── App.tsx
    ├── constants/                    # Zero hardcoding: API config, layout breakpoints, UI strings
    │   ├── api.ts
    │   ├── app.ts
    │   ├── strings.ts
    │   └── index.ts
    ├── services/
    │   ├── api/                      # Axios instance, query serializer, interceptors & UiErrorState
    │   │   ├── axiosClient.ts
    │   │   ├── apiError.ts
    │   │   └── index.ts
    │   └── network/                  # NetInfo connectivity monitor & online/offline recovery
    │       ├── networkStatus.ts
    │       └── index.ts
    ├── theme/                        # Design tokens (colors, spacing, radius, typography)
    ├── shared/                       # Reusable UI primitives, hooks, toast module & formatters
    │   ├── components/
    │   │   ├── BookCoverImage.tsx
    │   │   ├── BottomSheetModal.tsx
    │   │   └── ErrorBoundary.tsx
    │   ├── hooks/
    │   │   ├── useDebounce.ts
    │   │   └── useResponsiveLayout.ts
    │   ├── toast/
    │   │   ├── ToastHost.tsx
    │   │   ├── index.ts
    │   │   ├── toast.types.ts
    │   │   ├── toastBus.ts
    │   │   └── useToast.ts
    │   └── utils/formatters.ts
    └── features/books/               # Domain-scoped book search feature
        ├── api/booksApi.ts
        ├── types/book.types.ts
        ├── utils/
        │   ├── bookMapper.ts
        │   ├── bookQueryCache.ts
        │   └── bookSearchHelpers.ts
        ├── hooks/useBookSearch.ts
        ├── components/
        │   ├── BookCard.tsx
        │   ├── BookDetailModal.tsx
        │   ├── BookListFooter.tsx
        │   ├── FilterBar.tsx
        │   ├── FilterSortModal.tsx
        │   ├── ListStateView.tsx
        │   └── SearchBar.tsx
        └── screens/BookSearchScreen.tsx
```

---

## Key Technical Decisions

1. **Tiered Timeouts, Literal Comma Serialization & Combined Failover (`src/services/`, `booksApi.ts`, `bookSearchHelpers.ts`)**
   - Uses a custom Axios query serializer in [axiosClient.ts](src/services/api/axiosClient.ts) that preserves unencoded commas (`,` vs `%2C`) so multi-value `?languages=en,fr` and `?ids=1342,11,84` queries hit fast Cloudflare-cached Gutendex paths instead of stalling.
   - Uses a `45,000 ms` read timeout (`API_CONFIG.TIMEOUT_MS`) for slow cold Gutendex catalog/search queries, while keeping combined multi-filter/sort queries (`search + languages`, `topic + languages`, `search + topic`, or combined `ID sort`) at a fast `12,000 ms` (`COMBINED_SORT_TIMEOUT_MS`) via `resolveQueryFallbackPlan` so stalled server combinations fail over cleanly to reliable base queries with local filtering (`filterBooksByLanguages`, `filterBooksByTopic`) and sorting (`sortBooksById`).
   - Automatically retries once (`600 ms` delay) on transient `502`/`503`/`504` responses **only** when not aborted and when the first attempt failed within `15,000 ms` (`MAX_ELAPSED_FOR_RETRY_MS`), preventing doubled `90s` waits on dying requests.
   - Detects timeouts on Android OkHttp via `ECONNABORTED`, elapsed call time (`TIMEOUT_THRESHOLD_BUFFER_MS`), and native `_response` timeout text.

2. **Concurrency, Deduplication & Rendering Efficiency**
   - Combines `AbortController`, monotonic `requestSeqRef`, `isFetchingMoreRef`, `loadedPagesRef`, `seenIdsRef`, and canonical `seenWorkKeysRef` in `useBookSearch.ts`, with bounded empty-page skips (`MAX_EMPTY_DEDUPE_PAGES = 2`) and partial-skip retry recovery (`lastCompletedNextPage`).
   - Closed modal content in `FilterSortModal` and `BookDetailModal` is skipped (`{visible && ...}`) so keystrokes never rebuild modal chip grids; [BottomSheetModal.tsx](src/shared/components/BottomSheetModal.tsx) wraps sheet content in an inner `SafeAreaProvider` so Android modal navigation insets are respected cleanly, `BookCoverImage` resets recycled row states synchronously during render (`trackedUri`), and `BookSearchScreen` tracks initial window height via refs to eliminate redundant launch re-renders.

3. **Zero Hardcoding & Modular Isolation**
   - All API endpoints, query keys, timeout/retry numbers, responsive breakpoints, UI copy, and theme tokens live in `src/constants/` and `src/theme/`.
   - All `22` Jest suites (`105` tests) are isolated under `__tests__/`.

---

## Setup, Verification & Build

> **Requirements**: Node.js `>= 22.11.0`, JDK 17, and Android SDK.

```sh
# 1. Install JavaScript dependencies
npm install

# 2. Run all unit, hook, component & integration tests (22 suites, 105 tests)
npm test

# 3. TypeScript & ESLint verification
npx tsc --noEmit
npm run lint

# 4. Run in Debug mode on Android
npm start
npm run android

# 5. Build standalone Android Release APK
cd android
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

> **Platform & Release Build Notes**: End-to-end debug and standalone release builds (`app-release.apk`) were built and verified on a physical Android device (`minSdk 24`, `targetSdk 37`) from a Windows host. The repository includes the default `ios/` React Native template scaffold, though iOS (`pod install` and Xcode Simulator/device builds) has not been compiled or tested without a macOS environment. In [android/app/build.gradle](android/app/build.gradle), the `release` build type uses `signingConfigs.debug` (`debug.keystore`) for direct Android sideloading; production store builds would replace that with a private release keystore.

---

## What I Would Add Next in Production

- **Persistent Offline Storage**: Swap or back the in-memory `bookQueryCache` with TanStack Query + MMKV persistence for cross-restart offline browsing.
- **Disk-Cached Native Cover Art**: Replace React Native `Image` inside `BookCoverImage` with `react-native-fast-image` or `expo-image` to reduce Android bitmap memory churn across large catalogs.
- **Crash & API Telemetry**: Forward non-abort `AppApiError` events and render failures from `ErrorBoundary` to Sentry / Crashlytics.
