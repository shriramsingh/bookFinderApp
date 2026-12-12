# BookFinder

A production-structured React Native + TypeScript **Book Search** application powered by the [Gutendex (Project Gutenberg) API](https://gutendex.com/books/).

Built with a modular feature architecture, resilient Axios + connectivity layer, responsive multi-device UI, strict TypeScript separation, and an isolated unit/component/integration test suite.

---

## Assignment Requirements Coverage

| Requirement | Implementation |
| :--- | :--- |
| Top search bar & debounced querying | [SearchBar.tsx](src/features/books/components/SearchBar.tsx), `400 ms` debounce via [useDebounce.ts](src/shared/hooks/useDebounce.ts), instant `0 ms` clear/reset bypass |
| Gutendex API + parameters | `search`, `languages`, `sort` (`popular`, `ascending`, `descending`), `ids` (auto-routed on numeric/comma-separated queries), `page`, plus `topic` supported in [booksApi.ts](src/features/books/api/booksApi.ts) |
| Virtualized `FlatList` rows | [BookSearchScreen.tsx](src/features/books/screens/BookSearchScreen.tsx) & [BookCard.tsx](src/features/books/components/BookCard.tsx) showing cover thumbnail, title, author, language badge(s), `#ID`, and download count |
| Infinite scroll & deduplication | `onEndReachedThreshold={0.4}`, [BookListFooter.tsx](src/features/books/components/BookListFooter.tsx), synchronous `isFetchingMoreRef` lock + `loadedPagesRef` + `seenIdsRef` in [useBookSearch.ts](src/features/books/hooks/useBookSearch.ts) |
| Outdated request cancellation | Immediate `AbortController` cancellation on query/filter divergence + monotonic `requestSeqRef` sequence check |
| Loading, empty, error, retry & EOL states | [ListStateView.tsx](src/features/books/components/ListStateView.tsx), inline footer retry, pull-to-refresh error banner, and end-of-list indicator |
| Safe-area & smooth scrolling | `SafeAreaProvider`, `SafeAreaView`, `useSafeAreaInsets`, `React.memo`, exact `getItemLayout`, and `removeClippedSubviews` on Android |

---

## Key Features

- **Search & Gutenberg ID Lookup**: Text queries hit `?search=<query>`; numeric or comma-separated IDs (e.g., `1342` or `1342, 11, 84`) automatically route to `?ids=` via [bookSearchHelpers.ts](src/features/books/utils/bookSearchHelpers.ts). Clearing the search bar or resetting filters bypasses the `400 ms` debounce for instant restoration.
- **Scalable Filter & Sort UX**: Single-row toolbar ([FilterBar.tsx](src/features/books/components/FilterBar.tsx)) with active filter count badge, split active Sort pill (`Sort: ID ↑ | ×`), removable full-name Language pill (`French ×`), one-tap `Reset`, and a Bottom Sheet ([FilterSortModal.tsx](src/features/books/components/FilterSortModal.tsx)) supporting `Most Popular`, `Gutenberg ID (Low → High)`, `Gutenberg ID (High → Low)`, and 8 major Gutenberg languages (`English`, `French`, `German`, `Spanish`, `Italian`, `Portuguese`, `Dutch`, `Finnish`).
- **Context-Aware Errors & Offline Auto-Recovery**: Integrates `@react-native-community/netinfo` ([networkStatus.ts](src/services/network/networkStatus.ts)) with [apiError.ts](src/services/api/apiError.ts) so the UI distinguishes **`OFFLINE`** (`"No internet connection"` + header `Offline` badge), **`SERVER_UNREACHABLE`**, **`TIMEOUT`**, **`SERVER`** (`5xx`), **`RATE_LIMITED`** (`429`), **`NOT_FOUND`** (`404`), and **`CLIENT`** (`4xx`). Transient `SERVER_UNREACHABLE`/`TIMEOUT` failures upgrade to `OFFLINE` if connectivity drops mid-request and auto-retry once the device comes back online.
- **Responsive Across Devices & Orientations**: Powered by [useResponsiveLayout.ts](src/shared/hooks/useResponsiveLayout.ts):
  - **Narrow phones (`< 360dp`)**: Compact cover sizing (`58×87`), tighter horizontal spacing, and `2` visible language badges + overflow count.
  - **Standard phones**: Single-column cards (`CARD_HEIGHT = 132`) with crisp framed cover art ([BookCoverImage.tsx](src/shared/components/BookCoverImage.tsx)).
  - **Tablets & wide landscape (`>= 680dp` usable width)**: Centered `760dp` max-width container, **2-column `FlatList` grid**, centered `600dp` [BottomSheetModal.tsx](src/shared/components/BottomSheetModal.tsx) sheets, side-by-side detail CTA buttons, and edge-to-edge header backgrounds respecting horizontal notch insets.
- **Bounded Session Cache & Global Toasts**: In-memory LRU TTL cache ([bookQueryCache.ts](src/features/books/utils/bookQueryCache.ts): `180s` TTL, max `20` queries, max `64` items/entry; bypassed on pull-to-refresh and explicit retry) plus a safe-area-aware animated [ToastHost.tsx](src/shared/toast/ToastHost.tsx) for server notices, fallback alerts, and back-online recovery.
- **Book Detail Modal**: Full title, author lifespan years, full language names (`English (EN)`), downloads, Gutenberg ID, and external Reader / EPUB links via `Linking` ([BookDetailModal.tsx](src/features/books/components/BookDetailModal.tsx)).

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

1. **Tiered Timeouts & Smart Retry Strategy (`src/services/`, `booksApi.ts`)**
   - Uses a `45,000 ms` read timeout (`API_CONFIG.TIMEOUT_MS`) for slow cold Gutendex catalog/search queries, while keeping combined `search/language + ascending/descending` sort queries at a fast `12,000 ms` (`COMBINED_SORT_TIMEOUT_MS`) so stalled server sorts fail over promptly to `sort=popular` + global local `sortBooksById`.
   - Automatically retries once (`600 ms` delay) on transient `502`/`503`/`504` responses **only** when not aborted and when the first attempt failed within `15,000 ms` (`MAX_ELAPSED_FOR_RETRY_MS`)—preventing doubled `90s` waits on dying requests.
   - Detects timeouts on Android OkHttp via `ECONNABORTED`, elapsed call time (`TIMEOUT_THRESHOLD_BUFFER_MS`), and native `_response` timeout text.

2. **Concurrency, Deduplication & Rendering Efficiency**
   - Combines `AbortController`, monotonic `requestSeqRef`, `isFetchingMoreRef`, `loadedPagesRef`, and `seenIdsRef` in `useBookSearch.ts`.
   - Closed modal content in `FilterSortModal` and `BookDetailModal` is skipped (`{visible && ...}`) so keystrokes never rebuild modal chip grids, `BookCoverImage` resets recycled row states synchronously during render (`trackedUri`), and `BookSearchScreen` tracks initial window height via refs to eliminate redundant launch re-renders.

3. **Zero Hardcoding & Modular Isolation**
   - All API endpoints, query keys, timeout/retry numbers, responsive breakpoints, UI copy, and theme tokens live in `src/constants/` and `src/theme/`.
   - All `22` Jest suites (`89` tests) are isolated under `__tests__/`.

---

## Setup, Verification & Build

> **Requirements**: Node.js `>= 22.11.0`, JDK 17, Android SDK (and Xcode + CocoaPods on macOS for iOS).

```sh
# 1. Install JavaScript dependencies
npm install

# (iOS on macOS only) Install native Pods after npm install
cd ios && pod install && cd ..

# 2. Run all unit, hook, component & integration tests (22 suites, 89 tests)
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

> **Note on Android verification & Release APK signing**: End-to-end debug and standalone release builds (`app-release.apk`) were built and verified on a physical Android device (`minSdk 24`, `targetSdk 37`). In [android/app/build.gradle](android/app/build.gradle), the `release` build type uses the repository's `debug.keystore` so reviewers can sideload and test the standalone release APK directly; store publishing would replace that with a private release keystore.

---

## What I Would Add Next in Production

- **Persistent Offline Storage**: Swap or back the in-memory `bookQueryCache` with TanStack Query + MMKV persistence for cross-restart offline browsing.
- **Disk-Cached Native Cover Art**: Replace React Native `Image` inside `BookCoverImage` with `react-native-fast-image` or `expo-image` to reduce Android bitmap memory churn across large catalogs.
- **Topic & Multi-Language Chips**: Expose `topic` filtering (already supported in `booksApi.ts`) inside `FilterSortModal` once backed by fast server-side indexing.
- **Crash & API Telemetry**: Forward non-abort `AppApiError` events and render failures from `ErrorBoundary` to Sentry / Crashlytics.
