import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();

  // Reading useLocation makes the navbar re-render on every page change,
  // so it notices right after the user logs in or out
  useLocation();

  const user = getUser();
  const isLoggedIn = Boolean(localStorage.getItem('token') && user);
  const isLibrarian = isLoggedIn && user.role === 'LIBRARIAN';
  const isPatron = isLoggedIn && user.role === 'PATRON';

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }

  return (
    <header className="site-header">
      <nav className="navbar">
        <Link
          to={isLibrarian ? '/admin/borrow-requests' : '/'}
          className="site-title"
        >
          Library Catalog
        </Link>

        <div className="nav-links">
          {/* Visitors only see log in and register */}
          {!isLoggedIn && (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}

          {/* Patron menu */}
          {isPatron && (
            <>
              <Link to="/">Catalog</Link>
              <Link to="/my-books">My books</Link>
              <Link to="/book-space">Book a space</Link>
              <Link to="/reading-list" className="reading-list-count">
                Reading list: <strong>{count}</strong>
              </Link>
            </>
          )}

          {/* Librarian menu */}
          {isLibrarian && (
            <>
              <Link to="/admin/borrow-requests">Requests</Link>
              <Link to="/admin/bookings">Bookings</Link>
              <Link to="/admin/book-texts">Book texts</Link>
            </>
          )}

          {isLoggedIn && (
            <button type="button" className="nav-button" onClick={handleLogout}>
              Log out
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
