import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormError from '../components/common/FormError';
import ImageUploader from '../components/media/ImageUploader';
import { createComplaint } from '../services/complaintService';
import { COMPLAINT_CATEGORIES } from '../utils/complaintConstants';
import { validateComplaintForm } from '../utils/validators';

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'pothole',
  location: '',
  imageUrl: '',
};

function SubmitComplaintPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imageFiles, setImageFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validateComplaintForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setApiError('');

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        location: formData.location.trim(),
      };
      if (formData.imageUrl.trim()) {
        payload.imageUrl = formData.imageUrl.trim();
      }
      if (imageFiles.length > 0) {
        payload.files = imageFiles;
      }

      const data = await createComplaint(payload, setUploadProgress);
      setCreatedComplaint(data.complaint);
      setFormData(INITIAL_FORM);
      setImageFiles([]);
      setUploadProgress(0);
      setFieldErrors({});
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          'Unable to submit complaint. Please check your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <span className="inline-block rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest">
            Citizen Submission
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-forest">
            Report a Civic Issue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Provide clear details and location so municipal teams can review
            your report.
          </p>
        </div>
        <Link
          to="/citizen/complaints"
          className="text-sm font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
        >
          My Complaints
        </Link>
      </div>

      {createdComplaint && (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6"
        >
          <p className="text-sm font-semibold text-emerald-950">
            Complaint submitted successfully!
          </p>
          <p className="mt-1 text-sm text-emerald-900">
            Tracking ID:{' '}
            <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-forest">
              {createdComplaint.complaintId}
            </span>
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={`/citizen/complaints/${createdComplaint._id}`}
              className="rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-warm-white transition hover:bg-forest-dark"
            >
              View Complaint Timeline
            </Link>
            <Link
              to="/citizen/complaints"
              className="rounded-lg border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest transition hover:bg-sage"
            >
              Go to My Complaints
            </Link>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-forest/15 bg-white p-8 shadow-xs">
        <div className="mb-5">
          <FormError message={apiError} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="complaint-title"
              className="block text-sm font-medium text-slate-800"
            >
              Issue Title
            </label>
            <input
              id="complaint-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Deep pothole near 5th Avenue bus stop"
              className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="complaint-category"
                className="block text-sm font-medium text-slate-800"
              >
                Category
              </label>
              <select
                id="complaint-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.category}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="complaint-location"
                className="block text-sm font-medium text-slate-800"
              >
                Location / Area
              </label>
              <input
                id="complaint-location"
                name="location"
                type="text"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., 5th Avenue, Ward 12"
                className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
              {fieldErrors.location && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.location}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="complaint-description"
              className="block text-sm font-medium text-slate-800"
            >
              Description
            </label>
            <textarea
              id="complaint-description"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the issue, severity, and any nearby landmarks..."
              className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-700">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <ImageUploader
            files={imageFiles}
            onChange={setImageFiles}
            maxFiles={3}
            label="Upload Issue Photographs (Optional)"
            helperText="Up to 3 images · JPEG, PNG, or WebP · Max 5 MB each"
            uploading={submitting}
            uploadProgress={uploadProgress}
          />

          <div>
            <label
              htmlFor="complaint-imageUrl"
              className="block text-sm font-medium text-slate-800"
            >
              Or Image URL <span className="text-slate-400">(Optional)</span>
            </label>
            <input
              id="complaint-imageUrl"
              name="imageUrl"
              type="url"
              value={formData.imageUrl}
              onChange={handleChange}
              placeholder="https://example.com/issue-photo.jpg"
              className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            {fieldErrors.imageUrl && (
              <p className="mt-1 text-xs text-red-700">
                {fieldErrors.imageUrl}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default SubmitComplaintPage;
