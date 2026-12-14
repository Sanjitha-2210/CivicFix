import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/complaints/StatusBadge';
import StatusTimeline from '../components/complaints/StatusTimeline';
import BeforeAfterComparison from '../components/media/BeforeAfterComparison';
import ImageGallery from '../components/media/ImageGallery';
import { useAuth } from '../hooks/useAuth';
import {
  assignComplaint,
  deleteComplaintMedia,
  fetchComplaintAssignments,
  fetchComplaintById,
  resolveComplaintWithEvidence,
  updateComplaintStatus,
  verifyComplaintResolution,
} from '../services/complaintService';
import { fetchDepartments } from '../services/departmentService';
import {
  VALID_STATUS_TRANSITIONS,
  formatCategoryLabel,
  formatDateTime,
} from '../utils/complaintConstants';
import { validateStatusUpdateForm } from '../utils/validators';

function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [complaint, setComplaint] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin department & responsible officer assignment state
  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [officerName, setOfficerName] = useState('');
  const [officerDesignation, setOfficerDesignation] = useState('');
  const [officerContact, setOfficerContact] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Admin resolution photo & resolve state
  const [resolveNote, setResolveNote] = useState('');
  const [afterImageFile, setAfterImageFile] = useState(null);
  const [resolveError, setResolveError] = useState('');
  const [resolveSuccess, setResolveSuccess] = useState('');
  const [resolving, setResolving] = useState(false);

  // Admin verification / close / reopen state
  const [verifyAction, setVerifyAction] = useState('close');
  const [verificationNote, setVerificationNote] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Admin progress & status update state
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [progressImageFile, setProgressImageFile] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [updating, setUpdating] = useState(false);

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detailData, historyData] = await Promise.all([
        fetchComplaintById(id),
        fetchComplaintAssignments(id).catch(() => ({ assignments: [] })),
      ]);

      const loaded = detailData.complaint;
      setComplaint(loaded);
      setAssignments(historyData.assignments || []);

      const transitions = VALID_STATUS_TRANSITIONS[loaded?.status] || [];
      setNextStatus(transitions[0] || '');

      if (loaded?.assignedDepartment?._id) {
        setSelectedDeptId(loaded.assignedDepartment._id);
      }
      if (loaded?.assignedOfficer?.name) {
        setOfficerName(loaded.assignedOfficer.name);
        setOfficerDesignation(loaded.assignedOfficer.designation || '');
        setOfficerContact(loaded.assignedOfficer.contact || '');
      }
      if (loaded?.status === 'Closed') {
        setVerifyAction('reopen');
      } else if (loaded?.status === 'Verified') {
        setVerifyAction('close');
      } else {
        setVerifyAction('close');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load complaint details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    async function loadDepartments() {
      try {
        const deptRes = await fetchDepartments({ activeOnly: true });
        if (!active) return;
        const activeDepts = deptRes.departments || [];
        setDepartments(activeDepts);
        setSelectedDeptId((prev) => prev || activeDepts[0]?._id || '');
      } catch {
        // Handled in assignment section
      }
    }

    loadDepartments();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const availableTransitions = complaint
    ? VALID_STATUS_TRANSITIONS[complaint.status] || []
    : [];

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (assigning) return;
    setAssignError('');
    setAssignSuccess('');

    if (!selectedDeptId) {
      setAssignError('Please select an active department.');
      return;
    }
    if (officerName.trim().length < 2) {
      setAssignError('Responsible officer name is required (min 2 chars).');
      return;
    }
    if (officerDesignation.trim().length < 2) {
      setAssignError('Officer designation is required (min 2 chars).');
      return;
    }

    setAssigning(true);
    try {
      const data = await assignComplaint(id, {
        departmentId: selectedDeptId,
        officerName: officerName.trim(),
        officerDesignation: officerDesignation.trim(),
        officerContact: officerContact.trim(),
        note: assignNote.trim(),
      });
      setComplaint(data.complaint);
      setAssignNote('');
      setAssignSuccess(
        complaint?.assignedOfficer?.name
          ? 'Complaint reassigned successfully.'
          : 'Complaint assigned successfully.'
      );
      const hist = await fetchComplaintAssignments(id);
      setAssignments(hist.assignments || []);
    } catch (err) {
      setAssignError(
        err.response?.data?.message || 'Failed to assign complaint.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (resolving) return;
    setResolveError('');
    setResolveSuccess('');

    if (resolveNote.trim().length < 5) {
      setResolveError(
        'Resolution description is required (at least 5 characters).'
      );
      return;
    }
    if (!afterImageFile && !complaint?.afterImageUrl) {
      setResolveError('Please upload an after-completion photograph.');
      return;
    }

    setResolving(true);
    try {
      const data = await resolveComplaintWithEvidence(id, {
        resolutionNote: resolveNote.trim(),
        file: afterImageFile,
      });
      setComplaint(data.complaint);
      setResolveNote('');
      setAfterImageFile(null);
      setResolveSuccess('Complaint marked as Resolved with completion photo.');
    } catch (err) {
      setResolveError(
        err.response?.data?.message || 'Failed to mark complaint as Resolved.'
      );
    } finally {
      setResolving(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (verifying) return;
    setVerifyError('');
    setVerifySuccess('');

    if (verificationNote.trim().length < 5) {
      setVerifyError(
        'Verification note is required and must be at least 5 characters.'
      );
      return;
    }

    setVerifying(true);
    try {
      const data = await verifyComplaintResolution(id, {
        action: verifyAction,
        verificationNote: verificationNote.trim(),
      });
      setComplaint(data.complaint);
      setVerificationNote('');
      setVerifySuccess('Complaint verification updated successfully.');
      const hist = await fetchComplaintAssignments(id);
      setAssignments(hist.assignments || []);
    } catch (err) {
      setVerifyError(
        err.response?.data?.message || 'Failed to verify complaint resolution.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleRequestUpdate = (e) => {
    e.preventDefault();
    setUpdateError('');
    setUpdateSuccess('');

    const errors = validateStatusUpdateForm({
      status: nextStatus,
      resolutionNote,
      rejectionReason,
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setConfirming(true);
  };

  const handleConfirmUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    setUpdateError('');

    try {
      const payload = { status: nextStatus };
      if (note.trim()) payload.note = note.trim();
      if (progressImageFile) payload.file = progressImageFile;
      if (nextStatus === 'Resolved') {
        payload.resolutionNote = resolutionNote.trim();
      }
      if (nextStatus === 'Rejected') {
        payload.rejectionReason = rejectionReason.trim();
      }

      const data = await updateComplaintStatus(id, payload);
      setComplaint(data.complaint);
      const nextAllowed =
        VALID_STATUS_TRANSITIONS[data.complaint?.status] || [];
      setNextStatus(nextAllowed[0] || '');
      setNote('');
      setProgressImageFile(null);
      setResolutionNote('');
      setRejectionReason('');
      setConfirming(false);
      setUpdateSuccess('Complaint status updated successfully.');
    } catch (err) {
      setUpdateError(
        err.response?.data?.message || 'Failed to update complaint status.'
      );
      setConfirming(false);
    } finally {
      setUpdating(false);
    }
  };

  const backLink = isAdmin ? '/admin/complaints' : '/citizen/complaints';

  if (loading) {
    return <LoadingSpinner label="Loading complaint details..." />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <FormError message={error} />
        <Link
          to={backLink}
          className="mt-4 inline-block text-sm font-semibold text-forest underline"
        >
          Back to complaints
        </Link>
      </div>
    );
  }

  if (!complaint) return null;

  const canAssign =
    isAdmin && !['Closed', 'Rejected'].includes(complaint.status);
  const canResolveWithPhoto =
    isAdmin &&
    !['Resolved', 'Verified', 'Closed', 'Rejected'].includes(complaint.status);
  const canVerify =
    isAdmin && ['Resolved', 'Verified', 'Closed'].includes(complaint.status);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backLink}
          className="text-sm font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
        >
          ← Back to {isAdmin ? 'All Complaints' : 'My Complaints'}
        </Link>
        <span className="font-mono text-sm font-bold text-forest">
          {complaint.complaintId}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Details */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-lg bg-sage px-3 py-1 text-xs font-semibold text-forest">
                {formatCategoryLabel(complaint.category)}
              </span>
              <StatusBadge status={complaint.status} />
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-forest">
              {complaint.title}
            </h1>

            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {complaint.description}
            </p>

            <dl className="mt-6 grid gap-3 border-t border-forest/10 pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Location
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {complaint.location}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Submitted On
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatDateTime(complaint.createdAt)}
                </dd>
              </div>
              {complaint.reportedBy && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Reported By
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {complaint.reportedBy.name} ({complaint.reportedBy.email})
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Last Updated
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatDateTime(complaint.updatedAt)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Assigned Department
                </dt>
                <dd className="mt-1 font-medium text-forest">
                  {complaint.assignedDepartment
                    ? `${complaint.assignedDepartment.name} (${complaint.assignedDepartment.code})`
                    : 'Not assigned yet'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Responsible Officer
                </dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {complaint.assignedOfficer?.name
                    ? `${complaint.assignedOfficer.name} — ${complaint.assignedOfficer.designation}${
                        isAdmin && complaint.assignedOfficer.contact
                          ? ` (${complaint.assignedOfficer.contact})`
                          : ''
                      }`
                    : 'Pending assignment'}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-forest/10 pt-5">
              <BeforeAfterComparison
                beforeSrc={complaint.imageUrl}
                afterSrc={complaint.afterImageUrl}
                title={complaint.title}
              />
            </div>

            {Array.isArray(complaint.media) && complaint.media.length > 0 && (
              <div className="mt-6 border-t border-forest/10 pt-5">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Cloud Media Evidence Gallery
                </p>
                <ImageGallery
                  complaintId={complaint._id}
                  media={complaint.media}
                  canDeleteItem={(item) =>
                    isAdmin ||
                    (item.mediaCategory === 'citizen' &&
                      ['Reported', 'Submitted'].includes(complaint.status))
                  }
                  onDeleteItem={async (mediaId) => {
                    try {
                      const data = await deleteComplaintMedia(
                        complaint._id,
                        mediaId
                      );
                      setComplaint(data.complaint);
                    } catch (err) {
                      setError(
                        err.response?.data?.message ||
                          'Unable to delete image.'
                      );
                    }
                  }}
                />
              </div>
            )}

            {complaint.progressRemarks && (
              <div className="mt-6 rounded-xl border border-forest/15 bg-warm-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Latest Progress Remarks
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {complaint.progressRemarks}
                </p>
              </div>
            )}

            {complaint.resolutionNote && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                  Resolution Details
                </p>
                <p className="mt-1 text-sm text-emerald-950">
                  {complaint.resolutionNote}
                </p>
                {complaint.resolvedAt && (
                  <p className="mt-1 text-xs text-emerald-800">
                    Resolved on {formatDateTime(complaint.resolvedAt)}
                  </p>
                )}
              </div>
            )}

            {complaint.verificationNote && (
              <div className="mt-4 rounded-xl border border-forest/20 bg-sage/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Verification Note
                </p>
                <p className="mt-1 text-sm text-slate-900">
                  {complaint.verificationNote}
                </p>
              </div>
            )}

            {complaint.rejectionReason && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-red-900">
                  Rejection Reason
                </p>
                <p className="mt-1 text-sm text-red-950">
                  {complaint.rejectionReason}
                </p>
              </div>
            )}
          </section>

          {/* Status Timeline */}
          <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="mb-5 text-lg font-semibold text-forest">
              Progress &amp; Status Timeline
            </h2>
            <StatusTimeline history={complaint.statusHistory} />
          </section>

          {/* Assignment History */}
          <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="mb-4 text-lg font-semibold text-forest">
              Assignment History
            </h2>
            {assignments.length === 0 ? (
              <p className="text-sm text-slate-500">
                No department assignments recorded yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {assignments.map((item) => (
                  <li
                    key={item._id}
                    className="rounded-xl border border-forest/10 bg-warm-white p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-forest">
                        {item.department?.name} ({item.department?.code}) →{' '}
                        {item.officer?.name} ({item.officer?.designation})
                      </span>
                      <span className="rounded-full bg-sage px-2.5 py-0.5 text-xs font-semibold text-forest">
                        {item.assignmentStatus}
                      </span>
                    </div>
                    {item.previousDepartment && (
                      <p className="mt-1 text-xs text-slate-500">
                        Previous: {item.previousDepartment?.name}
                        {item.previousOfficer?.name
                          ? ` · ${item.previousOfficer.name} (${item.previousOfficer.designation})`
                          : ''}
                      </p>
                    )}
                    {item.note && (
                      <p className="mt-1 text-xs text-slate-700">{item.note}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      Assigned by {item.assignedBy?.name || 'Admin'} ·{' '}
                      {formatDateTime(item.assignedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Admin Sidebar Panels (Strictly Admin Only) */}
        {isAdmin && (
          <aside className="space-y-6 lg:col-span-1">
            {/* Assign / Reassign Department & Responsible Officer */}
            {canAssign && (
              <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-forest">
                  {complaint.assignedDepartment
                    ? 'Reassign Department & Officer'
                    : 'Assign Department & Officer'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Assign a municipal department and responsible officer record.
                </p>

                {assignSuccess && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                  >
                    {assignSuccess}
                  </div>
                )}

                {assignError && (
                  <div className="mt-3">
                    <FormError message={assignError} />
                  </div>
                )}

                {departments.length === 0 ? (
                  <p className="mt-4 text-xs text-amber-800">
                    No active departments found. Create or seed departments
                    first.
                  </p>
                ) : (
                  <form onSubmit={handleAssignSubmit} className="mt-4 space-y-3">
                    <div>
                      <label
                        htmlFor="assign-dept"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Department
                      </label>
                      <select
                        id="assign-dept"
                        value={selectedDeptId}
                        onChange={(e) => setSelectedDeptId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      >
                        {departments.map((dept) => (
                          <option key={dept._id} value={dept._id}>
                            {dept.name} ({dept.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="assign-officer-name"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Responsible Officer Name{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="assign-officer-name"
                        type="text"
                        value={officerName}
                        onChange={(e) => setOfficerName(e.target.value)}
                        placeholder="e.g., Arjun Kumar"
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="assign-officer-designation"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Designation <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="assign-officer-designation"
                        type="text"
                        value={officerDesignation}
                        onChange={(e) => setOfficerDesignation(e.target.value)}
                        placeholder="e.g., Assistant Civil Engineer"
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="assign-officer-contact"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Contact Info (Optional)
                      </label>
                      <input
                        id="assign-officer-contact"
                        type="text"
                        value={officerContact}
                        onChange={(e) => setOfficerContact(e.target.value)}
                        placeholder="e.g., 9876543210"
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="assign-note"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Assignment Note / Reason
                      </label>
                      <input
                        id="assign-note"
                        type="text"
                        value={assignNote}
                        onChange={(e) => setAssignNote(e.target.value)}
                        placeholder="Reason or instructions..."
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={assigning}
                      className="w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark disabled:opacity-60"
                    >
                      {assigning
                        ? 'Assigning...'
                        : complaint.assignedDepartment
                          ? 'Confirm Reassignment'
                          : 'Confirm Assignment'}
                    </button>
                  </form>
                )}
              </section>
            )}

            {/* Admin Resolution Upload & Mark Resolved */}
            {canResolveWithPhoto && (
              <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-forest">
                  Upload Completion Evidence &amp; Resolve
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Attach after-completion photograph and mark as Resolved.
                </p>

                {resolveSuccess && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                  >
                    {resolveSuccess}
                  </div>
                )}

                {resolveError && (
                  <div className="mt-3">
                    <FormError message={resolveError} />
                  </div>
                )}

                <form onSubmit={handleResolveSubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="admin-after-image"
                      className="block text-xs font-medium text-slate-700"
                    >
                      After-Completion Photo (JPEG/PNG/WEBP, max 5 MB){' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="admin-after-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setAfterImageFile(e.target.files?.[0] || null)
                      }
                      className="mt-1 block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sage file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest hover:file:bg-sage/80"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-resolve-desc"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Resolution Description{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="admin-resolve-desc"
                      rows={3}
                      value={resolveNote}
                      onChange={(e) => setResolveNote(e.target.value)}
                      placeholder="Describe the completed work..."
                      className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={resolving}
                    className="w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark disabled:opacity-60"
                  >
                    {resolving ? 'Uploading...' : 'Upload & Mark Resolved'}
                  </button>
                </form>
              </section>
            )}

            {/* Admin Resolution Verification / Close / Reopen */}
            {canVerify && (
              <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-forest">
                  Verify &amp; Close Complaint
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Verify resolution evidence, close, or reopen if needed.
                </p>

                {verifySuccess && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                  >
                    {verifySuccess}
                  </div>
                )}

                {verifyError && (
                  <div className="mt-3">
                    <FormError message={verifyError} />
                  </div>
                )}

                <form onSubmit={handleVerifySubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="verify-action"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Verification Action
                    </label>
                    <select
                      id="verify-action"
                      value={verifyAction}
                      onChange={(e) => setVerifyAction(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                    >
                      {complaint.status === 'Resolved' && (
                        <option value="verify">Mark Verified</option>
                      )}
                      {['Resolved', 'Verified'].includes(complaint.status) && (
                        <option value="close">Verify &amp; Close</option>
                      )}
                      <option value="reopen">Reopen Complaint</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="verify-note"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Verification Note <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="verify-note"
                      rows={3}
                      value={verificationNote}
                      onChange={(e) => setVerificationNote(e.target.value)}
                      placeholder="Confirm resolution evidence or reason to reopen..."
                      className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark disabled:opacity-60"
                  >
                    {verifying ? 'Saving...' : 'Submit Verification'}
                  </button>
                </form>
              </section>
            )}

            {/* Admin Progress & Status Update Panel */}
            <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
              <h2 className="text-base font-semibold text-forest">
                Update Progress &amp; Status
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Current status: <strong>{complaint.status}</strong>
              </p>

              {updateSuccess && (
                <div
                  role="status"
                  className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                >
                  {updateSuccess}
                </div>
              )}

              {updateError && (
                <div className="mt-4">
                  <FormError message={updateError} />
                </div>
              )}

              {availableTransitions.length === 0 ? (
                <p className="mt-4 rounded-lg bg-sage/60 p-3 text-xs text-slate-700">
                  {complaint.status === 'Resolved'
                    ? 'Use the Verify & Close panel above to verify, close, or reopen.'
                    : `No direct status transitions available from ${complaint.status}.`}
                </p>
              ) : (
                <form onSubmit={handleRequestUpdate} className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-next-status"
                      className="block text-xs font-medium text-slate-700"
                    >
                      New Status
                    </label>
                    <select
                      id="admin-next-status"
                      value={nextStatus}
                      onChange={(e) => {
                        setNextStatus(e.target.value);
                        setFormErrors({});
                        setConfirming(false);
                      }}
                      className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                    >
                      {availableTransitions.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                    {formErrors.status && (
                      <p className="mt-1 text-xs text-red-700">
                        {formErrors.status}
                      </p>
                    )}
                  </div>

                  {nextStatus === 'Resolved' && (
                    <div>
                      <label
                        htmlFor="admin-resolution-note"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Resolution Note <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id="admin-resolution-note"
                        rows={3}
                        value={resolutionNote}
                        onChange={(e) => {
                          setResolutionNote(e.target.value);
                          setConfirming(false);
                        }}
                        placeholder="Describe how the issue was resolved..."
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                      {formErrors.resolutionNote && (
                        <p className="mt-1 text-xs text-red-700">
                          {formErrors.resolutionNote}
                        </p>
                      )}
                    </div>
                  )}

                  {nextStatus === 'Rejected' && (
                    <div>
                      <label
                        htmlFor="admin-rejection-reason"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Rejection Reason <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id="admin-rejection-reason"
                        rows={3}
                        value={rejectionReason}
                        onChange={(e) => {
                          setRejectionReason(e.target.value);
                          setConfirming(false);
                        }}
                        placeholder="Provide the reason for rejecting this complaint..."
                        className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                      />
                      {formErrors.rejectionReason && (
                        <p className="mt-1 text-xs text-red-700">
                          {formErrors.rejectionReason}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="admin-status-note"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Progress Remarks (Optional)
                    </label>
                    <input
                      id="admin-status-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Add progress remarks..."
                      className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm text-slate-900 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-progress-image"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Progress Photo (Optional)
                    </label>
                    <input
                      id="admin-progress-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setProgressImageFile(e.target.files?.[0] || null)
                      }
                      className="mt-1 block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sage file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest hover:file:bg-sage/80"
                    />
                  </div>

                  {!confirming ? (
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
                    >
                      Review Status Change
                    </button>
                  ) : (
                    <div className="rounded-xl border border-gold/50 bg-amber-50 p-3.5">
                      <p className="text-xs font-medium text-slate-800">
                        Confirm changing status from{' '}
                        <strong>{complaint.status}</strong> to{' '}
                        <strong>{nextStatus}</strong>?
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={handleConfirmUpdate}
                          disabled={updating}
                          className="flex-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-warm-white transition hover:bg-forest-dark disabled:opacity-60"
                        >
                          {updating ? 'Updating...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(false)}
                          disabled={updating}
                          className="flex-1 rounded-lg border border-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-forest transition hover:bg-sage"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}

export default ComplaintDetailPage;
