import {
  Book,
  GutendexBookDto,
  GutendexBooksResponseDto,
} from '../../src/features/books/types/book.types';

export const sherlockBookDto: GutendexBookDto = {
  id: 1661,
  title: 'The Adventures of Sherlock Holmes',
  authors: [{ name: 'Doyle, Arthur Conan', birth_year: 1859, death_year: 1930 }],
  languages: ['en'],
  download_count: 96353,
  formats: {
    'image/jpeg':
      'https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg',
    'text/html': 'https://www.gutenberg.org/ebooks/1661.html.images',
    'application/epub+zip': 'https://www.gutenberg.org/ebooks/1661.epub3.images',
  },
};

export const prideBookDto: GutendexBookDto = {
  id: 1342,
  title: 'Pride and Prejudice',
  authors: [{ name: 'Austen, Jane', birth_year: 1775, death_year: 1817 }],
  languages: ['en', 'fr'],
  download_count: 89234,
  formats: {
    'image/jpeg':
      'https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg',
    'text/html; charset=utf-8':
      'https://www.gutenberg.org/ebooks/1342.html.images',
  },
};

export const missingFieldsBookDto: GutendexBookDto = {
  id: 9999,
  title: 'Anonymous Manuscript',
  authors: [],
  languages: [],
  download_count: 12,
  formats: {},
};

export function makeBooksResponseDto(
  results: GutendexBookDto[],
  next: string | null = null,
  count = results.length,
): GutendexBooksResponseDto {
  return {
    count,
    next,
    previous: null,
    results,
  };
}

export const sampleBook: Book = {
  id: 1661,
  title: 'The Adventures of Sherlock Holmes',
  authorDisplay: 'Arthur Conan Doyle',
  authorDetails: ['Arthur Conan Doyle (1859–1930)'],
  languages: ['EN'],
  downloadCount: 96353,
  downloadCountFormatted: '96,353',
  coverUrl:
    'https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg',
  htmlReaderUrl: 'https://www.gutenberg.org/ebooks/1661.html.images',
  epubUrl: 'https://www.gutenberg.org/ebooks/1661.epub3.images',
};
