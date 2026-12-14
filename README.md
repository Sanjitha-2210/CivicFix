# CivicFix – Real-Time Civic Issue Reporting & Tracking Platform

## 1. Project Overview

**CivicFix** is a full-stack MERN web application designed to connect citizens and municipal administrators. Citizens can report local public infrastructure problems with photos and track resolution progress in real time, while administrators review complaints, assign municipal departments and responsible officers, upload resolution evidence, and close verified issues.

Supported civic issue categories:
- Road potholes (`pothole`)
- Garbage overflow (`garbage`)
- Water leakage (`water leakage`)
- Drainage blockage (`drainage`)
- Broken streetlights (`streetlight`)
- Public property damage (`public property damage`)
- Other (`other`)

User roles (strict two-role architecture):
1. **Citizen** – Registers, logs in, submits complaints with photos, tracks assignment & status history, and receives real-time notifications.
2. **Admin** – Logs in via a dedicated Admin Portal, manages departments, assigns complaints to departments and responsible officers, updates complaint progress, uploads resolution photos, verifies/closes complaints, and receives real-time notifications.

---

## 2. Problem Statement

Local civic infrastructure issues often go unreported or lack transparent tracking between citizens and municipal authorities. CivicFix provides a centralized, role-separated platform for reporting public issues, routing them to the right municipal department, preserving immutable status and assignment histories, and delivering live updates.

---

## 3. Objectives

1. **Streamline Citizen Reporting**: Provide an accessible interface to report civic issues with validated photo evidence and receive unique tracking IDs (`CF-YYYYMMDD-XXXXXX`).
2. **Enforce Strict Role Separation**: Separate Citizen and Admin portals with backend-enforced JWT authentication, role authorization, and ownership checks.
3. **Structured Municipal Workflow**: Support department management, responsible officer assignment records, and a controlled complaint lifecycle (`Reported` → `Under Review` → `Assigned` → `In Progress` → `Resolved` → `Verified` → `Closed`, plus `On Hold`, `Reopened`, and `Rejected`).
4. **Real-Time Transparency**: Deliver instant, database-persisted notifications over Socket.IO without requiring page refreshes.
5. **Secure Cloud Media Storage**: Store citizen and admin evidence in Cloudinary as authenticated assets delivered via short-lived signed URLs.

---

## 4. Key Features

### Citizen Portal (`/login`, `/register`, `/citizen/*`)
- Citizen registration and portal-scoped JWT authentication
- Dashboard with personal complaint statistics and recent reports
- Complaint submission with multi-image preview, client/server validation, and generated tracking ID
- Searchable, filterable, paginated **My Complaints** list
- Complaint detail view with status timeline, assigned department/officer details, before/after photo comparison, and signed cloud media delivery
- Real-time notification bell with unread count, mark-as-read, and delete actions

### Admin Portal (`/admin/login`, `/admin/*`)
- Dedicated Admin login (no public Admin signup; CLI-provisioned only)
- Municipal Overview dashboard with live MongoDB statistics and status/category charts
- Collapsible **Complaint Process** navigation (`All Complaints`, `Reported`, `Under Review`, `Assigned`, `In Progress`, `Resolved`, `Verified`, `Closed`, `Rejected`)
- Department management (create, edit, activate/deactivate, prevent deletion of departments with existing assignments)
- Complaint assignment & reassignment to active departments and embedded responsible officer details (with permanent assignment history)
- Progress updates, resolution photo uploads, verification, and closure
- Real-time notification bell for newly submitted citizen complaints

---

## 5. Technology Stack

### Frontend
- **React.js** (JSX) + **Vite**
- **Tailwind CSS** v4 (`@tailwindcss/vite`)
- **React Router** (`react-router-dom`)
- **Axios** (centralized API client with portal-scoped JWT interceptors)
- **Socket.IO Client** (`socket.io-client`)

