import { Navigate, useLocation } from 'react-router-dom';

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

export default function AdminRoute({ children }) {
  const location = useLocation();
  const token = localStorage.getItem('token');
  const user = getUser();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'LIBRARIAN') {
    return (
      <p className="message error">This area is for librarians only.</p>
    );
  }

  return children;
}
