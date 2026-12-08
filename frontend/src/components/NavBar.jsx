import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? getHomePath(role) : '/'} className="brand">
          <span className="brand-mark">M</span>
          <span>MediSlot Clinic</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {!token && (
            <>
              <Link to="/" className={isActive('/')}>
                Login
              </Link>
              <Link to="/register" className={isActive('/register')}>
                Register
              </Link>
            </>
          )}

          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}

          {token && role === 'admin' && (
            <Link to="/admin" className={isActive('/admin')}>
              Admin Dashboard
            </Link>
          )}
        </nav>

        {token && user && (
          <div className="nav-user">
            <div className="user-pill">
              <span className="user-name">{user.name}</span>
              <span className="role-tag">{role}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export const getHomePath = (role) => {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  if (role === 'patient') return '/book';
  return '/';
};

export default NavBar;
