import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();

  // Reading useLocation makes the navbar re-render on every page change,
  // so it notices right after the user logs in or out
  useLocation();

  const isLoggedIn = Boolean(localStorage.getItem('token'));

  function handleLogout() {
    localStorage.removeItem('token');
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="navbar">
        <Link to="/" className="site-title">
          Library Catalog
        </Link>

        <div className="nav-links">
          <Link to="/">Catalog</Link>
          <Link to="/book-space">Book a space</Link>

          <span className="reading-list-count">
            Reading list: <strong>{count}</strong>
          </span>

          {isLoggedIn ? (
            <button type="button" className="nav-button" onClick={handleLogout}>
              Log out
            </button>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
