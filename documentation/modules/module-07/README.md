# Module 07 – Real-Time Notification System (Socket.IO)

## 1. Module Overview & Objective
Module 07 adds a persistent, authenticated, real-time notification system to **CivicFix** for both **Citizen** and **Admin** portals using **Socket.IO** and **MongoDB Atlas**. Notifications are persisted in MongoDB before real-time delivery, ensuring offline users see missed notifications upon reconnection or refresh.

## 2. Architecture
1. **Event Source (`complaintService.js`)**: Complaint submission, assignment, reassignment, status updates, resolution, verification, closure, reopening, and rejection trigger `notificationService`.
2. **Persistence & Idempotency (`Notification.js` + `notificationService.js`)**: Every notification is saved to MongoDB with a unique `(recipient, eventKey)` index to prevent duplicates, then emitted via Socket.IO.
3. **Authenticated Socket.IO Server (`server/sockets/socketServer.js`)**:
   - Attached to the shared `http.createServer(app)` in `server/server.js`.
   - Authenticates every handshake JWT, loads the user from MongoDB, rejects deactivated/non-existent accounts, and joins `user:<userId>` (plus `admins` for verified Admin users).
   - Arbitrary client `join` requests are rejected.
4. **Frontend Portals (`socketClient.js`, `useNotifications.js`, `NotificationBell.jsx`)**:
   - Connects after authentication using each portal's isolated token (`civicfix_citizen_token` or `civicfix_admin_token`).
   - Disconnects immediately on logout.
   - Refreshes unread counts and history on reconnect.

## 3. Notification Event Types
- **Citizen**: `COMPLAINT_SUBMITTED`, `COMPLAINT_ASSIGNED`, `COMPLAINT_REASSIGNED`, `STATUS_UPDATED` (`Under Review`, `Acknowledged`, `In Progress`, `On Hold`), `COMPLAINT_RESOLVED`, `COMPLAINT_VERIFIED`, `COMPLAINT_CLOSED`, `COMPLAINT_REOPENED`, `COMPLAINT_REJECTED`.
- **Admin**: `NEW_COMPLAINT` (sent to all active Admin users when a Citizen submits a complaint).

## 4. Database Schema (`server/models/Notification.js`)
- `recipient`: `ObjectId` ref `User` (required)
- `recipientRole`: `'citizen' | 'admin'`
- `title`: `String` (required, max 150)
- `message`: `String` (required, max 500)
- `type`: `String` (enum of supported notification types)
- `complaint`: `ObjectId` ref `Complaint` (required)
- `trackingId`: `String`
- `eventKey`: `String` (unique per `recipient` for duplicate prevention)
- `isRead`: `Boolean` (default `false`)
- `readAt`: `Date` (nullable)
- `createdAt`, `updatedAt`: `Date` (Mongoose timestamps)

## 5. REST API Endpoints (`/api/notifications`)
- `GET /api/notifications` – Paginated notifications for the authenticated user (`?unreadOnly=true`, `?page=1`, `?limit=15`).
- `GET /api/notifications/unread-count` – Unread count for the authenticated user.
- `PATCH /api/notifications/:id/read` – Mark one notification as read (recipient ownership enforced).
- `PATCH /api/notifications/read-all` – Mark all notifications for the authenticated user as read.
- `DELETE /api/notifications/:id` – Delete one notification (recipient ownership enforced).

## 6. Security Measures
- JWT signature, expiration, and MongoDB `User.isActive` verified on every Socket.IO handshake.
- Role determined strictly from MongoDB `User.role`, never from client-supplied claims.
- Cross-user notification access, mark-as-read, and deletion return `403`.
- Separate Citizen and Admin `localStorage` token keys preserved.

## 7. Testing & Results
- **Automated Backend Tests (`npm test --prefix server`)**: **30 passed, 0 failed** (including 7 new Module 07 REST & Socket.IO tests in `server/test/module07Notifications.test.js` using controlled Mongoose stubs for REST tests and real Socket.IO client/server handshakes).
- **Frontend Production Build (`npm run build --prefix client`)**: **Passed** (`0` errors).
- **Live E2E Test**: Verified real MongoDB Atlas persistence, live Socket.IO `'notification:new'` delivery on complaint submission/assignment/status updates, and REST mark-read/delete flows.

## 8. Screenshots
- *[Placeholder: Citizen Notification Bell & Dropdown]*
- *[Placeholder: Admin Real-Time New Complaint Notification]*

## 9. Known Limitations
- Notification UI interactions in Chrome were not executed via automated browser tooling (`DevToolsActivePort` remote debugging is disabled locally); verified via live Socket.IO/HTTP integration tests and Vite production build.
