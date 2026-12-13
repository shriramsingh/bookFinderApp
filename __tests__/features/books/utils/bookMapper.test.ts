import { STRINGS } from '../../../../src/constants';
import {
  cleanBookTitle,
  mapBookDtoToBook,
  mapBooksResponseToPage,
  parseNextPageFromUrl,
} from '../../../../src/features/books/utils/bookMapper';
import {
  makeBooksResponseDto,
  missingFieldsBookDto,
  prideBookDto,
  sherlockBookDto,
} from '../../../fixtures/bookFixtures';

describe('bookMapper', () => {
  it('parses next page number from Gutendex next URL', () => {
    expect(parseNextPageFromUrl('https://gutendex.com/books/?page=2')).toBe(2);
    expect(
      parseNextPageFromUrl(
        'https://gutendex.com/books/?search=holmes&page=14',
      ),
    ).toBe(14);
    expect(parseNextPageFromUrl(null)).toBeNull();
    expect(parseNextPageFromUrl('https://gutendex.com/books/')).toBeNull();
  });

  it('maps book DTO with cover, HTML/EPUB links, formatted author, downloads, and subjects', () => {
    const mapped = mapBookDtoToBook({
      ...sherlockBookDto,
      subjects: ['Detective and mystery stories', 'Holmes, Sherlock (Fictitious character)'],
      bookshelves: ['Category: British Literature', 'Detective Fiction'],
    });

    expect(mapped).toEqual({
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
      subjects: [
        'Detective and mystery stories',
        'Holmes, Sherlock (Fictitious character)',
        'British Literature',
        'Detective Fiction',
      ],
      topicTerms: [
        'Detective and mystery stories',
        'Holmes, Sherlock (Fictitious character)',
        'British Literature',
        'Detective Fiction',
      ],
    });
  });

  it('caps displayed subjects while keeping full topicTerms from subjects and bookshelves', () => {
    const mapped = mapBookDtoToBook({
      ...sherlockBookDto,
      subjects: [
        'Subject 1',
        'Subject 2',
        'Subject 3',
        'Subject 4',
        'Subject 5',
        'Subject 6',
        'Subject 7',
      ],
      bookshelves: ["Category: Children's Literature"],
    });

    expect(mapped.subjects).toHaveLength(6);
    expect(mapped.topicTerms).toContain("Children's Literature");
    expect(mapped.topicTerms).toContain('Subject 7');
  });

  it('cleans MARC $b subfield markers and line breaks in book titles', () => {
    expect(
      cleanBookTitle(
        'His last bow : $b Some later\r\nreminiscences of Sherlock Holmes',
      ),
    ).toBe('His last bow: Some later reminiscences of Sherlock Holmes');
  });

  it('handles missing authors, languages, and cover images gracefully', () => {
    const mapped = mapBookDtoToBook(missingFieldsBookDto);

    expect(mapped.authorDisplay).toBe(STRINGS.book.unknownAuthor);
    expect(mapped.languages).toEqual([STRINGS.book.unknownLanguage]);
    expect(mapped.coverUrl).toBeNull();
    expect(mapped.htmlReaderUrl).toBeNull();
  });

  it('matches prefixed MIME types such as text/html; charset=utf-8', () => {
    const mapped = mapBookDtoToBook(prideBookDto);
    expect(mapped.htmlReaderUrl).toBe(
      'https://www.gutenberg.org/ebooks/1342.html.images',
    );
  });

  it('falls back to image/png cover when image/jpeg is absent', () => {
    const pngDto = {
      ...missingFieldsBookDto,
      formats: { 'image/png': 'https://www.gutenberg.org/cover.png' },
    };

    const mapped = mapBookDtoToBook(pngDto);
    expect(mapped.coverUrl).toBe('https://www.gutenberg.org/cover.png');
  });

  it('maps paginated API response to BookPage', () => {
    const page = mapBooksResponseToPage(
      makeBooksResponseDto(
        [sherlockBookDto, prideBookDto],
        'https://gutendex.com/books/?page=2',
        79827,
      ),
    );

    expect(page.items).toHaveLength(2);
    expect(page.nextPage).toBe(2);
    expect(page.totalCount).toBe(79827);
  });
});
