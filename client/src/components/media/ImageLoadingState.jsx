function ImageLoadingState({ label = 'Loading image...' }) {
  return (
    <div
      role="status"
      className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-forest/15 bg-sage/30 p-4"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-sage border-t-forest" />
      <span className="text-xs font-medium text-forest">{label}</span>
    </div>
  );
}

export default ImageLoadingState;
