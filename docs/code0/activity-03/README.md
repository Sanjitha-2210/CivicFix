# Activity 03 – Backend Security Audit & Hardening

## Summary
- Audited authentication, role-based access control, complaint ownership checks (IDOR prevention), input validation, and file upload handling across the Express backend.
- Hardened image uploads with magic-byte and image-dimension verification (`server/utils/imageValidator.js`), size limits (5 MB), and sanitized error responses (`server/middleware/errorHandler.js`) without leaking internal stack traces or secrets.

## Verification
- Verified via automated backend tests (`npm test --prefix server`: 39 passed, 0 failed) covering 401/403 role & ownership checks, MIME-spoofing rejection, and database unavailability handling (`503`).
