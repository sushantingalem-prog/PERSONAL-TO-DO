import { Link, useLocation, useNavigate } from 'react-router-dom';

function Navbar({ darkMode, onToggleDarkMode, userName }) {
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }

  const initial = userName ? userName.trim().charAt(0).toUpperCase() : 'U';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-badge" aria-hidden="true">
            ✓
          </span>
          <span className="brand-text">Personal To-Do</span>
        </Link>

        <nav className="nav-links">
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link
            to="/profile"
            className={`nav-link ${location.pathname === '/profile' ? 'active' : ''}`}
          >
            Profile
          </Link>
        </nav>

        <div className="nav-actions">
          {userName && (
            <span className="nav-user">
              <span className="avatar-chip" aria-hidden="true">
                {initial}
              </span>
              <span>{userName}</span>
            </span>
          )}
          <button
            type="button"
            className="btn btn-theme btn-sm"
            onClick={onToggleDarkMode}
            aria-label="Toggle dark mode"
          >
            {darkMode ? '☀ Light' : '☾ Dark'}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