### Backend
- **Node.js** + **Express.js**
- **Mongoose** (MongoDB ODM)
- **Socket.IO** (authenticated real-time rooms)
- **Multer** (in-memory multipart upload handling + magic-byte/dimension validation)
- **Cloudinary** (`cloudinary` Node SDK for authenticated cloud storage & signed URLs)
- **Security**: `bcryptjs` (12 salt rounds), `jsonwebtoken`, `cors`, `dotenv`

### Database & Cloud Storage
- **MongoDB Atlas**
- **Cloudinary**

---

## 6. System Architecture

```mermaid
flowchart TD
    subgraph Client["React + Vite Frontend (Port 5173)"]
        CP["Citizen Portal (/login, /register, /citizen/*)"]
        AP["Admin Portal (/admin/login, /admin/*)"]
        SC["Axios HTTP Client + Socket.IO Client (Portal-Scoped JWT)"]
        CP --> SC
        AP --> SC
    end

    subgraph Server["Node.js + Express + Socket.IO Backend (Port 5000)"]
        MW["Security & Validation Middleware (CORS, JWT Auth, Role Guard, Multer + Image Validator)"]
        RT["REST API Routes (/health, /auth, /complaints, /departments, /notifications)"]
        SVC["Business Services (Auth, Complaint, Department, Notification, Media, Migration)"]
        SIO["Socket.IO Server (Authenticated Rooms: user:userId, admins)"]
        MW --> RT --> SVC
        SVC --> SIO
    end

    subgraph Cloud["Managed Cloud Services"]
        MDB[("MongoDB Atlas - Users, Complaints, Departments, Notifications")]
        CLD[("Cloudinary - Authenticated Media Assets & Signed Delivery URLs")]
    end

    SC -->|"HTTPS REST + Multipart"| MW
    SC <-->|"WebSocket + JWT"| SIO
    SVC -->|"Mongoose ODM"| MDB
    SVC -->|"Upload / Sign URL / Delete"| CLD
```

---

## 7. Project Folder Structure

```text
CivicFix/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── media/           # ImageUploader, ImagePreview, ImageGallery, BeforeAfterComparison
│   │   │   └── ...              # ProtectedRoute, RoleBasedRoute, NotificationBell, StatusTimeline, etc.
│   │   ├── context/             # AuthContext, NotificationContext
│   │   ├── hooks/               # useAuth, useNotifications
│   │   ├── layouts/             # MainLayout.jsx, AdminLayout.jsx
│   │   ├── pages/               # HomePage, LoginPage, RegisterPage, AdminLoginPage,
│   │   │                        # CitizenDashboard, MyComplaintsPage, SubmitComplaintPage,
│   │   │                        # ComplaintDetailPage, AdminDashboard, AdminComplaintsPage,
│   │   │                        # AdminDepartmentsPage, UnauthorizedPage, NotFoundPage
│   │   ├── services/            # api.js, authService.js, complaintService.js,
│   │   │                        # departmentService.js, notificationService.js, socketClient.js
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/                  # db.js, cloudinary.js
│   ├── controllers/             # healthController, authController, complaintController,
│   │                            # departmentController, notificationController
│   ├── middleware/              # authMiddleware, roleMiddleware, validationMiddleware,
│   │                            # uploadMiddleware, dbMiddleware, errorHandler, requestLogger
│   ├── models/                  # User.js, Complaint.js, Department.js, Notification.js
│   ├── routes/                  # healthRoutes, authRoutes, complaintRoutes,
│   │                            # departmentRoutes, notificationRoutes
│   ├── scripts/                 # createAdmin.js, migrateLocalImages.js
│   ├── services/                # authService, complaintService, departmentService,
│   │                            # notificationService, mediaService, migrationService
│   ├── sockets/                 # socketManager.js
│   ├── test/                    # Automated Node test suites (39 tests)
│   ├── utils/                   # tokenUtils.js, imageValidator.js, etc.
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/                        # Activity reports, screenshots, and Module 05 docs
├── documentation/               # Module 07 and Module 08 technical reports
├── .gitignore
├── package.json
└── README.md
```

---

## 8. Prerequisites

