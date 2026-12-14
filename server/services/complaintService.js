import crypto from 'crypto';
import Assignment from '../models/Assignment.js';
import Complaint, {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  VALID_STATUS_TRANSITIONS,
} from '../models/Complaint.js';
import Department from '../models/Department.js';
import {
  cleanupOrphanedAssets,
  deleteCloudinaryAsset,
  generateSignedDeliveryUrl,
  uploadComplaintImage,
} from './mediaService.js';
import {
  notifyAdminsForNewComplaint,
  notifyCitizenForComplaint,
} from './notificationService.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_ID_ATTEMPTS = 3;

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function generateComplaintId() {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CF-${yyyy}${mm}${dd}-${suffix}`;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePagination(query = {}) {
  let page = DEFAULT_PAGE;
  let limit = DEFAULT_LIMIT;

  if (query.page !== undefined) {
    const parsedPage = Number(query.page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      throw createHttpError('Page must be a positive integer', 400);
    }
    page = parsedPage;
  }

  if (query.limit !== undefined) {
    const parsedLimit = Number(query.limit);
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      throw createHttpError(
        `Limit must be an integer between 1 and ${MAX_LIMIT}`,
        400
      );
    }
    limit = parsedLimit;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function buildComplaintFilter(query = {}, baseFilter = {}) {
  const filter = { ...baseFilter };

  if (query.status !== undefined && query.status !== '') {
    if (!COMPLAINT_STATUSES.includes(query.status)) {
      throw createHttpError(
        `Invalid status filter. Allowed values: ${COMPLAINT_STATUSES.join(', ')}`,
        400
      );
    }
    filter.status = query.status;
  }

  if (query.category !== undefined && query.category !== '') {
    if (!COMPLAINT_CATEGORIES.includes(query.category)) {
      throw createHttpError(
        `Invalid category filter. Allowed values: ${COMPLAINT_CATEGORIES.join(', ')}`,
        400
      );
    }
    filter.category = query.category;
  }

  if (typeof query.search === 'string' && query.search.trim().length > 0) {
    const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { complaintId: safeRegex },
      { title: safeRegex },
      { description: safeRegex },
      { location: safeRegex },
    ];
  }

  if (query.dateFrom || query.dateTo) {
    filter.createdAt = {};
    if (query.dateFrom) {
      const fromDate = new Date(query.dateFrom);
      if (Number.isNaN(fromDate.getTime())) {
        throw createHttpError('Invalid dateFrom filter', 400);
      }
      filter.createdAt.$gte = fromDate;
    }
    if (query.dateTo) {
      const toDate = new Date(query.dateTo);
      if (Number.isNaN(toDate.getTime())) {
        throw createHttpError('Invalid dateTo filter', 400);
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(query.dateTo).trim())) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = toDate;
    }
  }

  return filter;
}

async function queryPaginatedComplaints(filter, { page, limit, skip }) {
  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reportedBy', 'name email role')
      .populate('assignedDepartment', 'name code isActive')
      .populate('statusHistory.changedBy', 'name role'),
    Complaint.countDocuments(filter),
  ]);

  return {
    complaints,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function populateComplaintDocument(complaint) {
  await complaint.populate('reportedBy', 'name email role');
  await complaint.populate('assignedDepartment', 'name code isActive');
  await complaint.populate('verifiedBy', 'name role');
  await complaint.populate('statusHistory.changedBy', 'name role');
  return complaint;
}

/**
 * Creates a new complaint owned by the authenticated citizen.
 * Forces initial status = 'Reported' and generates a unique complaintId.
 */
export async function createComplaint(
  { title, description, category, location, imageUrl, file, files = [] },
  userId
) {
  const uploadedFiles = [];
  if (file) uploadedFiles.push(file);
  if (Array.isArray(files) && files.length > 0) {
    uploadedFiles.push(...files);
  }

  if (uploadedFiles.length > 3) {
    throw createHttpError(
      'Maximum 3 images can be uploaded per complaint submission',
      400
    );
  }

  const externalUrl = typeof imageUrl === 'string' ? imageUrl.trim() : '';

  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt += 1) {
    const complaintId = generateComplaintId();
    const uploadedMedia = [];

    try {
      for (const f of uploadedFiles) {
        const mediaMeta = await uploadComplaintImage({
          buffer: f.buffer,
          complaintId,
          mediaCategory: 'citizen',
          uploadedBy: userId,
        });
        uploadedMedia.push(mediaMeta);
      }

      const complaint = await Complaint.create({
        complaintId,
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
        imageUrl: externalUrl,
        media: uploadedMedia,
        status: 'Reported',
        reportedBy: userId,
        statusHistory: [
          {
            status: 'Reported',
            note: 'Complaint reported by citizen',
            changedBy: userId,
            changedAt: new Date(),
          },
        ],
      });

      if (uploadedMedia.length > 0 && !complaint.imageUrl) {
        complaint.imageUrl = `/api/complaints/${complaint._id}/media/${complaint.media[0]._id}/url`;
        await complaint.save();
      }

      await populateComplaintDocument(complaint);

      await Promise.all([
        notifyCitizenForComplaint({
          complaint,
          type: 'COMPLAINT_SUBMITTED',
          title: 'Complaint Submitted',
          message: `Your complaint ${complaint.complaintId} ("${complaint.title}") has been submitted.`,
          eventKey: `submitted:${complaint._id}`,
        }),
        notifyAdminsForNewComplaint(complaint),
      ]);

      return complaint;
    } catch (error) {
      await cleanupOrphanedAssets(uploadedMedia);
      const isDuplicateComplaintId =
        error.code === 11000 && error.keyPattern?.complaintId;
      if (isDuplicateComplaintId && attempt < MAX_ID_ATTEMPTS - 1) {
        continue;
      }
      throw error;
    }
  }

  throw createHttpError('Unable to generate a unique complaint ID', 500);
}

/**
 * Lists complaints belonging strictly to the authenticated citizen.
 */
export async function getCitizenComplaints(userId, query) {
  const pagination = parsePagination(query);
  const filter = buildComplaintFilter(query, { reportedBy: userId });
  return queryPaginatedComplaints(filter, pagination);
}

/**
 * Retrieves a single complaint if the user is the owner citizen or an admin.
 */
export async function getComplaintById(complaintObjectId, user) {
  const complaint = await Complaint.findById(complaintObjectId)
    .populate('reportedBy', 'name email role')
    .populate('assignedDepartment', 'name code isActive')
    .populate('verifiedBy', 'name role')
    .populate('statusHistory.changedBy', 'name role');

  if (!complaint) {
    throw createHttpError('Complaint not found', 404);
  }

  const ownerId = complaint.reportedBy?._id?.toString();
  if (user.role !== 'admin' && ownerId !== user.id) {
    throw createHttpError(
      'Access denied. You do not have permission to view this complaint.',
      403
    );
  }

  return complaint;
}

/**
 * Lists all complaints with filtering, search, and pagination (Admin only).
 */
export async function getAllComplaints(query) {
  const pagination = parsePagination(query);
  const filter = buildComplaintFilter(query);
  return queryPaginatedComplaints(filter, pagination);
}

/**
 * Computes real database-backed complaint statistics, status/category
 * distributions, recent complaints, and latest activity (Admin only).
 */
export async function getAdminComplaintStats() {
  const [aggregated, recentComplaints] = await Promise.all([
    Complaint.aggregate([
      {
        $facet: {
          statusCounts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          categoryCounts: [
            { $group: { _id: '$category', count: { $sum: 1 } } },
          ],
          totalCount: [{ $count: 'total' }],
        },
      },
    ]),
    Complaint.find({})
      .sort({ updatedAt: -1 })
      .limit(6)
      .populate('reportedBy', 'name email role')
      .populate('assignedDepartment', 'name code isActive')
      .populate('statusHistory.changedBy', 'name role'),
  ]);

  const facetResult = aggregated[0] || {};
  const statusMap = Object.fromEntries(
    COMPLAINT_STATUSES.map((s) => [s, 0])
  );
  for (const item of facetResult.statusCounts || []) {
    if (item._id in statusMap) {
      statusMap[item._id] = item.count;
    }
  }

  const categoryMap = Object.fromEntries(
    COMPLAINT_CATEGORIES.map((c) => [c, 0])
  );
  for (const item of facetResult.categoryCounts || []) {
    if (item._id in categoryMap) {
      categoryMap[item._id] = item.count;
    }
  }

  const total = facetResult.totalCount?.[0]?.total || 0;

  const latestActivity = recentComplaints.map((c) => {
    const latestEntry =
      c.statusHistory?.[c.statusHistory.length - 1] || null;
    return {
      complaintObjectId: c._id,
      complaintId: c.complaintId,
      title: c.title,
      status: latestEntry?.status || c.status,
      note: latestEntry?.note || '',
      changedBy: latestEntry?.changedBy || null,
      changedAt: latestEntry?.changedAt || c.updatedAt,
    };
  });

  return {
    counts: {
      total,
      reported: statusMap.Reported,
      submitted: statusMap.Submitted,
      underReview: statusMap['Under Review'],
      acknowledged: statusMap.Acknowledged,
      assigned: statusMap.Assigned,
      inProgress: statusMap['In Progress'],
      onHold: statusMap['On Hold'],
      resolved: statusMap.Resolved,
      verified: statusMap.Verified,
      closed: statusMap.Closed,
      reopened: statusMap.Reopened,
      rejected: statusMap.Rejected,
    },
    statusDistribution: COMPLAINT_STATUSES.map((status) => ({
      status,
      count: statusMap[status],
    })),
    categoryDistribution: COMPLAINT_CATEGORIES.map((category) => ({
      category,
      count: categoryMap[category],
    })),
    recentComplaints,
    latestActivity,
  };
}

/**
 * Updates a complaint's status and progress remarks (Admin only) and records statusHistory.
 */
export async function updateComplaintStatus(
  complaintObjectId,
  { status, note, resolutionNote, rejectionReason, file },
  adminUserId
) {
  const complaint = await Complaint.findById(complaintObjectId);
  if (!complaint) {
    throw createHttpError('Complaint not found', 404);
  }

  const allowedNext = VALID_STATUS_TRANSITIONS[complaint.status] || [];
  if (!allowedNext.includes(status)) {
    throw createHttpError(
      `Invalid status transition from '${complaint.status}' to '${status}'`,
      400
    );
  }

  complaint.status = status;

  let historyNote = typeof note === 'string' ? note.trim() : '';
  let uploadedMedia = null;
  let uploadedUrl = '';

  if (file) {
    uploadedMedia = await uploadComplaintImage({
      buffer: file.buffer,
      complaintId: complaint.complaintId,
      mediaCategory: status === 'Resolved' ? 'resolution' : 'progress',
      uploadedBy: adminUserId,
    });
    complaint.media.push(uploadedMedia);
    const addedItem = complaint.media[complaint.media.length - 1];
    uploadedUrl = `/api/complaints/${complaint._id}/media/${addedItem._id}/url`;
    if (status === 'Resolved') {
      complaint.afterImageUrl = uploadedUrl;
    } else {
      complaint.progressImageUrl = uploadedUrl;
    }
  }

  if (status === 'Resolved') {
    complaint.resolutionNote = resolutionNote.trim();
    complaint.resolvedAt = new Date();
    if (!historyNote) {
      historyNote = complaint.resolutionNote;
    }
  } else if (status === 'Rejected') {
    complaint.rejectionReason = rejectionReason.trim();
    if (!historyNote) {
      historyNote = complaint.rejectionReason;
    }
  } else {
    if (historyNote) {
      complaint.progressRemarks = historyNote;
    } else {
      historyNote = `Status updated to ${status}`;
    }
  }

  complaint.statusHistory.push({
    status,
    note: historyNote,
    imageUrl: uploadedUrl,
    changedBy: adminUserId,
    changedAt: new Date(),
  });

  try {
    await complaint.save();
  } catch (error) {
    if (uploadedMedia) {
      await cleanupOrphanedAssets([uploadedMedia]);
    }
    throw error;
  }
  await populateComplaintDocument(complaint);

  const statusNotificationType =
    status === 'Resolved'
      ? 'COMPLAINT_RESOLVED'
      : status === 'Rejected'
        ? 'COMPLAINT_REJECTED'
        : status === 'Verified'
          ? 'COMPLAINT_VERIFIED'
          : status === 'Closed'
            ? 'COMPLAINT_CLOSED'
            : status === 'Reopened'
              ? 'COMPLAINT_REOPENED'
              : status === 'Assigned'
                ? 'COMPLAINT_ASSIGNED'
                : 'STATUS_UPDATED';

  await notifyCitizenForComplaint({
    complaint,
    type: statusNotificationType,
    title: `Complaint ${status}`,
    message: `Your complaint ${complaint.complaintId} status is now "${status}". ${historyNote}`,
    eventKey: `status:${complaint._id}:${complaint.statusHistory.length}:${status}`,
  });

  return complaint;
}

/**
 * Assigns or reassigns a complaint to a department and responsible officer record (Admin only).
 * Never creates officer login accounts; preserves all historical assignment records.
 */
export async function assignComplaint(
  complaintObjectId,
  { departmentId, officerName, officerDesignation, officerContact = '', note = '' },
  adminUserId
) {
  const complaint = await Complaint.findById(complaintObjectId);
  if (!complaint) {
    throw createHttpError('Complaint not found', 404);
  }

  if (['Closed', 'Rejected'].includes(complaint.status)) {
    throw createHttpError(
      `Cannot assign a complaint that is already ${complaint.status}`,
      400
    );
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    throw createHttpError('Selected department not found', 404);
  }
  if (!department.isActive) {
    throw createHttpError('Cannot assign to an inactive department', 400);
  }

  const newOfficerRecord = {
    name: officerName.trim(),
    designation: officerDesignation.trim(),
    contact: typeof officerContact === 'string' ? officerContact.trim() : '',
  };

  const previousDepartment = complaint.assignedDepartment || null;
  const previousOfficer = complaint.assignedOfficer?.name
    ? {
        name: complaint.assignedOfficer.name,
        designation: complaint.assignedOfficer.designation || '',
        contact: complaint.assignedOfficer.contact || '',
      }
    : null;

  const isReassignment = Boolean(previousDepartment || previousOfficer);

  await Assignment.updateMany(
    { complaint: complaint._id, assignmentStatus: 'Active' },
    { assignmentStatus: 'Reassigned' }
  );

  const assignment = await Assignment.create({
    complaint: complaint._id,
    previousDepartment,
    previousOfficer,
    department: department._id,
    officer: newOfficerRecord,
    assignedBy: adminUserId,
    note: typeof note === 'string' ? note.trim() : '',
    assignmentStatus: 'Active',
    assignedAt: new Date(),
  });

  complaint.assignedDepartment = department._id;
  complaint.assignedOfficer = newOfficerRecord;
  complaint.assignedAt = assignment.assignedAt;

  if (complaint.status !== 'Assigned') {
    complaint.status = 'Assigned';
  }

  const actionLabel = isReassignment ? 'Reassigned' : 'Assigned';
  const historyNote =
    (typeof note === 'string' && note.trim()) ||
    `${actionLabel} to ${department.name} — ${newOfficerRecord.name} (${newOfficerRecord.designation})`;

  complaint.statusHistory.push({
    status: 'Assigned',
    note: historyNote,
    changedBy: adminUserId,
    changedAt: new Date(),
  });

  try {
    await complaint.save();
  } catch (error) {
    if (uploadedMedia) {
      await cleanupOrphanedAssets([uploadedMedia]);
    }
    throw error;
  }
  await populateComplaintDocument(complaint);

  await assignment.populate('previousDepartment', 'name code');
  await assignment.populate('department', 'name code');
  await assignment.populate('assignedBy', 'name email role');

  await notifyCitizenForComplaint({
    complaint,
    type: isReassignment ? 'COMPLAINT_REASSIGNED' : 'COMPLAINT_ASSIGNED',
    title: isReassignment
      ? 'Complaint Reassigned'
      : 'Complaint Assigned to Department',
    message: `Your complaint ${complaint.complaintId} has been ${isReassignment ? 'reassigned' : 'assigned'} to ${department.name} (${newOfficerRecord.name}, ${newOfficerRecord.designation}).`,
    eventKey: `assigned:${assignment._id}`,
  });

  return { complaint, assignment };
}

/**
 * Returns permanent assignment history for a complaint (Admin or owner Citizen).
 */
export async function getComplaintAssignments(complaintObjectId, user) {
  const complaint = await getComplaintById(complaintObjectId, user);

  return Assignment.find({ complaint: complaint._id })
    .sort({ assignedAt: -1 })
    .populate('previousDepartment', 'name code')
    .populate('department', 'name code')
    .populate('assignedBy', 'name email role');
}

/**
 * Marks a complaint Resolved with an uploaded after-completion photo (Admin only).
 */
export async function resolveComplaintWithEvidence(
  complaintObjectId,
  { resolutionNote, file },
  adminUserId
) {
  const complaint = await Complaint.findById(complaintObjectId);
  if (!complaint) {
    throw createHttpError('Complaint not found', 404);
  }

  if (['Closed', 'Rejected'].includes(complaint.status)) {
    throw createHttpError(
      `Cannot resolve a complaint that is already ${complaint.status}`,
      400
    );
  }

  if (
    typeof resolutionNote !== 'string' ||
    resolutionNote.trim().length < 5
  ) {
    throw createHttpError(
      'Resolution note is required and must be at least 5 characters',
      400
    );
  }

  if (!file && !complaint.afterImageUrl) {
    throw createHttpError(
      'An after-completion photograph is required to mark the complaint as Resolved',
      400
    );
  }

  let uploadedMedia = null;
  if (file) {
    uploadedMedia = await uploadComplaintImage({
      buffer: file.buffer,
      complaintId: complaint.complaintId,
      mediaCategory: 'resolution',
      uploadedBy: adminUserId,
    });
    complaint.media.push(uploadedMedia);
    const addedItem = complaint.media[complaint.media.length - 1];
    complaint.afterImageUrl = `/api/complaints/${complaint._id}/media/${addedItem._id}/url`;
  }

  complaint.status = 'Resolved';
  complaint.resolutionNote = resolutionNote.trim();
  complaint.resolvedAt = new Date();

  complaint.statusHistory.push({
    status: 'Resolved',
    note: resolutionNote.trim(),
    imageUrl: complaint.afterImageUrl,
    changedBy: adminUserId,
    changedAt: new Date(),
  });

  try {
    await complaint.save();
  } catch (error) {
    if (uploadedMedia) {
      await cleanupOrphanedAssets([uploadedMedia]);
    }
    throw error;
  }
  await populateComplaintDocument(complaint);

  await notifyCitizenForComplaint({
    complaint,
    type: 'COMPLAINT_RESOLVED',
    title: 'Complaint Resolved',
    message: `Your complaint ${complaint.complaintId} has been marked Resolved: ${complaint.resolutionNote}`,
    eventKey: `resolved:${complaint._id}:${complaint.statusHistory.length}`,
  });

  return complaint;
}

/**
 * Admin verification of a Resolved complaint: verify, close, or reopen.
 */
export async function verifyComplaintResolution(
  complaintObjectId,
  { action, verificationNote },
  adminUserId
) {
  const complaint = await Complaint.findById(complaintObjectId);
  if (!complaint) {
    throw createHttpError('Complaint not found', 404);
  }

  let targetStatus;
  if (action === 'verify') {
    if (complaint.status !== 'Resolved') {
      throw createHttpError(
        'Only Resolved complaints can be marked as Verified',
        400
      );
    }
    targetStatus = 'Verified';
  } else if (action === 'close') {
    if (!['Resolved', 'Verified'].includes(complaint.status)) {
      throw createHttpError(
        'Only Resolved or Verified complaints can be Closed',
        400
      );
    }
    targetStatus = 'Closed';
  } else if (action === 'reopen') {
    if (!['Resolved', 'Verified', 'Closed'].includes(complaint.status)) {
      throw createHttpError(
        'Only Resolved, Verified, or Closed complaints can be Reopened',
        400
      );
    }
    targetStatus = 'Reopened';
  }

  complaint.status = targetStatus;
  complaint.verificationNote = verificationNote.trim();
  complaint.verifiedBy = adminUserId;
  complaint.verifiedAt = new Date();

  if (targetStatus === 'Closed') {
    complaint.closedAt = new Date();
    await Assignment.updateMany(
      { complaint: complaint._id, assignmentStatus: 'Active' },
      { assignmentStatus: 'Completed' }
    );
  } else if (targetStatus === 'Reopened') {
    complaint.closedAt = null;
  }

  complaint.statusHistory.push({
    status: targetStatus,
    note: verificationNote.trim(),
    changedBy: adminUserId,
    changedAt: new Date(),
  });

  await complaint.save();
  await populateComplaintDocument(complaint);

  const verifyType =
    targetStatus === 'Verified'
      ? 'COMPLAINT_VERIFIED'
      : targetStatus === 'Closed'
        ? 'COMPLAINT_CLOSED'
        : 'COMPLAINT_REOPENED';

  await notifyCitizenForComplaint({
    complaint,
    type: verifyType,
    title: `Complaint ${targetStatus}`,
    message: `Your complaint ${complaint.complaintId} is now ${targetStatus}: ${complaint.verificationNote}`,
    eventKey: `verify:${complaint._id}:${complaint.statusHistory.length}:${targetStatus}`,
  });

  return complaint;
}

/**
 * Uploads additional cloud media to an existing complaint.
 * Citizens can upload only 'citizen' images to their own complaint (max 3 total).
 * Admins can upload 'progress' or 'resolution' images.
 */
export async function uploadComplaintMedia(
  complaintObjectId,
  { files = [], mediaCategory },
  user
) {
  const complaint = await getComplaintById(complaintObjectId, user);

  if (!Array.isArray(files) || files.length === 0) {
    throw createHttpError('At least one valid image file is required', 400);
  }

  if (
    user.role !== 'admin' &&
    mediaCategory &&
    mediaCategory !== 'citizen'
  ) {
    throw createHttpError(
      'Citizens can only upload citizen issue photographs',
      403
    );
  }

  const targetCategory =
    user.role === 'admin' ? mediaCategory || 'progress' : 'citizen';

  if (targetCategory === 'citizen') {
    const existingCitizenCount = (complaint.media || []).filter(
      (m) => m.mediaCategory === 'citizen'
    ).length;
    if (existingCitizenCount + files.length > 3) {
      throw createHttpError(
        'Maximum 3 citizen images allowed per complaint',
        400
      );
    }
  }

  const uploadedMedia = [];
  try {
    for (const f of files) {
      const meta = await uploadComplaintImage({
        buffer: f.buffer,
        complaintId: complaint.complaintId,
        mediaCategory: targetCategory,
        uploadedBy: user.id,
      });
      uploadedMedia.push(meta);
    }

    complaint.media.push(...uploadedMedia);
    const lastAdded = complaint.media[complaint.media.length - 1];
    const proxyPath = `/api/complaints/${complaint._id}/media/${lastAdded._id}/url`;

    if (targetCategory === 'citizen' && !complaint.imageUrl) {
      complaint.imageUrl = proxyPath;
    } else if (targetCategory === 'progress') {
      complaint.progressImageUrl = proxyPath;
    } else if (targetCategory === 'resolution') {
      complaint.afterImageUrl = proxyPath;
    }

    await complaint.save();
    await populateComplaintDocument(complaint);
    return complaint;
  } catch (error) {
    await cleanupOrphanedAssets(uploadedMedia);
    throw error;
  }
}

/**
 * Issues a short-lived signed Cloudinary URL (or legacy URL) after verifying
 * complaint ownership / admin authorization.
 */
export async function getAuthorizedMediaDeliveryUrl(
  complaintObjectId,
  mediaId,
  user
) {
  const complaint = await getComplaintById(complaintObjectId, user);

  const mediaItem = complaint.media?.id(mediaId);
  if (!mediaItem) {
    throw createHttpError('Media asset not found on this complaint', 404);
  }

  if (mediaItem.legacyUrl) {
    return {
      url: mediaItem.legacyUrl,
      isLegacy: true,
      media: mediaItem,
    };
  }

  const signedUrl = generateSignedDeliveryUrl({
    publicId: mediaItem.publicId,
    resourceType: mediaItem.resourceType || 'image',
    format: mediaItem.format,
    expiresInSeconds: 300,
  });

  return {
    url: signedUrl,
    isLegacy: false,
    expiresInSeconds: 300,
    media: mediaItem,
  };
}

/**
 * Deletes a media asset safely after verifying ownership and business rules.
 */
export async function deleteComplaintMediaItem(
  complaintObjectId,
  mediaId,
  user
) {
  const complaint = await getComplaintById(complaintObjectId, user);

  const mediaItem = complaint.media?.id(mediaId);
  if (!mediaItem) {
    throw createHttpError('Media asset not found on this complaint', 404);
  }

  if (user.role !== 'admin') {
    if (mediaItem.mediaCategory !== 'citizen') {
      throw createHttpError(
        'Citizens cannot delete administrator progress or resolution images',
        403
      );
    }
    if (!['Reported', 'Submitted'].includes(complaint.status)) {
      throw createHttpError(
        'Citizen images can only be deleted while the complaint is in Reported or Submitted status',
        403
      );
    }
  } else if (
    mediaItem.mediaCategory === 'resolution' &&
    ['Resolved', 'Verified', 'Closed'].includes(complaint.status)
  ) {
    const remainingResolution = (complaint.media || []).filter(
      (m) =>
        m.mediaCategory === 'resolution' && m._id.toString() !== mediaId
    );
    if (remainingResolution.length === 0) {
      throw createHttpError(
        'Cannot delete the sole resolution evidence image of a Resolved, Verified, or Closed complaint',
        400
      );
    }
  }

  if (mediaItem.publicId) {
    await deleteCloudinaryAsset(
      mediaItem.publicId,
      mediaItem.resourceType || 'image'
    );
  }

  const mediaPath = `/api/complaints/${complaint._id}/media/${mediaItem._id}/url`;
  complaint.media.pull(mediaItem._id);

  if (complaint.imageUrl === mediaPath) complaint.imageUrl = '';
  if (complaint.progressImageUrl === mediaPath) complaint.progressImageUrl = '';
  if (complaint.afterImageUrl === mediaPath) complaint.afterImageUrl = '';

  await complaint.save();
  await populateComplaintDocument(complaint);
  return complaint;
}
