import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getHomePath } from './NavBar';

const ProtectedRoute = ({ allowedRoles, redirectTo, children }) => {
  const { token, user, role } = useAuth();

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo || getHomePath(role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
