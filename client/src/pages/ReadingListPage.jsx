import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;
const MAX_BOOKS = 10; // same limit as the backend

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = localStorage.getItem('token');

  async function handleSubmit() {
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookIds: readingList.map((book) => book.id) }),
      });

      if (response.status === 401) {
        setError('Your session has expired. Please log in again.');
        return;
      }

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const message = Array.isArray(body.message)
          ? body.message.join(' ')
          : body.message;
        setError(message || 'Sorry, we could not send your request.');
        return;
      }

      clearList();
      setSuccess('Borrow request sent! A librarian will review it.');
    } catch {
      setError('Sorry, we could not send your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="reading-list-page">
      <h1>My reading list</h1>

      {success && <p className="form-success">{success}</p>}

      {readingList.length === 0 ? (
        <p className="message">
          Your reading list is empty. <Link to="/">Browse the catalog</Link>
        </p>
      ) : (
        <>
          <ul className="reading-list">
            {readingList.map((book) => (
              <li key={book.id} className="reading-list-item">
                <div>
                  <strong>{book.title}</strong>
                  <div className="book-author">by {book.author}</div>
                </div>
                <button
                  type="button"
                  className="list-button in-list"
                  onClick={() => removeBook(book.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          {readingList.length > MAX_BOOKS && (
            <p className="form-error">
              You can request at most {MAX_BOOKS} books at a time. Please remove some.
            </p>
          )}
          {error && <p className="form-error">{error}</p>}

          <div className="reading-list-actions">
            {token ? (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || readingList.length > MAX_BOOKS}
              >
                {submitting ? 'Sending...' : 'Request to borrow these books'}
              </button>
            ) : (
              <p>
                <Link to="/login" state={{ from: { pathname: '/reading-list' } }}>
                  Log in
                </Link>{' '}
                to request these books.
              </p>
            )}
            <button type="button" className="list-button" onClick={clearList}>
              Clear list
            </button>
          </div>
        </>
      )}
    </section>
  );
}
