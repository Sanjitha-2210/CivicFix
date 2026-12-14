function PaginationControls({ pagination, onPageChange }) {
  const { page = 1, totalPages = 1, total = 0 } = pagination || {};

  if (total === 0) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm sm:flex-row">
      <p className="text-slate-600">
        Page <span className="font-semibold text-forest">{page}</span> of{' '}
        <span className="font-semibold text-forest">{totalPages}</span> ({total}{' '}
        total)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-forest/20 bg-warm-white px-3 py-1.5 font-medium text-forest transition hover:bg-sage disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-lg border border-forest/20 bg-warm-white px-3 py-1.5 font-medium text-forest transition hover:bg-sage disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default PaginationControls;
