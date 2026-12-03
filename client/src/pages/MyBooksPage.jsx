import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_LABELS = {
  PENDING: 'Waiting for approval',
  APPROVED: 'Borrowing',
  REJECTED: 'Not approved',
  RETURNED: 'Returned',
};

async function readErrorMessage(response, fallback) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(' ');
  return body.message || fallback;
}

export default function MyBooksPage() {
  const token = localStorage.getItem('token');

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/borrow-requests/mine`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (response.status === 401) {
          setError('Your session has expired. Please log in again.');
          return;
        }

        if (!response.ok) throw new Error('Request failed');

        setRequests(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not load your books.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();
  }, [reload, token]);

  async function requestReturn(id) {
    setNotice('');
    setError('');
    setBusyId(id);

    try {
      const response = await fetch(
        `${API_URL}/borrow-requests/${id}/return-request`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        setError(
          await readErrorMessage(response, 'Sorry, we could not send that request.'),
        );
        return;
      }

      setNotice('Return requested. Bring the book to the library desk.');
      setReload((count) => count + 1);
    } catch {
      setError('Sorry, we could not reach the server. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="my-books-page">
      <h1>My books</h1>

      {notice && <p className="form-success">{notice}</p>}
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="message">Loading your books...</p>
      ) : requests.length === 0 && !error ? (
        <p className="message">
          You have not requested any books yet. <Link to="/">Browse the catalog</Link>
        </p>
      ) : (
        <ul className="reading-list">
          {requests.map((request) => (
            <li key={request.id} className="loan-item">
              <div className="loan-info">
                <strong>{request.book.title}</strong>
                <div className="book-author">by {request.book.author}</div>

                <div className="loan-status">
                  <span className={`status-badge status-${request.status.toLowerCase()}`}>
                    {STATUS_LABELS[request.status]}
                  </span>
                  {request.status === 'APPROVED' && request.returnRequestedAt && (
                    <span className="status-badge status-pending">Return requested</span>
                  )}
                </div>

                {request.dueDate && request.status === 'APPROVED' && (
                  <div className="book-meta">
                    Due back {new Date(request.dueDate).toLocaleDateString()}
                  </div>
                )}

                {request.status === 'RETURNED' && (
                  <div className="book-meta">
                    Returned {new Date(request.returnedAt).toLocaleDateString()}
                    {request.fineAmount > 0
                      ? ` · Late fine: ${request.fineAmount} KES`
                      : ' · No fine'}
                  </div>
                )}
              </div>

              {request.status === 'APPROVED' && (
                <div className="loan-actions">
                  <Link to={`/read/${request.book.id}`} className="read-link">
                    Read
                  </Link>
                  <button
                    type="button"
                    className="list-button"
                    disabled={busyId === request.id || Boolean(request.returnRequestedAt)}
                    onClick={() => requestReturn(request.id)}
                  >
                    {request.returnRequestedAt ? 'Return requested' : 'Request return'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="book-meta">
        Books returned late are charged 10 KES per late day. The library works the fine
        out when the book is returned.
      </p>
    </section>
  );
}
