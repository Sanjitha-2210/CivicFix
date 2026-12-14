import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Complaint from '../models/Complaint.js';
import { uploadComplaintImage } from './mediaService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

function isLocalUploadPath(url) {
  return typeof url === 'string' && url.startsWith('/uploads/');
}

function resolveLocalFilePath(relativeUrl) {
  const normalized = path.normalize(relativeUrl.replace(/^\//, ''));
  const resolved = path.resolve(SERVER_ROOT, normalized);
  if (!resolved.startsWith(SERVER_ROOT + path.sep)) {
    throw new Error('Unsafe legacy upload path');
  }
  return resolved;
}

/**
 * Migrates legacy local /uploads/... complaint images to Cloudinary.
 * Never deletes original local files automatically and skips already-migrated items.
 */
export async function migrateLegacyComplaintImages(cloudinaryClient = null) {
  const candidates = await Complaint.find({
    $or: [
      { imageUrl: /^\/uploads\// },
      { progressImageUrl: /^\/uploads\// },
      { afterImageUrl: /^\/uploads\// },
    ],
  });

  const report = {
    scanned: candidates.length,
    migrated: 0,
    skipped: 0,
    failed: 0,
    details: [],
  };

  const fieldConfigs = [
    { field: 'imageUrl', category: 'citizen' },
    { field: 'progressImageUrl', category: 'progress' },
    { field: 'afterImageUrl', category: 'resolution' },
  ];

  for (const complaint of candidates) {
    let complaintModified = false;

    for (const { field, category } of fieldConfigs) {
      const urlValue = complaint[field];
      if (!isLocalUploadPath(urlValue)) continue;

      const alreadyMigrated = (complaint.media || []).some(
        (m) => m.mediaCategory === category && m.legacyUrl === urlValue
      );
      if (alreadyMigrated) {
        report.skipped += 1;
        continue;
      }

      try {
        const localFilePath = resolveLocalFilePath(urlValue);
        if (!fs.existsSync(localFilePath)) {
          report.failed += 1;
          report.details.push({
            complaintId: complaint.complaintId,
            field,
            status: 'failed',
            reason: 'Local file missing on disk',
          });
          continue;
        }

        const buffer = fs.readFileSync(localFilePath);
        const mediaMeta = await uploadComplaintImage(
          {
            buffer,
            complaintId: complaint.complaintId,
            mediaCategory: category,
            uploadedBy: complaint.reportedBy,
          },
          cloudinaryClient
        );

        complaint.media.push({
          ...mediaMeta,
          legacyUrl: '',
        });
        const added = complaint.media[complaint.media.length - 1];
        complaint[field] = `/api/complaints/${complaint._id}/media/${added._id}/url`;
        complaintModified = true;
        report.migrated += 1;
        report.details.push({
          complaintId: complaint.complaintId,
          field,
          publicId: mediaMeta.publicId,
          status: 'migrated',
        });
      } catch (error) {
        report.failed += 1;
        report.details.push({
          complaintId: complaint.complaintId,
          field,
          status: 'failed',
          reason: error.message,
        });
      }
    }

    if (complaintModified) {
      await complaint.save();
    }
  }

  return report;
}
