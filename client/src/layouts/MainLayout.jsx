import { Outlet } from 'react-router-dom';

function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-warm-white text-slate-900">
      <header className="border-b border-forest/10 bg-warm-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-forest text-sm font-bold tracking-tight text-warm-white">
              CF
            </span>
            <div>
              <span className="text-lg font-semibold tracking-tight text-forest">
                CivicFix
              </span>
              <span className="ml-2 rounded-full bg-sage px-2.5 py-0.5 text-xs font-medium text-forest">
                Module 01
              </span>
            </div>
          </div>

          <span className="text-xs font-medium uppercase tracking-wider text-forest/70">
            Foundation &amp; Setup
          </span>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-forest/10 bg-sage/40">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-6 py-4 text-xs text-slate-600 sm:flex-row">
          <p>CivicFix – Real-Time Civic Issue Reporting &amp; Tracking Platform</p>
          <p>MERN Stack Foundation</p>
        </div>
      </footer>
    </div>
  );
}

export default MainLayout;
