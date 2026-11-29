import { useEffect, useState } from 'react';
import BookCard from './BookCard.jsx';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookGrid({ genreId, search }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    // Lets us ignore an old request if the filters change before it finishes
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);
      setError('');

      try {
        // Only send the filters that have a value
        const params = new URLSearchParams({ limit: '100' });
        if (genreId) params.set('genreId', genreId);
        if (search) params.set('search', search);

        const response = await fetch(`${API_URL}/books?${params}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const result = await response.json();
        setBooks(result.data);
      } catch (err) {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError('Sorry, we could not load the books. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadBooks();

    // Cleanup: cancel the request if the filters change or the page closes
    return () => controller.abort();
  }, [genreId, search, retryCount]);

  if (loading) {
    return <p className="message">Loading books...</p>;
  }

  if (error) {
    return (
      <div className="message error">
        <p>{error}</p>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <p className="message">
        No books found. Try a different search or genre.
      </p>
    );
  }

  return (
    <div className="book-grid">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
