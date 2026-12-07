# Cloud availability and route completeness

User-authorized scope: verify Cloud main against the dashboard; port workspace alerts from
af7b705 without reverting newer role forwarding; add workspace/member routes; gate live
Cloud auth and marketing with NEXT_PUBLIC_CLOUD_AVAILABLE === 'true' (otherwise offline).
No push, deployment, or database migration execution. Jira lookup is unavailable (DNS).

## Contract and acceptance criteria
- JWT plus workspace membership on tenant routes; only OWNER manages members and billing
  checkout/portal. Members never receive password hashes or alert credentials.
- GET /v1/workspaces lists caller memberships. GET/POST members, PATCH/DELETE members/:id
  use explicit workspace scoping; VIEWER maps to Cloud MEMBER; last owner cannot be removed.
  POST adds an existing registered account, returning 400 for an unknown account.
- Port GET/PATCH alerts and POST alerts/test, plus quota alerts, outbox jobs, and migration
  20261202150000_workspace_alerts (nullable destination, booleans default true, month markers).
  Core validates destinations and performs pinned outbound delivery. No direct tenant HTTP.
- Member changes lock the workspace row inside the transaction to protect the last owner.
- Unavailable Cloud auth never submits; demo and copyable five-minute setup remain available.
- The literal public flag is build-time configuration; true removes rollout notices and restores
  live CTAs regardless of the legacy CLOUD_STATUS value. Self-hosted auth stays available.
- Alerts 404 is terminal and cached without focus/remount retries; form remains hidden.
- Run lint, types, tests, builds; run frontend checks for both flag values. Preserve existing
  untracked files; no credentials logged. No commits requested.

## Verification results (2026-12-07)

| Area | Finding / result |
| --- | --- |
| Starting branches | Both repositories on main; existing untracked Cloud package-lock.json and Web .claude/launch.json preserved |
| Auth, billing, Polar, core-session | Present on main; newer role forwarding preserved |
| Workspaces and members | Missing on main and inspected local/remote refs; added Cloud list/member lifecycle and corrected frontend transport |
| Alerts | Missing on main; ported af7b705 from feat/workspace-system-alerts, including additive migration and transactional quota jobs |
| Cloud quality | prisma:generate, prisma validate, lint, tsc --noEmit, build passed |
| Cloud unit tests | Full run: 127 passed, 2 failed in existing graceful-shutdown.spec.ts because listen is forbidden (EPERM); excluding that file: 127 passed |
| Web quality | lint, typecheck and all 23 tests passed with NEXT_PUBLIC_DEPLOYMENT_MODE=cloud and each availability value false/true |
| Frontend builds | Standard build attempted for both values; Turbopack CSS worker cannot bind a port in this sandbox (EPERM). Webpack fallback cannot handle existing fumadocs-mdx:collections/server scheme |
| Database / live E2E | No migrations applied and no live PostgreSQL/Redis/Polar verification; route registration, guards, tenant scope, client transport, rendered auth states and negative 404 caching covered locally |

Pending pre-rollout migration: prisma/migrations/20261202150000_workspace_alerts/migration.sql;
run pnpm migrate:deploy from kestrelmq-cloud in the deployment environment before backend rollout.
No push or deployment performed. NEXT_PUBLIC_CLOUD_AVAILABLE must be set to literal true in both
Vercel app builds to restore Cloud auth, live CTAs, and hide temporary notices; the old
NEXT_PUBLIC_CLOUD_STATUS value no longer overrides this switch.

## Follow-up authorization

The user reports that the migration has been applied and authorizes committing and pushing
these changes to main in both repositories. The earlier no-push restriction is superseded.
Database execution was performed by the user; it has not been independently reverified here.
