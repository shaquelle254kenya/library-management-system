import { Navigate, useLocation } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const token = localStorage.getItem('token');

  if (!token) {
    // Remember where the user was heading, so login can send them back there
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
