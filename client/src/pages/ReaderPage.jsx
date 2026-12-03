import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

export default function ReaderPage() {
  const { id } = useParams();
  const token = localStorage.getItem('token');

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

        setBook(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not open this book. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();
  }, [id, token]);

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

  // Text is shown as plain paragraphs, never as HTML
  const paragraphs = book.text.split(/\n\s*\n/);

  return (
    <article className="reader">
      <Link to="/my-books" className="back-link">
        &larr; Back to My books
      </Link>

      <h1 className="reader-title">{book.title}</h1>
      <p className="reader-author">by {book.author}</p>

      <div className="reader-text">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <p className="book-meta">
        You can read this while your borrow request is approved. When the book is
        returned, access ends.
      </p>
    </article>
  );
}
