import { useEffect, useMemo, useState } from 'react';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function ImageUploader({
  files = [],
  onChange,
  maxFiles = 3,
  label = 'Upload Photographs',
  helperText = 'JPEG, PNG, or WebP · Max 5 MB per image',
  uploadProgress = 0,
  uploading = false,
}) {
  const [validationError, setValidationError] = useState('');

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    setValidationError('');

    if (selected.length === 0) return;

    if (files.length + selected.length > maxFiles) {
      setValidationError(`You can upload up to ${maxFiles} image(s).`);
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setValidationError(
          `Unsupported format (${file.name}). Only JPEG, PNG, and WebP are allowed.`
        );
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setValidationError(
          `${file.name} exceeds the 5 MB maximum file size.`
        );
        return;
      }
    }

    onChange([...files, ...selected]);
  };

  const handleRemove = (index) => {
    setValidationError('');
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-slate-800">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-slate-500">{helperText}</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={maxFiles > 1}
          disabled={uploading || files.length >= maxFiles}
          onChange={handleFileSelect}
          className="mt-2 block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sage file:px-3 py-2 file:text-xs file:font-semibold file:text-forest hover:file:bg-sage/80 disabled:opacity-50"
        />
      </div>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {validationError}
        </p>
      )}

      {uploading && uploadProgress > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-forest">
            <span>Uploading...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-sage">
            <div
              className="h-full rounded-full bg-forest transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {previews.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {previews.map((item, idx) => (
            <div
              key={`${item.file.name}-${idx}`}
              className="relative overflow-hidden rounded-xl border border-forest/15 bg-warm-white p-1.5"
            >
              <img
                src={item.url}
                alt={item.file.name}
                className="h-28 w-full rounded-lg object-cover"
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
                <span className="truncate text-[11px] text-slate-600">
                  {item.file.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  disabled={uploading}
                  className="shrink-0 text-[11px] font-semibold text-red-700 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ImageUploader;
