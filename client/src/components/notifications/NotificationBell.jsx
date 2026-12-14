import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../hooks/useNotifications';
import { formatRelativeTime } from '../../utils/complaintConstants';

function NotificationBell({ role = 'citizen', variant = 'light' }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    unreadOnly,
    setUnreadOnly,
    loading,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    setOpen(false);
    const targetPath =
      role === 'admin'
        ? `/admin/complaints/${item.complaint}`
        : `/citizen/complaints/${item.complaint}`;
    navigate(targetPath);
  };

  const buttonClasses =
    variant === 'dark'
      ? 'relative inline-flex items-center justify-center rounded-lg border border-warm-white/30 p-2 text-warm-white transition hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-gold'
      : 'relative inline-flex items-center justify-center rounded-lg border border-forest/20 bg-warm-white p-2 text-forest transition hover:bg-sage focus:outline-none focus:ring-2 focus:ring-forest/30';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className={buttonClasses}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold leading-none text-slate-950">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-forest/20 bg-white text-slate-900 shadow-lg sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-forest/10 bg-sage/50 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-forest">
                Notifications
              </h2>
              <p className="text-[11px] text-slate-600">
                {unreadCount} unread
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUnreadOnly((prev) => !prev)}
                className="rounded border border-forest/20 bg-white px-2 py-1 text-[11px] font-medium text-forest hover:bg-sage"
              >
                {unreadOnly ? 'Show All' : 'Unread Only'}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="rounded bg-forest px-2 py-1 text-[11px] font-semibold text-warm-white hover:bg-forest-dark"
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-forest/10">
            {loading ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                Loading notifications...
              </p>
            ) : error ? (
              <div className="p-4 text-center">
                <p className="text-xs text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={refresh}
                  className="mt-2 rounded border border-forest/20 px-3 py-1 text-xs font-semibold text-forest hover:bg-sage"
                >
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                {unreadOnly
                  ? 'No unread notifications.'
                  : 'No notifications yet.'}
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item._id}
                  className={`px-4 py-3 transition ${
                    item.isRead ? 'bg-white' : 'bg-sage/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className="flex-1 text-left focus:outline-none"
                    >
                      <div className="flex items-center gap-2">
                        {!item.isRead && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-gold"
                            aria-label="Unread"
                          />
                        )}
                        <span className="text-xs font-semibold text-forest">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </button>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={() => markAsRead(item._id)}
                          className="text-[11px] font-medium text-forest hover:underline"
                        >
                          Read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeNotification(item._id)}
                        aria-label="Delete notification"
                        className="text-[11px] font-medium text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
