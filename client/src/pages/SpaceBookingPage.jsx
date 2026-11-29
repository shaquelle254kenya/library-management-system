import { useState } from 'react';

// Spaces patrons can book (later these can come from the API)
const SPACES = [
  'Quiet study room',
  'Group study room',
  'Computer lab',
  'Meeting room',
];

// Today's date as YYYY-MM-DD in the user's own time zone
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function SpaceBookingPage() {
  const today = getTodayString();

  // Controlled inputs: React state is the source of truth
  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setConfirmation('');

    if (!space) {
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

    // TODO: when the backend has a bookings endpoint, send the request here:
    // fetch(`${API_URL}/bookings`, {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     Authorization: `Bearer ${localStorage.getItem('token')}`,
    //   },
    //   body: JSON.stringify({ space, date, startTime, endTime }),
    // });
    // A 409 response would mean the slot is already booked.

    setConfirmation(
      `Booking request ready: ${space} on ${date} from ${startTime} to ${endTime}.`,
    );

    // Clear the form after a successful submit
    setSpace('');
    setDate('');
    setStartTime('');
    setEndTime('');
  }

  return (
    <section className="booking-page">
      <h1>Book a space</h1>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="booking-space">Space</label>
        <select
          id="booking-space"
          value={space}
          onChange={(event) => setSpace(event.target.value)}
        >
          <option value="">Choose a space</option>
          {SPACES.map((name) => (
            <option key={name} value={name}>
              {name}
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

        <button type="submit">Request booking</button>
      </form>
    </section>
  );
}
