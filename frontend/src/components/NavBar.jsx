import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Links shown to each role. Every link uses <Link>, so navigation never
// triggers a full page reload.
const LINKS_BY_ROLE = {
  patient: [
    { to: '/book', label: 'Book Appointment' },
    { to: '/my-appointments', label: 'My Appointments' },
  ],
  doctor: [{ to: '/doctor', label: 'Doctor Panel' }],
  admin: [{ to: '/my-appointments', label: 'My Appointments' }],
};

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const links = token ? LINKS_BY_ROLE[role] || [] : [];

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <nav className="navbar">
      <div className="navbar__inner container">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'} className="brand">
          <span className="brand__logo" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z" />
            </svg>
          </span>
          <span className="brand__name">
            Medi<span>Slot</span>
          </span>
        </Link>

        <ul className="navbar__links">
          {links.map((link) => (
            <li key={link.to}>
              <Link to={link.to} className={`nav-link ${pathname === link.to ? 'is-active' : ''}`}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="navbar__actions">
          {token ? (
            <>
              <div className="user-chip" title={user?.email}>
                <span className="user-chip__avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                <span className="user-chip__text">
                  <strong>{user?.name}</strong>
                  <small>{role}</small>
                </span>
              </div>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <Link to="/" className="btn btn-primary btn-sm">
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
