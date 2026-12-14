function ImageErrorState({
  message = 'Unable to load image.',
  onRetry = null,
}) {
  return (
    <div
      role="alert"
      className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/60 p-4 text-center"
    >
      <p className="text-xs font-medium text-red-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-50"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export default ImageErrorState;
