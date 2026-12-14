import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import NotificationBell from '../components/notifications/NotificationBell';
import { useAuth } from '../hooks/useAuth';

const PRIMARY_ITEMS = [
  { label: 'Overview', to: '/admin/dashboard', matchPath: '/admin/dashboard' },
  {
    label: 'Departments',
    to: '/admin/departments',
    matchPath: '/admin/departments',
  },
  { label: 'All Complaints', to: '/admin/complaints', matchStatus: '' },
];

const COMPLAINT_PROCESS_ITEMS = [
  {
    label: 'Reported',
    to: '/admin/complaints?status=Reported',
    matchStatus: 'Reported',
  },
  {
    label: 'Under Review',
    to: '/admin/complaints?status=Under%20Review',
    matchStatus: 'Under Review',
  },
  {
    label: 'Assigned',
    to: '/admin/complaints?status=Assigned',
    matchStatus: 'Assigned',
  },
  {
    label: 'In Progress',
    to: '/admin/complaints?status=In%20Progress',
    matchStatus: 'In Progress',
  },
  {
    label: 'Resolved',
    to: '/admin/complaints?status=Resolved',
    matchStatus: 'Resolved',
  },
  {
    label: 'Verified',
    to: '/admin/complaints?status=Verified',
    matchStatus: 'Verified',
  },
  {
    label: 'Closed',
    to: '/admin/complaints?status=Closed',
    matchStatus: 'Closed',
  },
  {
    label: 'Rejected',
    to: '/admin/complaints?status=Rejected',
    matchStatus: 'Rejected',
  },
];

function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const currentStatus = searchParams.get('status') || '';

  const isItemActive = (item) => {
    if (item.matchPath) {
      return location.pathname === item.matchPath;
    }
    if (location.pathname !== '/admin/complaints') return false;
    return currentStatus === item.matchStatus;
  };

  const hasActiveProcessStatus = COMPLAINT_PROCESS_ITEMS.some((item) =>
    isItemActive(item)
  );
  const [processOpen, setProcessOpen] = useState(hasActiveProcessStatus);

  useEffect(() => {
    if (hasActiveProcessStatus) {
      setProcessOpen(true);
    }
  }, [hasActiveProcessStatus]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white text-slate-900">
      <header className="border-b border-forest/15 bg-forest text-warm-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-warm-white text-xs font-bold text-forest">
                CF
              </span>
              <span className="text-lg font-semibold tracking-tight">
                CivicFix
              </span>
            </Link>
            <span className="rounded-full border border-gold/60 bg-forest-dark px-2.5 py-0.5 text-xs font-semibold text-gold">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell role="admin" variant="dark" />
            <span className="hidden text-xs text-sage sm:inline">
              {user?.name} ({user?.email})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-warm-white/30 px-3 py-1.5 text-xs font-semibold text-warm-white transition hover:bg-forest-dark"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col md:flex-row">
        {/* Sidebar Navigation */}
        <aside className="border-b border-forest/15 bg-sage/40 p-4 md:w-64 md:shrink-0 md:border-r md:border-b-0">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-forest/70">
            Navigation
          </p>
          <nav
            aria-label="Admin sidebar navigation"
            className="flex flex-col gap-1.5"
          >
            <div className="flex flex-wrap gap-1.5 md:flex-col">
              {PRIMARY_ITEMS.map((item) => {
                const active = isItemActive(item);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-forest text-warm-white'
                        : 'text-forest hover:bg-sage'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {/* Complaint Process Collapsible Group */}
            <div className="mt-2 border-t border-forest/10 pt-2">
              <button
                type="button"
                onClick={() => setProcessOpen((prev) => !prev)}
                aria-expanded={processOpen}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-forest/80 transition hover:bg-sage"
              >
                <span>Complaint Process</span>
                <svg
                  className={`h-4 w-4 transition-transform ${
                    processOpen ? 'rotate-180' : ''
                  }`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {processOpen && (
                <div className="mt-1 flex flex-wrap gap-1 border-l-2 border-forest/15 pl-2.5 md:ml-2 md:flex-col">
                  {COMPLAINT_PROCESS_ITEMS.map((item) => {
                    const active = isItemActive(item);
                    return (
                      <Link
                        key={item.label}
                        to={item.to}
                        className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                          active
                            ? 'bg-forest text-warm-white'
                            : 'text-forest/90 hover:bg-sage'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 hidden rounded-lg border border-forest/20 px-3 py-2 text-left text-sm font-medium text-forest transition hover:bg-sage md:block"
            >
              Logout
            </button>
          </nav>
        </aside>

        <main className="flex-1 p-6 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