- **Node.js** (v18+ recommended; verified with v24.15.0)
- **npm** (v9+ recommended; verified with v11.12.1)
- **Git**
- **MongoDB Atlas** account (cloud database)
- **Cloudinary** account (cloud media storage)

---

## 9. Installation Instructions

Clone the repository and install dependencies for the root workspace, backend server, and frontend client:

```bash
npm run install:all
```

Or install each workspace manually:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

---

## 10. Environment Variable Configuration

Actual `.env` files are excluded from Git via `.gitignore`. Create your local `.env` files from the provided `.env.example` templates.

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and fill in your values:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1h
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

#### How to Obtain `MONGO_URI` from MongoDB Atlas
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free **M0 Cluster** (or select an existing cluster).
3. Under **Security > Database Access**, create a database user with a username and password.
4. Under **Security > Network Access**, add your current IP address (or `0.0.0.0/0` for development).
5. Go to **Database > Connect > Drivers**, choose **Node.js**, and copy the connection string into `MONGO_URI`.

#### Provisioning the First Admin Account
Public registration never creates Admin accounts. After configuring `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`, run:

```bash
npm run create-admin --prefix server
```

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 11. How to Run Frontend and Backend

From the project root (`CivicFix/`):

- **Run both backend and frontend together (development mode):**
  ```bash
  npm run dev
  ```
- **Run only the backend (with nodemon):**
  ```bash
  npm run server
  ```
- **Run only the frontend (Vite dev server):**
  ```bash
  npm run client
  ```
- **Run backend in production mode:**
  ```bash
  npm start
  ```

Default local URLs:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

---

## 12. API Overview

### Health Check
- `GET /api/health` – Reports API status and live Mongoose connection state (`connected`, `connecting`, `disconnecting`, `disconnected`).

### Authentication (`/api/auth`)
- `POST /api/auth/register` – Register a new Citizen (`role` enforced server-side)
- `POST /api/auth/login` – Authenticate Citizen or Admin (`200`, returns JWT)
- `GET /api/auth/me` – Get authenticated user profile
- `POST /api/auth/logout` – Client logout confirmation
- `GET /api/auth/admin-check` – Admin-only verification endpoint

### Complaints & Cloud Media (`/api/complaints`)
- `POST /api/complaints` – Citizen creates complaint (with optional validated image uploads to Cloudinary)
- `GET /api/complaints/my` – Citizen lists own complaints (search, status/category filter, pagination)
- `GET /api/complaints/:id` – Owner Citizen or Admin views complaint details & history
- `GET /api/complaints/stats` – Admin dashboard statistics and distributions
- `GET /api/complaints` – Admin lists all complaints with filters, search, date range, and pagination
- `PATCH /api/complaints/:id/status` – Admin updates complaint status with transition validation
- `PATCH /api/complaints/:id/assign` – Admin assigns/reassigns complaint to an active department & officer
- `POST /api/complaints/:id/resolve` – Admin uploads resolution photo(s) and marks resolved
- `POST /api/complaints/:id/verify` – Admin verifies resolution and closes complaint
- `POST /api/complaints/:id/media` – Authorized user uploads media to complaint
- `GET /api/complaints/:id/media/:mediaId/url` – Returns short-lived signed Cloudinary delivery URL (owner or Admin)
- `DELETE /api/complaints/:id/media/:mediaId` – Authorized media deletion from MongoDB & Cloudinary
- `POST /api/complaints/migrate-media` – Admin endpoint to migrate legacy `/uploads/...` images to Cloudinary

### Departments (`/api/departments`)
- `GET /api/departments` – List departments
- `POST /api/departments` – Admin creates department
- `PATCH /api/departments/:id` – Admin updates department details or active status
- `DELETE /api/departments/:id` – Admin deletes unused department (blocked with `409` if assignments exist)

