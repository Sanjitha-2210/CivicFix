import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from '../../utils/complaintConstants';

function ComplaintFilters({
  filters,
  onFilterChange,
  onReset,
  showSearch = true,
  showDateRange = false,
}) {
  return (
    <div className="rounded-xl border border-forest/15 bg-white p-4 shadow-xs">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {showSearch && (
          <div>
            <label
              htmlFor="filter-search"
              className="block text-xs font-medium text-slate-600"
            >
              Search
            </label>
            <input
              id="filter-search"
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder="ID, title, or location..."
              className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="filter-status"
            className="block text-xs font-medium text-slate-600"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium text-slate-600"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
            className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {showDateRange && (
          <>
            <div>
              <label
                htmlFor="filter-date-from"
                className="block text-xs font-medium text-slate-600"
              >
                From Date
              </label>
              <input
                id="filter-date-from"
                type="date"
                value={filters.dateFrom || ''}
                onChange={(e) => onFilterChange('dateFrom', e.target.value)}
                className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
            </div>

            <div>
              <label
                htmlFor="filter-date-to"
                className="block text-xs font-medium text-slate-600"
              >
                To Date
              </label>
              <input
                id="filter-date-to"
                type="date"
                value={filters.dateTo || ''}
                onChange={(e) => onFilterChange('dateTo', e.target.value)}
                className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
            </div>
          </>
        )}

        <div className="flex items-end">
          <button
            type="button"
            onClick={onReset}
            className="w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm font-medium text-forest transition hover:bg-sage focus:outline-none focus:ring-2 focus:ring-forest/20"
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
}

export default ComplaintFilters;
