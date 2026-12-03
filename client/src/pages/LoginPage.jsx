import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useCardMode from '../hooks/useCardMode.js';
import FestiveDecor from '../components/FestiveDecor.jsx';
const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  useCardMode();

  const navigate = useNavigate();
  const location = useLocation();

  // Where to go after login (set by ProtectedRoute), or the home page
  const redirectTo = location.state?.from?.pathname ?? '/';

  // Controlled inputs: React state is the source of truth
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (response.status === 401) {
        setError('Invalid email or password.');
        return;
      }

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data = await response.json();

      // Save the JWT (and the user's details) so the app remembers the login
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));

            // Librarians go to their own area, patrons to where they were heading
      navigate(
        data.user.role === 'LIBRARIAN' ? '/admin/borrow-requests' : redirectTo,
        { replace: true },
      );
    } catch {
      setError('Sorry, we could not log you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
        <div className="card-scene">
      <section className="library-card">
        <FestiveDecor />
        <h1 className="card-title">Library card</h1>
        <p className="card-sub">Log in to request books and book study spaces.</p>

        <form className="card-form" onSubmit={handleSubmit}>
          <div className="card-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="card-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="card-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="card-button" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="card-switch">
          No card yet? <Link to="/register">Register</Link>
        </p>

        <span className="card-stamp" aria-hidden="true">
          Due back in 14 days
        </span>
      </section>
    </div>
  );
}
