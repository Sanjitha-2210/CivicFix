# Activity 01 – Authentication & Authorization Verification

## Summary
- Verified Citizen registration (`POST /api/auth/register`), Citizen/Admin login (`POST /api/auth/login`), profile retrieval (`GET /api/auth/me`), and Admin-only authorization (`GET /api/auth/admin-check`).
- Confirmed strict two-role separation (`citizen` and `admin`) with server-side role enforcement, `bcryptjs` password hashing (12 rounds), and portal-scoped JWT handling.

## Verification Screenshots
- [01-bug-found.png](screenshots/01-bug-found.png)
- [02-bug-fixed.png](screenshots/02-bug-fixed.png)
- [03-tests-passed.png](screenshots/03-tests-passed.png)
