# Code0 Activity 02 – Complaint Status Validation Fix

## Original bug

Admin status-update requests with a `resolutionNote` or `rejectionReason` longer than 500 characters passed request validation. Mongoose then rejected the document against the schema maximum, and the central error handler returned HTTP 500.

## Root cause

`validateStatusUpdate` enforced required fields and minimum lengths but did not enforce the schema's 500-character maximum. Mongoose `ValidationError` instances were not classified as client errors, and the error handler returned the original error message for them.

## Files changed

- `server/models/Complaint.js` — exported a shared 500-character status-note limit and used it for status history notes, resolution notes, and rejection reasons.
- `server/middleware/validationMiddleware.js` — rejects oversized resolution notes, rejection reasons, and optional status notes with clear HTTP 400 messages before the controller/service runs.
- `server/middleware/errorHandler.js` — maps Mongoose `ValidationError` to a generic HTTP 400 response and uses a generic message for server errors instead of exposing internal error text. Existing explicit application status codes remain intact.
- `server/test/complaintStatusRoute.test.js` — added eight tests exercising the actual Express complaint router.
- `server/package.json` — added `npm test` using Node's built-in test runner.

No live complaint data or `.env` files were modified.

## Fix implemented

Request validation now enforces the same 500-character limit as the model before database work. Mongoose validation failures that still occur are returned as `400 Request validation failed`, without exposing schema internals. Authentication, role authorization, and status-transition middleware remain in the route flow and are covered by tests.

## Verification and actual results

`npm test --prefix server`

- **Passed:** 9 tests, 0 failures.
- Covered 501-character resolution and rejection values returning HTTP 400 before model lookup; 500-character resolution, rejection, and optional status notes completing valid updates; unauthenticated and citizen requests rejected; invalid transitions rejected without save; and sanitized Mongoose validation errors.
- Tests made HTTP requests through the actual Express complaint router, authentication and role middleware, request validation, controller, service, and central error handler.

`npm run build --prefix client`

- **Passed:** Vite production build; 130 modules transformed.

## Verification limitations

The route tests use a controlled `Complaint.findById` mock and an in-memory Mongoose document whose `save` method runs Mongoose document validation without writing to MongoDB. The router's database-ready middleware is satisfied in the test process; no live MongoDB connection, real complaint record, or production API request was used. Therefore, route/middleware/controller/service behavior is verified under the controlled test setup, not against a live database.

An initial test invocation failed due to an incorrect test import; the import was corrected, and the final run passed all 9 tests.