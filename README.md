# CivicFix – Real-Time Civic Issue Reporting & Tracking Platform

## 1. Project Overview

**CivicFix** is a full-stack MERN web application designed to connect citizens and municipal administrators. Citizens can report local public infrastructure problems, while administrators can review, manage, and track issue resolution.

Supported civic issue categories include:
- Road potholes
- Garbage overflow
- Water leakage
- Drainage blockage
- Broken streetlights
- Public property damage

Planned user roles:
1. **Citizen** – Reports civic issues and tracks their resolution status.
2. **Admin** – Reviews, updates, and manages reported complaints.

---

## 2. Problem Statement

Local civic infrastructure issues often go unreported or lack transparent tracking between citizens and municipal authorities. CivicFix provides a centralized, structured platform for reporting public issues and monitoring their progress in real time.

---

## 3. Technology Stack

### Frontend
- React.js (JSX)
- Vite
- Tailwind CSS (v4 via `@tailwindcss/vite`)
- React Router (`react-router-dom`)
- Axios

### Backend
- Node.js
- Express.js
- Mongoose
- `dotenv`, `cors`, `nodemon`

### Database
- MongoDB Atlas

---

## 4. Project Folder Structure

```text
CivicFix/
├── client/
│   ├── src/
│   │   ├── layouts/
│   │   │   └── MainLayout.jsx
│   │   ├── pages/
│   │   │   └── HomePage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── healthService.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── healthController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── requestLogger.js
│   ├── routes/
│   │   └── healthRoutes.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── .gitignore
├── package.json
└── README.md
```

Additional modular directories (`components/`, `hooks/`, `context/`, `utils/`, `models/`, `services/`, `sockets/`) will be introduced as subsequent modules are implemented.

---

## 5. Prerequisites

- **Node.js** (v18+ recommended; verified with v24.15.0)
- **npm** (v9+ recommended; verified with v11.12.1)
- **Git**
- **MongoDB Atlas** account (for cloud database connectivity)

---

## 6. Installation Instructions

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

## 7. Environment Variable Configuration

Actual `.env` files are excluded from Git via `.gitignore`. Create your local `.env` files from the provided `.env.example` templates.

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

#### How to Obtain `MONGO_URI` from MongoDB Atlas
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free **M0 Cluster** (or select an existing cluster).
3. Under **Security > Database Access**, create a database user with a username and password.
4. Under **Security > Network Access**, add your IP address (or `0.0.0.0/0` for development).
5. Go to **Database > Connect > Drivers**, choose **Node.js**, and copy the connection string.
6. Replace `<username>`, `<password>`, and the database name (e.g., `/civicfix`) in the URI, and paste it as `MONGO_URI` in `server/.env`.

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 8. How to Run Frontend and Backend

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

## 9. API Health-Check Endpoint

### `GET /api/health`

Verifies that the Express API is running and reports the live Mongoose database connection state (`connected`, `connecting`, `disconnecting`, or `disconnected`).

Example response when connected to MongoDB:

```json
{
  "success": true,
  "message": "CivicFix API is running",
  "database": "connected"
}
```

Example response when `MONGO_URI` is not yet configured:

```json
{
  "success": true,
  "message": "CivicFix API is running",
  "database": "disconnected"
}
```

---

## 10. Current Implementation Status

**Only Module 01 (Project Foundation & Configuration) has been implemented.**

Completed in Module 01:
- Root project setup with `concurrently` dev scripts and `.gitignore`
- Express backend with `dotenv`, `cors`, JSON parsing, request logging, error handling, `app.js`/`server.js` separation, Mongoose connection setup, and `GET /api/health`
- React + Vite + Tailwind CSS + React Router + Axios frontend starter page with live API health verification

Not yet implemented (upcoming modules):
- Authentication & role-based access control (Citizen / Admin)
- Complaint submission, listing, and management
- Admin & Citizen dashboards
- Real-time Socket.IO notifications
- Analytics and reporting features
