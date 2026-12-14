import ImagePreview from './ImagePreview';

const CATEGORY_LABELS = {
  citizen: 'Citizen Report',
  progress: 'Admin Progress',
  resolution: 'Resolution Evidence',
};

function ImageGallery({
  complaintId,
  media = [],
  canDeleteItem = () => false,
  onDeleteItem = null,
}) {
  if (!media.length) {
    return (
      <p className="text-xs text-slate-500">
        No cloud media items attached to this complaint yet.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {media.map((item) => {
        const src = item.legacyUrl
          ? item.legacyUrl
          : `/api/complaints/${complaintId}/media/${item._id}/url`;
        const allowDelete = Boolean(onDeleteItem) && canDeleteItem(item);

        return (
          <div
            key={item._id}
            className="rounded-xl border border-forest/15 bg-warm-white p-2.5"
          >
            <ImagePreview
              src={src}
              alt={`${CATEGORY_LABELS[item.mediaCategory] || 'Complaint'} photo`}
              className="h-36 w-full rounded-lg object-cover"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="rounded bg-sage px-2 py-0.5 text-[11px] font-semibold text-forest">
                {CATEGORY_LABELS[item.mediaCategory] || item.mediaCategory}
              </span>
              {allowDelete && (
                <button
                  type="button"
                  onClick={() => onDeleteItem(item._id)}
                  className="text-[11px] font-semibold text-red-700 hover:underline"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ImageGallery;
