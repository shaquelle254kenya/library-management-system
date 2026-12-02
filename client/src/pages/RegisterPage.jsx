import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useCardMode from '../hooks/useCardMode.js';
import FestiveDecor from '../components/FestiveDecor.jsx';
const API_URL = import.meta.env.VITE_API_URL;

export default function RegisterPage() {
  useCardMode();

  const navigate = useNavigate();

  // Controlled inputs: React state is the source of truth
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Same rules as the backend RegisterDto
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError('Your password must be between 8 and 72 characters.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      if (response.status === 409) {
        setError('An account with that email already exists.');
        return;
      }

      if (response.status === 400) {
        setError('Please check your details and try again.');
        return;
      }

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data = await response.json();

      // The API logs the new user in straight away, so save the token
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));

      navigate('/', { replace: true });
    } catch {
      setError('Sorry, we could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card-scene">
            <FestiveDecor />
      <section className="library-card">
        <h1 className="card-title">Library card</h1>
        <p className="card-sub">Register to request books and book study spaces.</p>

        <form className="card-form" onSubmit={handleSubmit}>
          <div className="card-field">
            <label htmlFor="register-name">Name</label>
            <input
              id="register-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="card-field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="card-field">
            <label htmlFor="register-password">Password (8 characters or more)</label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
            />
          </div>

          {error && (
            <p className="card-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="card-button" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="card-switch">
          Already registered? <Link to="/login">Log in</Link>
        </p>

        <span className="card-stamp" aria-hidden="true">
          Due back in 14 days
        </span>
      </section>
    </div>
  );
}
