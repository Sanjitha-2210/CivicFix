function DistributionChart({ title, items = [], total = 0, barColorClass = 'bg-forest' }) {
  return (
    <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
      <h2 className="text-base font-semibold text-forest">{title}</h2>

      {items.length === 0 || total === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No complaint data available yet.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const percentage =
              total > 0 ? Math.round((item.count / total) * 100) : 0;
            const barClass = item.colorClass || barColorClass;

            return (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>{item.label}</span>
                  <span className="font-mono text-forest">
                    {item.count} ({percentage}%)
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-sage">
                  <div
                    className={`h-full rounded-full ${barClass}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default DistributionChart;