### Notifications (`/api/notifications`)
- `GET /api/notifications` – Paginated notifications for authenticated user (supports unread filter)
- `GET /api/notifications/unread-count` – Unread notification count
- `PATCH /api/notifications/:id/read` – Mark single notification as read (owner only)
- `PATCH /api/notifications/read-all` – Mark all notifications as read
- `DELETE /api/notifications/:id` – Delete notification (owner only)

---

## 13. Current Implementation Status

All core modules **01 through 08** and **Security Activities 03–04** have been implemented and verified:

- **Module 01**: Project foundation, `concurrently` scripts, `.gitignore`, Express + Mongoose + Vite + Tailwind setup, `GET /api/health`
- **Module 02**: Two-role JWT authentication (`citizen`, `admin`), bcryptjs hashing, CLI Admin provisioning, portal-scoped auth contexts
- **Module 03**: Complaint Mongoose model, tracking IDs, status history, ownership & role enforcement
- **Module 04**: Citizen Portal (Dashboard, Submit Complaint, My Complaints, Complaint Details & Timeline)
- **Module 05**: Admin Portal (`/admin/login`, Dashboard with live stats/charts, Complaint Management & filters)
- **Module 06**: Department Management, embedded Officer assignment/reassignment with history, and full complaint lifecycle workflow
- **Activities 03 & 04**: Security audit and remediation (upload magic-byte validation, IDOR/role guards, sanitized error handling)
- **Module 07**: Real-time Socket.IO notifications with MongoDB persistence and live notification bells in both portals
- **Module 08**: Cloudinary authenticated media storage, signed delivery URLs, orphan cleanup, and Before/After image UI ([Module 08 Report](documentation/modules/module-08/README.md))

### Known MVP Trade-offs
- **Client JWT Storage**: Tokens are stored in `localStorage` (scoped separately for Citizen and Admin portals) for this MVP; production deployments should migrate to `HttpOnly`, `Secure`, `SameSite` cookies.
- **Stateless Logout**: `POST /api/auth/logout` clears client-side token state without a server-side token revocation list before expiry (`1h`).

---

## 14. Testing & Build Verification

Run backend automated tests:
```bash
npm test --prefix server
```
Latest verified result: **39 passed, 0 failed, 0 skipped**.

Run frontend production build:
```bash
npm run build --prefix client
```
Latest verified result: **174 modules transformed, built in 1.63s, 0 errors**.

---

## 15. Application Demonstration & Verification Screenshots

### 1. Home Page & Live System Health Check
Live verification showing the React frontend connected to the Express API (`CivicFix API is running`) and MongoDB Atlas (`Connected`).
![Home Page and Live System Health Check](docs/screenshots/01-home-health-check.png)

### 2. Citizen Portal – Report a Civic Issue
Citizen issue submission form with category selection, location input, description, and multi-image upload support.
![Citizen Report a Civic Issue Form](docs/screenshots/02-citizen-report-issue.png)

### 3. Complaint Details & Before / After Resolution Evidence
Side-by-side comparison of the citizen's reported issue photo (`Before`) and the administrator's completion photo (`After`) with resolution details.
![Before and After Resolution Evidence](docs/screenshots/03-before-after-resolution.jpg)

### 4. Progress & Status Timeline
Immutable status history tracking transitions (`Reported` → `In Progress` → `Resolved`) with timestamps, actor roles, and uploaded resolution evidence.
![Progress and Status Timeline](docs/screenshots/04-progress-status-timeline.jpg)

### 5. Citizen Portal – My Complaints & Filtering
Citizen's personal complaint list with live search, status/category filters, unique tracking IDs (`CF-YYYYMMDD-XXXXXX`), and real-time notification bell.
![Citizen My Complaints List](docs/screenshots/05-citizen-my-complaints.png)

### 6. Admin Portal – All Civic Complaints Management
Admin management table displaying all citizen reports with search, status, category, and date-range filters plus pagination.
![Admin All Civic Complaints](docs/screenshots/06-admin-all-complaints.png)

