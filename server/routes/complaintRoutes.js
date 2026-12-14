import { Router } from 'express';
import {
  addMedia,
  assign,
  create,
  getAll,
  getAssignments,
  getById,
  getMediaUrl,
  getMyComplaints,
  getStats,
  migrateMedia,
  removeMedia,
  resolveWithEvidence,
  updateStatus,
  verifyResolution,
} from '../controllers/complaintController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  uploadAfterImage,
  validateUploadedImages,
} from '../middleware/uploadMiddleware.js';
import {
  validateAssignComplaint,
  validateCreateComplaint,
  validateObjectIdParam,
  validateStatusUpdate,
  validateVerifyComplaint,
} from '../middleware/validationMiddleware.js';

const router = Router();

// Citizen routes
router.post(
  '/',
  requireAuth,
  requireDatabase,
  authorizeRoles('citizen'),
  uploadAfterImage.fields([
    { name: 'image', maxCount: 1 },
    { name: 'images', maxCount: 3 },
  ]),
  validateUploadedImages,
  validateCreateComplaint,
  create
);

router.get(
  '/my',
  requireAuth,
  requireDatabase,
  authorizeRoles('citizen'),
  getMyComplaints
);

// Admin routes
router.get(
  '/stats',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  getStats
);

router.post(
  '/migrate-media',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  migrateMedia
);

router.get(
  '/',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  getAll
);

router.patch(
  '/:id/status',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  validateObjectIdParam('id'),
  uploadAfterImage.single('progressImage'),
  validateUploadedImages,
  validateStatusUpdate,
  updateStatus
);

router.post(
  '/:id/assign',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  validateObjectIdParam('id'),
  validateAssignComplaint,
  assign
);

router.post(
  '/:id/resolve',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  validateObjectIdParam('id'),
  uploadAfterImage.single('afterImage'),
  validateUploadedImages,
  resolveWithEvidence
);

router.patch(
  '/:id/verify',
  requireAuth,
  requireDatabase,
  authorizeRoles('admin'),
  validateObjectIdParam('id'),
  validateVerifyComplaint,
  verifyResolution
);

// Shared owner-or-admin routes (defined after /my, /stats, /migrate-media)
router.post(
  '/:id/media',
  requireAuth,
  requireDatabase,
  validateObjectIdParam('id'),
  uploadAfterImage.array('images', 3),
  validateUploadedImages,
  addMedia
);

router.get(
  '/:id/media/:mediaId/url',
  requireAuth,
  requireDatabase,
  validateObjectIdParam('id'),
  validateObjectIdParam('mediaId'),
  getMediaUrl
);

router.delete(
  '/:id/media/:mediaId',
  requireAuth,
  requireDatabase,
  validateObjectIdParam('id'),
  validateObjectIdParam('mediaId'),
  removeMedia
);

router.get(
  '/:id/assignments',
  requireAuth,
  requireDatabase,
  validateObjectIdParam('id'),
  getAssignments
);

router.get(
  '/:id',
  requireAuth,
  requireDatabase,
  validateObjectIdParam('id'),
  getById
);

export default router;
