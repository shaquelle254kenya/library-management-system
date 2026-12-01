import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

export default function AdminBookings() {
  const token = localStorage.getItem('token');

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/bookings`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (response.status === 401 || response.status === 403) {
          setError('You are not allowed to view this. Log in as a librarian.');
          return;
        }

        if (!response.ok) throw new Error('Request failed');

        setBookings(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not load the bookings.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();
  }, [token]);

  return (
    <section className="admin-page">
      <h1>All space bookings</h1>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="message">Loading bookings...</p>
      ) : bookings.length === 0 && !error ? (
        <p className="message">There are no bookings yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Space</th>
                <th>Patron</th>
                <th>Starts</th>
                <th>Ends</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.space.name}</td>
                  <td>
                    {booking.user.name}
                    <div className="book-author">{booking.user.email}</div>
                  </td>
                  <td>{new Date(booking.startTime).toLocaleString()}</td>
                  <td>{new Date(booking.endTime).toLocaleString()}</td>
                  <td>
                    <span className={`status-badge status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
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
