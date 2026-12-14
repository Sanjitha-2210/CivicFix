# Module 08 – Cloud Media Storage & Secure Image Management

## 1. Module Overview & Objective
Module 08 migrates CivicFix complaint-related image storage from local server disk to **Cloudinary** with magic-byte content validation, private authenticated asset delivery via short-lived signed URLs, safe deletion, and a legacy local-to-cloud migration utility.

## 2. Cloudinary Configuration
Configure backend environment variables in `server/.env` (never in `client/.env` or Git):
```env
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```
If Cloudinary credentials are omitted in development, the Express server still starts cleanly and returns HTTP `503` when a cloud upload is attempted.

## 3. Architecture & Upload Workflow
1. **Upload & Validation (`uploadMiddleware.js` + `imageValidator.js`)**:
   - `multer.memoryStorage()` enforces a 5 MB limit per file (no unvalidated temp files written to disk).
   - `validateImageBuffer()` inspects actual binary signatures and structural headers (JPEG SOI/SOF/EOI, PNG signature/IHDR/IEND, WebP RIFF/WEBP/VP8/VP8L/VP8X), rejecting MIME-spoofed or corrupted files with HTTP `400`.
2. **Cloud Media Service (`server/services/mediaService.js`)**:
   - Uploads validated buffers to `civicfix/complaints/{complaintId}/{mediaCategory}` (`citizen`, `progress`, or `resolution`) with `type: 'authenticated'`.
   - Cleans up orphaned Cloudinary assets automatically if the subsequent MongoDB write fails.

## 4. Private Image Access Strategy
- Cloudinary assets use `type: 'authenticated'` so unrestricted public URLs cannot be guessed or shared.
- Frontend `ImagePreview` requests `GET /api/complaints/:id/media/:mediaId/url`.
- Backend verifies JWT authentication and complaint ownership (owner Citizen or Admin) before generating a 5-minute signed Cloudinary URL.

## 5. Database Schema Changes (`server/models/Complaint.js`)
Embedded `media` array on `Complaint`:
- `publicId`, `resourceType`, `format`, `bytes`, `width`, `height`, `mediaCategory` (`citizen` | `progress` | `resolution`), `uploadedBy`, `uploadedAt`, `legacyUrl`.
- Existing `imageUrl`, `progressImageUrl`, and `afterImageUrl` fields are preserved for backward compatibility.

## 6. API Endpoints
- `POST /api/complaints` – Citizen submission with up to 3 validated images (`image` / `images`).
- `POST /api/complaints/:id/media` – Owner Citizen (`citizen` category) or Admin (`progress` / `resolution` category) image upload.
- `GET /api/complaints/:id/media/:mediaId/url` – Returns a short-lived signed Cloudinary URL (or legacy URL) after ownership verification.
- `DELETE /api/complaints/:id/media/:mediaId` – Safe deletion (Citizens can delete only their own `citizen` image while `Reported`/`Submitted`; Admins cannot delete the sole resolution evidence of a `Resolved`/`Verified`/`Closed` complaint).
- `POST /api/complaints/migrate-media` – Admin-only endpoint to run legacy `/uploads/...` migration.

## 7. Legacy Local Image Migration
Run explicitly via CLI (after configuring Cloudinary credentials in `server/.env`):
```bash
node server/scripts/migrateLocalImages.js
```
- Never deletes original local files automatically.
- Skips already-migrated records (idempotent) and outputs a structured JSON report.
- Rollback: original local files remain intact on disk under `server/uploads/` if needed.

## 8. Frontend Integration
Reusable components in `client/src/components/media/`:
- `ImageUploader.jsx`, `ImagePreview.jsx`, `ImageGallery.jsx`, `BeforeAfterComparison.jsx`, `ImageLoadingState.jsx`, `ImageErrorState.jsx`.

## 9. Testing & Actual Results
- **Automated Backend Tests (`npm test --prefix server`)**: **39 passed, 0 failed** (including 9 new Module 08 tests in `server/test/module08Media.test.js` covering PNG/JPEG/WebP binary validation, MIME-spoofing/corruption/5 MB rejection, mocked Cloudinary upload/signed URL/deletion, 401/403 authorization, and 503 unconfigured check).
- **Frontend Production Build (`npm run build --prefix client`)**: **Passed** (`0` errors).
- **Live Cloudinary Cloud Verification**: **Passed** against MongoDB Atlas and Cloudinary (`glpoxplc`):
  - `CLOUDINARY_PING: ok`
  - Citizen authenticated upload (`POST /api/complaints`): HTTP `201`, uploaded to `civicfix/complaints/{complaintId}/citizen/...` (`format=png`)
  - Signed delivery URL (`GET /api/complaints/:id/media/:mediaId/url`): HTTP `200`, signed URL fetch returned HTTP `200`
  - Admin resolution upload (`POST /api/complaints/:id/resolve`): HTTP `200`, uploaded to `civicfix/complaints/{complaintId}/resolution/...`
  - Cloud media deletion (`DELETE /api/complaints/:id/media/:mediaId`): HTTP `200` with cleanup verified

## 10. Screenshots
- *[Placeholder: Citizen Complaint Submission with ImageUploader Previews]*
- *[Placeholder: Before & After Comparison and Cloud Media Gallery]*
