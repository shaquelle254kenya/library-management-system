import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;
const STATUS_FILTERS = ['', 'PENDING', 'APPROVED', 'REJECTED', 'RETURNED'];

async function readErrorMessage(response, fallback) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(' ');
  return body.message || fallback;
}

export default function AdminBorrowRequests() {
  const token = localStorage.getItem('token');

  const [requests, setRequests] = useState([]);
  // Start on "All requests" so approved books stay visible and can be marked returned
  const [status, setStatus] = useState('');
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
        const query = status ? `?status=${status}` : '';
        const response = await fetch(`${API_URL}/borrow-requests${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (response.status === 401 || response.status === 403) {
          setError('You are not allowed to view this. Log in as a librarian.');
          return;
        }

        if (!response.ok) throw new Error('Request failed');

        setRequests(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not load the borrow requests.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();
  }, [status, reload, token]);

  async function changeStatus(id, newStatus) {
    setNotice('');
    setError('');
    setBusyId(id);

    try {
      const response = await fetch(`${API_URL}/borrow-requests/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response, 'Could not update the request.'));
        return;
      }

      const updated = await response.json();
      setNotice(
        newStatus === 'RETURNED'
          ? `Marked as returned. Fine: ${updated.fineAmount} KES.`
          : `Request ${newStatus.toLowerCase()}.`,
      );
      setReload((count) => count + 1);
    } catch {
      setError('Sorry, we could not reach the server.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-page">
      <h1>Borrow requests</h1>

      <div className="genre-filter">
        <label htmlFor="status-filter">Show</label>
        <select
          id="status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {STATUS_FILTERS.map((value) => (
            <option key={value} value={value}>
              {value || 'All requests'}
            </option>
          ))}
        </select>
      </div>

      {notice && <p className="form-success">{notice}</p>}
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="message">Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className="message">No requests with this status.</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Patron</th>
                <th>Status</th>
                <th>Due</th>
                <th>Fine (KES)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    {request.book.title}
                    <div className="book-author">{request.book.author}</div>
                  </td>
                  <td>
                    {request.user.name}
                    <div className="book-author">{request.user.email}</div>
                  </td>
                  <td>
                    <span className={`status-badge status-${request.status.toLowerCase()}`}>
                      {request.status}
                    </span>
                    {request.status === 'APPROVED' && request.returnRequestedAt && (
                      <div className="return-flag">
                        <span className="status-badge status-pending">Return requested</span>
                      </div>
                    )}
                  </td>
                  <td>
                    {request.dueDate
                      ? new Date(request.dueDate).toLocaleDateString()
                      : '-'}
                  </td>
                  <td>{request.fineAmount}</td>
                  <td className="actions">
                    {request.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === request.id}
                          onClick={() => changeStatus(request.id, 'APPROVED')}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="danger"
                          disabled={busyId === request.id}
                          onClick={() => changeStatus(request.id, 'REJECTED')}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {request.status === 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => changeStatus(request.id, 'RETURNED')}
                      >
                        Mark returned
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
