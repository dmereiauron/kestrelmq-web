# Session-aware navigation between website and dashboard

Ticket: Unassigned — direct user request, 2026-12-07.

Cloud auth currently persists a Bearer token in dashboard-origin localStorage.
Website navigation must use that existing session without copying tokens into
URLs, website storage, or parent-domain JavaScript-readable cookies.

Contract: embed a hidden dashboard-origin /session-status page on the website.
An exact-origin, exact-window postMessage exchange returns only a backend-verified
boolean. The parent trusts only its own iframe; the frame trusts only the
configured WEB_URL parent. Login/register continue using the dashboard origin,
so returning to the dashboard preserves the existing session. Demo mode must
never count as an authenticated session. Recheck on focus, pageshow, visibility
and dashboard storage changes. Expired sessions return guest; network failures
remain unknown and offer a neutral Dashboard link, never a false Sign In.

Use canonical production defaults kestrelmq.dev and app.kestrelmq.dev in
production builds; keep localhost defaults for development and explicit env
values for previews. Both apps must use matching public URL configuration.

Acceptance: desktop, mobile and drawer show Dashboard for an authenticated user
and Sign In for a verified guest, with no initial Sign In flash. Untrusted
messages cannot change navigation; token data never crosses the bridge. Existing
localStorage sessions are retained and logout/expiry are reflected. Typecheck,
lint, tests and build pass. No backend, schema, RBAC or queue changes.
Commit separately from the branded 404 fix.

Validation: bridge tests exercise exact origin/window checks, stale response
suppression, login/logout storage changes, backend-verified /auth/me, 401 expiry
and 503 outages. Production build was attempted but Turbopack cannot bind its
internal CSS-worker port in this sandbox (Operation not permitted). Live browser
navigation and deployment remain unverified here.
