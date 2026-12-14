import { useEffect, useState } from 'react';
import api from '../../services/api';
import { getBackendAssetUrl } from '../../utils/complaintConstants';
import ImageErrorState from './ImageErrorState';
import ImageLoadingState from './ImageLoadingState';

function ImagePreview({
  src,
  alt = 'Complaint image',
  className = 'h-48 w-full rounded-xl border border-forest/15 object-cover',
  placeholderText = 'No image attached.',
}) {
  const [resolvedUrl, setResolvedUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isProtectedMediaPath =
    typeof src === 'string' && src.startsWith('/api/complaints/');

  const loadProtectedUrl = async () => {
    if (!src) return;
    if (!isProtectedMediaPath) {
      setResolvedUrl(getBackendAssetUrl(src));
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const apiPath = src.replace(/^\/api/, '');
      const response = await api.get(apiPath);
      setResolvedUrl(getBackendAssetUrl(response.data?.url || ''));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to authorize image delivery.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProtectedUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  if (!src) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-forest/20 bg-warm-white text-xs text-slate-500">
        {placeholderText}
      </div>
    );
  }

  if (loading) {
    return <ImageLoadingState />;
  }

  if (error) {
    return <ImageErrorState message={error} onRetry={loadProtectedUrl} />;
  }

  if (!resolvedUrl) {
    return null;
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      className={className}
      onError={() => setError('Image failed to load.')}
    />
  );
}

export default ImagePreview;
