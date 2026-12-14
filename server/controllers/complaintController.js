import {
  assignComplaint,
  createComplaint,
  deleteComplaintMediaItem,
  getAdminComplaintStats,
  getAllComplaints,
  getAuthorizedMediaDeliveryUrl,
  getCitizenComplaints,
  getComplaintAssignments,
  getComplaintById,
  resolveComplaintWithEvidence,
  updateComplaintStatus,
  uploadComplaintMedia,
  verifyComplaintResolution,
} from '../services/complaintService.js';
import { migrateLegacyComplaintImages } from '../services/migrationService.js';

export async function create(req, res, next) {
  try {
    const { title, description, category, location, imageUrl } = req.body;
    const files = [];
    if (req.file) files.push(req.file);
    if (Array.isArray(req.files)) {
      files.push(...req.files);
    } else if (req.files && typeof req.files === 'object') {
      if (Array.isArray(req.files.image)) files.push(...req.files.image);
      if (Array.isArray(req.files.images)) files.push(...req.files.images);
    }

    const complaint = await createComplaint(
      { title, description, category, location, imageUrl, files },
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyComplaints(req, res, next) {
  try {
    const result = await getCitizenComplaints(req.user.id, req.query);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const complaint = await getComplaintById(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAll(req, res, next) {
  try {
    const result = await getAllComplaints(req.query);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getStats(_req, res, next) {
  try {
    const stats = await getAdminComplaintStats();

    return res.status(200).json({
      success: true,
      ...stats,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const { status, note, resolutionNote, rejectionReason } = req.body;
    const complaint = await updateComplaintStatus(
      req.params.id,
      { status, note, resolutionNote, rejectionReason, file: req.file },
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Complaint status updated successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function assign(req, res, next) {
  try {
    const {
      departmentId,
      officerName,
      officerDesignation,
      officerContact,
      note,
    } = req.body;
    const result = await assignComplaint(
      req.params.id,
      { departmentId, officerName, officerDesignation, officerContact, note },
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Complaint assigned successfully',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAssignments(req, res, next) {
  try {
    const assignments = await getComplaintAssignments(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      assignments,
    });
  } catch (error) {
    return next(error);
  }
}

export async function resolveWithEvidence(req, res, next) {
  try {
    const complaint = await resolveComplaintWithEvidence(
      req.params.id,
      {
        resolutionNote: req.body?.resolutionNote,
        file: req.file,
      },
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Complaint marked as Resolved with completion evidence',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyResolution(req, res, next) {
  try {
    const { action, verificationNote } = req.body;
    const complaint = await verifyComplaintResolution(
      req.params.id,
      { action, verificationNote },
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Complaint verification updated successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function addMedia(req, res, next) {
  try {
    const files = Array.isArray(req.files)
      ? req.files
      : req.file
        ? [req.file]
        : [];
    const complaint = await uploadComplaintMedia(
      req.params.id,
      { files, mediaCategory: req.body?.mediaCategory },
      req.user
    );

    return res.status(201).json({
      success: true,
      message: 'Media uploaded successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMediaUrl(req, res, next) {
  try {
    const result = await getAuthorizedMediaDeliveryUrl(
      req.params.id,
      req.params.mediaId,
      req.user
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeMedia(req, res, next) {
  try {
    const complaint = await deleteComplaintMediaItem(
      req.params.id,
      req.params.mediaId,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: 'Media deleted successfully',
      complaint,
    });
  } catch (error) {
    return next(error);
  }
}

export async function migrateMedia(_req, res, next) {
  try {
    const report = await migrateLegacyComplaintImages();
    return res.status(200).json({
      success: true,
      message: 'Legacy media migration completed',
      report,
    });
  } catch (error) {
    return next(error);
  }
}
