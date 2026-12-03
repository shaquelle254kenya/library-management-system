import { Navigate, useLocation } from 'react-router-dom';

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

// Only lets a logged-in user with the right role see the page.
// This hides the pages. The real protection is still the API guards.
export default function RequireRole({ role, children }) {
  const location = useLocation();
  const token = localStorage.getItem('token');
  const user = getUser();

  // Not logged in: go to the login page, remembering where they were heading
  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Wrong role: send them to their own area
  if (user.role !== role) {
    const home = user.role === 'LIBRARIAN' ? '/admin/borrow-requests' : '/';
    return <Navigate to={home} replace />;
  }

  return children;
}
