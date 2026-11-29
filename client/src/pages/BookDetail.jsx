import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookDetail() {
  const { id } = useParams(); // the :id from /books/:id
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          setBook(null);
          setError('We could not find that book.');
          return;
        }

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        setBook(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not load this book. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadBook();

    // Cleanup: cancel the request if the user leaves the page or the id changes
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return <p className="message">Loading book...</p>;
  }

  if (error) {
    return (
      <div className="message error">
        <p>{error}</p>
        <Link to="/">Back to the catalog</Link>
      </div>
    );
  }

  return (
    <article className="book-detail">
      <Link to="/" className="back-link">
        &larr; Back to the catalog
      </Link>

      <span className="genre-tag">{book.genre?.name ?? 'Uncategorised'}</span>
      <h1>{book.title}</h1>
      <p className="book-author">by {book.author}</p>

      <dl className="detail-list">
        <dt>ISBN</dt>
        <dd>{book.isbn}</dd>

        <dt>Published</dt>
        <dd>{book.publishedYear ?? 'Unknown'}</dd>

        <dt>Copies in the library</dt>
        <dd>{book.totalCopies}</dd>

        <dt>Added to the catalog</dt>
        <dd>{new Date(book.createdAt).toLocaleDateString()}</dd>
      </dl>
    </article>
  );
}
