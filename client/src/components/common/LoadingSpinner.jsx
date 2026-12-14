function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-12"
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-sage border-t-forest" />
      <p className="text-sm font-medium text-forest">{label}</p>
    </div>
  );
}

export default LoadingSpinner;
