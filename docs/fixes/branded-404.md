# Branded not-found pages

Ticket: Unassigned — direct user request, 2026-12-07.

Provide root Next.js not-found boundaries in marketing and dashboard. Use the
shared visual language, a clear 404 heading, and useful recovery links. Unknown
routes and explicit notFound() calls retain Next.js status/noindex behavior.
No authentication, database, queue, outbound delivery, or tenant changes.

Acceptance: unknown URLs in either app show the branded page; marketing links
home/docs, dashboard links deliveries and the public site. Typecheck, lint, build.
Commit separately from the cross-domain navigation fix.
