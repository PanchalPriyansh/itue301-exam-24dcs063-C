import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Guards a route:
 * - no token            → redirect to "/" (login)
 * - wrong role (if any) → redirect to `redirectTo` (default /my-appointments)
 */
function ProtectedRoute({ children, requiredRole, redirectTo = '/my-appointments' }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}

export default ProtectedRoute;
