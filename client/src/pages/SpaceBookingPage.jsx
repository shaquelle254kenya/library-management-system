import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

// Today's date as YYYY-MM-DD in the user's own time zone
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Turn the API's error body into one readable sentence
async function readErrorMessage(response, fallback) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(' ');
  return body.message || fallback;
}

export default function SpaceBookingPage() {
  const today = getTodayString();
  const token = localStorage.getItem('token');

  const [spaces, setSpaces] = useState([]);
  const [myBookings, setMyBookings] = useState([]);

  // Controlled inputs: React state is the source of truth
  const [spaceId, setSpaceId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');

  async function loadMyBookings() {
    try {
      const response = await fetch(`${API_URL}/bookings/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) setMyBookings(await response.json());
    } catch {
      // The list is a bonus, so a failure here is not shown as an error
    }
  }

  // Load the spaces for the dropdown and the user's bookings
  useEffect(() => {
    const controller = new AbortController();

    async function loadSpaces() {
      try {
        const response = await fetch(`${API_URL}/spaces`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Request failed');
        setSpaces(await response.json());
      } catch (err) {
        if (err.name !== 'AbortError') {
          setLoadError('Sorry, we could not load the spaces. Please refresh.');
        }
      }
    }

    loadSpaces();
    loadMyBookings();

    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setConfirmation('');

    if (!spaceId) {
      setError('Please choose a space.');
      return;
    }
    if (!date) {
      setError('Please choose a date.');
      return;
    }
    if (date < today) {
      setError('The date cannot be in the past.');
      return;
    }
    if (!startTime || !endTime) {
      setError('Please choose a start time and an end time.');
      return;
    }
    if (endTime <= startTime) {
      setError('The end time must be after the start time.');
      return;
    }

    // Build full date-times from the user's own clock and send them as ISO strings
    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spaceId: Number(spaceId),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        }),
      });

      if (response.status === 401) {
        setError('Your session has expired. Please log in again.');
        return;
      }

      if (!response.ok) {
        // 409 means the slot clashes with an existing booking
        setError(
          await readErrorMessage(response, 'Sorry, we could not book that space.'),
        );
        return;
      }

      setConfirmation('Your space is booked!');
      setSpaceId('');
      setDate('');
      setStartTime('');
      setEndTime('');
      loadMyBookings();
    } catch {
      setError('Sorry, we could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="booking-page">
      <h1>Book a space</h1>

      {loadError && <p className="form-error">{loadError}</p>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="booking-space">Space</label>
        <select
          id="booking-space"
          value={spaceId}
          onChange={(event) => setSpaceId(event.target.value)}
        >
          <option value="">Choose a space</option>
          {spaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.name} (up to {space.capacity} people)
            </option>
          ))}
        </select>

        <label htmlFor="booking-date">Date</label>
        <input
          id="booking-date"
          type="date"
          min={today}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />

        <label htmlFor="booking-start">Start time</label>
        <input
          id="booking-start"
          type="time"
          value={startTime}
          onChange={(event) => setStartTime(event.target.value)}
        />

        <label htmlFor="booking-end">End time</label>
        <input
          id="booking-end"
          type="time"
          value={endTime}
          onChange={(event) => setEndTime(event.target.value)}
        />

        {error && <p className="form-error">{error}</p>}
        {confirmation && <p className="form-success">{confirmation}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Booking...' : 'Book this space'}
        </button>
      </form>

      {myBookings.length > 0 && (
        <>
          <h2>My bookings</h2>
          <ul className="reading-list">
            {myBookings.map((booking) => (
              <li key={booking.id} className="reading-list-item">
                <div>
                  <strong>{booking.space.name}</strong>
                  <div className="book-author">
                    {new Date(booking.startTime).toLocaleString()} to{' '}
                    {new Date(booking.endTime).toLocaleTimeString()}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
