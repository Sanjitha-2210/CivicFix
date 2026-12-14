import ImagePreview from './ImagePreview';

function BeforeAfterComparison({
  beforeSrc,
  afterSrc,
  title = 'Complaint Evidence',
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
          Before (Reported Issue)
        </p>
        <ImagePreview
          src={beforeSrc}
          alt={`${title} – reported`}
          placeholderText="No reported image attached."
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
          After (Resolution Evidence)
        </p>
        <ImagePreview
          src={afterSrc}
          alt={`${title} – resolution`}
          placeholderText="No completion photo uploaded yet."
        />
      </div>
    </div>
  );
}

export default BeforeAfterComparison;
