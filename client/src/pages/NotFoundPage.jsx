import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center">
      <div className="rounded-2xl border border-forest/15 bg-white p-10 shadow-xs">
        <span className="inline-block rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest">
          404 – Page Not Found
        </span>
        <h1 className="mt-4 text-2xl font-bold text-forest">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The route you requested does not exist or may have moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-block rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