### 7. Admin Portal – Complaint Detail, Assignment & Resolution Upload
Admin detail workspace for assigning departments/officers, updating status, and uploading after-completion photographs to mark a complaint resolved.
![Admin Complaint Detail and Resolution Upload](docs/screenshots/07-admin-complaint-detail-resolve.jpg)

### 8. Admin Dashboard – Status & Category Distribution Analytics
Live MongoDB-backed status breakdown and category distribution charts.
![Admin Status and Category Distribution](docs/screenshots/08-admin-distribution-charts.png)

### 9. Admin Dashboard – Recent Complaints & Latest Activity Feed
Real-time overview of recent citizen submissions and latest administrative status updates.
![Admin Recent Complaints and Latest Activity](docs/screenshots/09-admin-recent-activity.png)

### Activity 01 – Authentication Verification
| Bug Found | Bug Fixed | Backend Tests Passed |
| :---: | :---: | :---: |
| ![Auth Bug Found](docs/code0/activity-01-authentication/screenshots/01-bug-found.png) | ![Auth Bug Fixed](docs/code0/activity-01-authentication/screenshots/02-bug-fixed.png) | ![Auth Tests Passed](docs/code0/activity-01-authentication/screenshots/03-tests-passed.png) |

### Activity 02 – Complaint API Verification
| Bug Found | Bug Fixed | Backend Tests Passed | Frontend Build Passed |
| :---: | :---: | :---: | :---: |
| ![Complaint Bug Found](docs/code0/activity-02-complaint-api/screenshots/01-bug-found.png) | ![Complaint Bug Fixed](docs/code0/activity-02-complaint-api/screenshots/02-bug-fixed.png) | ![Complaint Tests Passed](docs/code0/activity-02-complaint-api/screenshots/03-backend-tests-passed.png) | ![Frontend Build Passed](docs/code0/activity-02-complaint-api/screenshots/04-frontend-build-passed.png) |

### Detailed Module Reports
- [Module 05 – Admin Dashboard](docs/module-05-admin-dashboard/README.md)
- [Module 07 – Real-Time Notifications](documentation/modules/module-07/README.md)
- [Module 08 – Cloud Media Storage (Cloudinary)](documentation/modules/module-08/README.md)
- [Activity 02 – Complaint API](docs/code0/activity-02-complaint-api/README.md)

---

## 16. AI Development Experience (Code0)

CivicFix was built module-by-module using **Code0** as an AI engineering workflow partner alongside **Google Antigravity**. Instead of generating isolated boilerplate, Code0 was used to inspect existing code, design backward-compatible schema and API extensions, catch edge-case security bugs, and write automated `node --test` suites verified against real MongoDB Atlas and Cloudinary instances.

### Specific Tasks Where Code0 Was Used
1. **Authentication & Portal Isolation Verification ([Activity 01](docs/code0/activity-01-authentication/README.md))**: Audited JWT issuance, `bcryptjs` hashing, and Citizen/Admin token separation so Citizen and Admin sessions do not collide in the browser.
2. **Complaint Status Validation & API Hardening ([Activity 02](docs/code0/activity-02-complaint-api/README.md))**: Identified and fixed status-transition and `resolutionNote`/`rejectionReason` length-validation edge cases, backed by `server/test/complaintStatusRoute.test.js`.
3. **Backend Security Audit & Upload Validation ([Activity 03](docs/code0/activity-03/README.md))**: Hardened multipart image uploads with magic-byte and dimension checks (`server/utils/imageValidator.js`), IDOR ownership checks, and sanitized `400`/`403`/`503` error handling.
4. **Department Assignment & Real-Time Socket.IO Notifications (Modules 06–07)**: Designed the department/officer assignment workflow, authenticated Socket.IO rooms (`user:<userId>`, `admins`), and automated tests in `server/test/module06Workflow.test.js` and `server/test/module07Notifications.test.js`.
5. **Cloudinary Authenticated Media & Signed URLs (Module 08)**: Migrated complaint and resolution photo storage from local disk to authenticated Cloudinary assets with short-lived signed delivery URLs and orphan cleanup (`server/test/module08Media.test.js`).
