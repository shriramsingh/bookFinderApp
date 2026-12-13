export const STRINGS = {
  app: {
    title: 'BookFinder',
    subtitle: 'Project Gutenberg Catalog',
    offlineBadge: 'Offline',
  },
  search: {
    placeholder: 'Search title, author, or ID (e.g. 1342)...',
    inputAccessibilityLabel: 'Search books by title, author, or Gutenberg ID',
    clearAccessibilityLabel: 'Clear search query',
    searchingLabel: 'Searching...',
  },
  filters: {
    sortLabel: 'Sort',
    languageLabel: 'Language',
    filtersButtonLabel: 'Filters',
    sortPrefixLabel: 'Sort:',
    clearButtonLabel: 'Reset',
    clearSortAccessibilityLabel: 'Clear sort order',
    clearLanguageAccessibilityLabel: 'Clear language filter',
    clearTopicAccessibilityLabel: 'Clear topic filter',
    modalTitle: 'Filter & Sort Catalog',
    closeAccessibilityLabel: 'Close filter and sort options',
    sortSectionTitle: 'Sort By',
    languageSectionTitle: 'Languages (Multi-select)',
    topicSectionTitle: 'Topic',
    topicChipPrefix: 'Topic:',
    languagesCountSummary: (count: number) => `${count} Languages`,
    resetSheetCta: 'Reset All',
    applySheetCta: 'Apply Filters',
    sort: {
      popular: 'Popular',
      ascending: 'ID ↑',
      descending: 'ID ↓',
    },
    sortDetailed: {
      popular: {
        label: 'Most Popular',
        description: 'Ranked by total Project Gutenberg downloads',
      },
      ascending: {
        label: 'Gutenberg ID (Low → High)',
        description: 'Earliest digitized books starting from #1',
      },
      descending: {
        label: 'Gutenberg ID (High → Low)',
        description: 'Newest Gutenberg catalog additions first',
      },
    },
    languages: {
      all: 'All Languages',
      en: 'English',
      fr: 'French',
      de: 'German',
      es: 'Spanish',
      it: 'Italian',
      pt: 'Portuguese',
      nl: 'Dutch',
      fi: 'Finnish',
    },
    languageNames: {
      EN: 'English',
      FR: 'French',
      DE: 'German',
      ES: 'Spanish',
      IT: 'Italian',
      PT: 'Portuguese',
      NL: 'Dutch',
      FI: 'Finnish',
      LA: 'Latin',
      EL: 'Greek',
      ZH: 'Chinese',
      JA: 'Japanese',
      RU: 'Russian',
    } as Record<string, string>,
    topics: {
      all: 'All Topics',
      children: 'Children',
      fiction: 'Fiction',
      mystery: 'Mystery',
      adventure: 'Adventure',
      history: 'History',
      science: 'Science',
      poetry: 'Poetry',
      philosophy: 'Philosophy',
    },
    topicLabels: {
      children: 'Children',
      fiction: 'Fiction',
      mystery: 'Mystery',
      adventure: 'Adventure',
      history: 'History',
      science: 'Science',
      poetry: 'Poetry',
      philosophy: 'Philosophy',
    } as Record<string, string>,
  },
  book: {
    unknownAuthor: 'Unknown Author',
    unknownLanguage: 'N/A',
    coverFallbackLabel: 'No Cover',
    downloadsLabel: 'downloads',
    idPrefix: '#',
    moreLanguagesPrefix: '+',
    cardAccessibilityHint: 'Opens book details',
  },
  results: {
    summary: (
      shown: number,
      total: number,
      query: string,
      duplicatesHidden = 0,
    ) => {
      const base = query.trim()
        ? `Showing ${shown} of ${total.toLocaleString()} results for "${query.trim()}"`
        : `Showing ${shown} of ${total.toLocaleString()} books`;
      if (duplicatesHidden > 0) {
        const label =
          duplicatesHidden === 1 ? 'duplicate entry' : 'duplicate entries';
        return `${base} (${duplicatesHidden} ${label} hidden)`;
      }
      return base;
    },
  },
  detailModal: {
    closeLabel: 'Close',
    closeAccessibilityLabel: 'Close book details',
    authorsTitle: 'Authors',
    languagesTitle: 'Languages',
    downloadsTitle: 'Downloads',
    subjectsTitle: 'Subjects',
    gutenbergIdTitle: 'Gutenberg ID',
    readOnlineCta: 'Read Online on Gutenberg',
    downloadEpubCta: 'Download EPUB',
    noReaderLink: 'No online reading format is available for this title.',
    openLinkErrorTitle: 'Cannot open link',
    openLinkErrorMessage: 'Unable to open this link on your device.',
  },
  states: {
    loadingTitle: 'Loading books...',
    loadingSubtitle: 'Fetching catalog from Project Gutenberg',
    slowLoadingHint: 'Gutendex is responding slowly—still loading…',
    verySlowLoadingHint:
      'Still waiting on Project Gutenberg. You can try a shorter query or keep waiting.',
    emptyTitle: 'No matching books',
    emptyForQuery: (query: string) =>
      `No books matched "${query.trim()}". Try another title, author, or clear filters.`,
    emptyForIds: (ids: string) =>
      `No Gutenberg book matched ID "${ids}". Check the book number and try again.`,
    emptyDefaultSubtitle:
      'No books matched your selected filters. Try resetting your filters.',
    clearFiltersOnlyCta: 'Clear Filters (Keep Search)',
    resetFiltersCta: 'Reset Search & Filters',
    errorTitle: 'Could not load books',
    errorHeadings: {
      OFFLINE: 'No internet connection',
      SERVER_UNREACHABLE: 'Server unreachable',
      TIMEOUT: 'Request timed out',
      RATE_LIMITED: 'Too many requests',
      SERVER: 'Server temporarily unavailable',
      NOT_FOUND: 'No matching books found',
      CLIENT: 'Unable to complete search',
      UNKNOWN: 'Could not load books',
    },
    retryCta: 'Try Again',
    loadingMore: 'Loading more books...',
    loadMoreError: 'Failed to load next page.',
    loadMoreRetryCta: 'Retry',
    dismissLabel: 'Dismiss',
    endOfList: (count: number) =>
      `End of list · ${count.toLocaleString()} ${count === 1 ? 'book' : 'books'} loaded`,
    errorBoundaryTitle: 'Something went wrong',
    errorBoundaryMessage:
      'An unexpected rendering error occurred. Please reload the screen.',
    errorBoundaryResetCta: 'Reload',
  },
  errors: {
    aborted: 'Request was canceled.',
    offline:
      'You appear to be offline. Turn on Wi-Fi or mobile data and try again.',
    serverUnreachable:
      'Your device is online, but Project Gutenberg could not be reached. Please try again shortly.',
    timeout:
      'Project Gutenberg took too long to respond. Try a simpler search or retry.',
    rateLimited:
      'Too many requests right now. Please wait a few seconds and retry.',
    server: (status?: number) =>
      status
        ? `Project Gutenberg returned a server error (HTTP ${status}). Please try again in a moment.`
        : 'Project Gutenberg server is busy or temporarily unavailable. Please try again.',
    notFound:
      'No matching books were found on Project Gutenberg for this query.',
    client:
      'Unable to complete this search request. Check your query or filters.',
    unknown: 'An unexpected error occurred while fetching books.',
  },
  toast: {
    dismissAccessibilityLabel: 'Dismiss notification',
    titles: {
      info: 'Notice',
      success: 'Success',
      warning: 'Warning',
      error: 'Error',
    },
    messages: {
      refreshSuccess: 'Catalog refreshed',
      filtersReset: 'Search and filters cleared',
      backOnline: 'Back online — retrying load',
      serverRetryWarning: 'Gutendex server is busy—retrying automatically…',
      localSortFallback:
        'Gutendex timed out on server ID sort—showing loaded results sorted by ID.',
      localFilterFallback:
        'Gutendex timed out on combined filters—filtering loaded results locally.',
    },
  },
} as const;
