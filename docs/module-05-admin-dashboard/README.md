# Module 05 – Admin Authentication, Dashboard & Complaint Management

## 1. Architecture Overview

Module 05 completes the Admin Portal experience on top of Modules 01–04 without duplicating authentication or complaint APIs:
- **Dedicated Admin Entry (`/admin/login`)**: Uses the existing `POST /api/auth/login` endpoint and `AuthContext`, verifies `user.role === 'admin'`, rejects non-admin accounts with a generic error, and redirects authenticated Admins to `/admin/dashboard`.
- **Admin Shell (`client/src/layouts/AdminLayout.jsx`)**: Responsive sidebar navigation (`Overview`, `All Complaints`, `Reported`, `Acknowledged`, `In Progress`, `Resolved`, `Rejected`, `Logout`).
- **Live Analytics (`GET /api/complaints/stats`)**: MongoDB `$facet` aggregation computes real counts (`total`, `reported`, `acknowledged`, `inProgress`, `resolved`, `rejected`), status distribution, category distribution, recent complaints, and latest activity.
- **Complaint Management (`/admin/complaints`, `/admin/complaints/:id`)**: Server-side pagination, search, status, category, and date-range (`dateFrom`, `dateTo`) filtering, plus status lifecycle updates (`Reported → Acknowledged → In Progress → Resolved`, or `Rejected` with reason) with confirmation.

## 2. Security Model

- Public navigation and `/register` contain no Admin login or Admin signup links.
- Hidden URLs are not relied upon for security: all Admin APIs (`GET /api/complaints`, `GET /api/complaints/stats`, `PATCH /api/complaints/:id/status`, `GET /api/auth/admin-check`) independently enforce `requireAuth` + `authorizeRoles('admin')` on the Express backend.
- Invalid or expired JWTs return `401`; Citizen attempts on Admin APIs return `403`.
- Database-unavailable conditions return `503` via `requireDatabase`.

## 3. Testing Performed & Actual Results

### Automated Backend Tests (`npm test --prefix server`)
- **Result**: **17 passed, 0 failed** (`node --test`).
- **Suites**:
  - `server/test/complaintStatusRoute.test.js` (9 tests): 501-char validation limits, 500-char acceptance, unauthenticated/citizen rejection, invalid status transitions, sanitized Mongoose validation errors.
  - `server/test/module05AdminRoutes.test.js` (8 tests): `401` unauthenticated, `403` citizen role enforcement, invalid/expired JWT rejection, `GET /api/complaints/stats` counts/distributions, `GET /api/complaints` search/status/category/date-range/pagination, invalid query params (`400`), invalid ObjectId (`400`), and DB unavailable (`503`).
- **Note**: Automated `node --test` suites run against the real Express routers/middleware/controllers/services using controlled in-memory Mongoose stubs rather than live Atlas writes.

### Frontend Production Build (`npm run build --prefix client`)
- **Result**: **Passed** (Vite production bundle compiled with 0 errors).

## 4. Known Limitations

- Interactive browser UI clicks were not executed in headless Chrome because Chrome remote debugging (`DevToolsActivePort`) is not enabled in the local environment.
- Real-time Socket.IO push notifications and binary image uploads (Cloudinary/Multer) remain deferred to future modules.
