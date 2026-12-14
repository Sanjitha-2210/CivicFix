import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import NotificationBell from '../components/notifications/NotificationBell';
import { useAuth } from '../hooks/useAuth';

function getNavLinkClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive
      ? 'bg-sage font-semibold text-forest'
      : 'text-forest hover:bg-sage/70'
  }`;
}

function MainLayout() {
  const { isAuthenticated, user, logout, loading } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';
  const dashboardPath = isAdmin ? '/admin/dashboard' : '/citizen/dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white text-slate-900">
      <header className="border-b border-forest/10 bg-warm-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-forest text-sm font-bold tracking-tight text-warm-white">
              CF
            </span>
            <div>
              <span className="text-lg font-semibold tracking-tight text-forest">
                CivicFix
              </span>
              <span className="ml-2 hidden rounded-full bg-sage px-2.5 py-0.5 text-xs font-medium text-forest sm:inline-block">
                Civic Portal
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <NavLink to="/" end className={getNavLinkClass}>
              Home
            </NavLink>

            {!loading && isAuthenticated ? (
              <>
                <NavLink to={dashboardPath} className={getNavLinkClass}>
                  Dashboard
                </NavLink>

                {isAdmin ? (
                  <NavLink to="/admin/complaints" className={getNavLinkClass}>
                    All Complaints
                  </NavLink>
                ) : (
                  <>
                    <NavLink
                      to="/citizen/complaints/new"
                      className={getNavLinkClass}
                    >
                      Report Issue
                    </NavLink>
                    <NavLink
                      to="/citizen/complaints"
                      end
                      className={getNavLinkClass}
                    >
                      My Complaints
                    </NavLink>
                  </>
                )}

                <NotificationBell role={user?.role || 'citizen'} variant="light" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-1 rounded-lg border border-forest/20 px-3 py-1.5 text-sm font-medium text-forest transition hover:bg-sage"
                >
                  Logout
                </button>
              </>
            ) : (
              !loading && (
                <>
                  <NavLink
                    to="/citizen/complaints/new"
                    className={getNavLinkClass}
                  >
                    Report an Issue
                  </NavLink>
                  <NavLink to="/login" className={getNavLinkClass}>
                    Login
                  </NavLink>
                  <Link
                    to="/register"
                    className="rounded-lg bg-forest px-3.5 py-1.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
                  >
                    Register
                  </Link>
                </>
              )
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-forest/10 bg-sage/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-4 text-xs text-slate-600 sm:flex-row">
          <p>CivicFix – Real-Time Civic Issue Reporting &amp; Tracking Platform</p>
          <p>MERN Stack · Complaint Management</p>
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
