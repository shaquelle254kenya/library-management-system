import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;
const PAGE_SIZE = 1800; // characters per page

// Split the book into pages at paragraph breaks
function splitIntoPages(text) {
    const normalised = text.replace(/\r\n/g, '\n');
  // Use blank lines as paragraph breaks, or single line breaks if there are none
  const paragraphs = normalised.split(/\n\s*\n/.test(normalised) ? /\n\s*\n/ : /\n/);
  const pages = [];
  let current = [];
  let length = 0;

  function closePage() {
    if (current.length > 0) {
      pages.push(current);
      current = [];
      length = 0;
    }
  }

  for (const paragraph of paragraphs) {
    let rest = paragraph.trim();
    if (!rest) continue;

    // A very long paragraph is cut at spaces into page-sized pieces
    while (rest.length > PAGE_SIZE) {
      let cut = rest.lastIndexOf(' ', PAGE_SIZE);
      if (cut < PAGE_SIZE / 2) cut = PAGE_SIZE;
      closePage();
      pages.push([rest.slice(0, cut)]);
      rest = rest.slice(cut).trim();
    }

    if (!rest) continue;
    if (length + rest.length > PAGE_SIZE) closePage();
    current.push(rest);
    length += rest.length;
  }

  closePage();
  return pages.length > 0 ? pages : [['']];
}

export default function ReaderPage() {
  const { id } = useParams();
  const token = localStorage.getItem('token');
  const storageKey = `readerPage:${id}`;

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}/read`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (response.status === 401) {
          setError('Your session has expired. Please log in again.');
          return;
        }

        if (!response.ok) {
          // The server explains why: not approved yet, or no text for this title
          const body = await response.json().catch(() => ({}));
          setError(body.message || 'Sorry, we could not open this book.');
          return;
        }

        const loaded = await response.json();
        setBook(loaded);

        // Pick up where the reader stopped last time
        const saved = Number(localStorage.getItem(storageKey));
        setPage(Number.isInteger(saved) && saved > 0 ? saved : 0);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not open this book. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();
  }, [id, token, storageKey]);

  const pages = useMemo(() => (book ? splitIntoPages(book.text) : []), [book]);

  function goToPage(number) {
    setPage(number);
    localStorage.setItem(storageKey, String(number));
    window.scrollTo({ top: 0 });
  }

  if (loading) {
    return <p className="message">Opening your book...</p>;
  }

  if (error) {
    return (
      <div className="message error">
        <p>{error}</p>
        <Link to="/my-books">Back to My books</Link>
      </div>
    );
  }

  // Stay inside the book if the saved page no longer exists
  const current = Math.min(page, pages.length - 1);

  return (
    <article className="reader">
      <Link to="/my-books" className="back-link">
        &larr; Back to My books
      </Link>

      <h1 className="reader-title">{book.title}</h1>
      <p className="reader-author">by {book.author}</p>

      {/* Text is shown as plain paragraphs, never as HTML */}
      <div className="reader-text">
        {pages[current].map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <div className="reader-pager">
        <button
          type="button"
          disabled={current === 0}
          onClick={() => goToPage(current - 1)}
        >
          Previous
        </button>
        <span>
          Page {current + 1} of {pages.length}
        </span>
        <button
          type="button"
          disabled={current >= pages.length - 1}
          onClick={() => goToPage(current + 1)}
        >
          Next
        </button>
      </div>

      <p className="book-meta">
        You can read this while your borrow request is approved. When the book is
        returned, access ends.
      </p>
    </article>
  );
}
