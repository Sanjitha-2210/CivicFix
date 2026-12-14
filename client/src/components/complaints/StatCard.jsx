function StatCard({ label, value, accent = 'default' }) {
  const accentStyles = {
    default: 'border-forest/15 bg-white',
    sage: 'border-forest/15 bg-sage/60',
    gold: 'border-gold/40 bg-amber-50/40',
    emerald: 'border-emerald-200 bg-emerald-50/50',
    red: 'border-red-200 bg-red-50/40',
  };

  return (
    <div
      className={`rounded-xl border p-4 shadow-xs ${accentStyles[accent] || accentStyles.default}`}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-forest">
        {value}
      </p>
    </div>
  );
}

export default StatCard;
