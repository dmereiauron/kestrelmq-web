<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# KestrelMQ Web Monorepo Agent Instructions (`AGENTS.md` / `CLAUDE.md`)

Before reading or modifying any code in `kestrelmq-web`, **ALWAYS** load and enforce:

## 1. Shared Spec-Driven SDLC & Cross-Repo Invariants
- `../specs/ARCHITECTURE.md` *(fallback: `../kestrelmq/specs/ARCHITECTURE.md`)* — Core invariants across all 3 KestrelMQ repos:
  - **RBAC & Multi-Tenancy:** Respect `OWNER` / `ADMIN` / `VIEWER` role capabilities in `apps/dashboard`, scope all Control Plane requests by active workspace, and route browser API mutations through the BFF proxy (`/api/v1/[...path]`) using `@kestrelmq/api-client` RFC 9457 Problem Details handling.
  - **Secret & Token Hygiene:** Never expose server secrets, raw credentials, or unmasked keys in client bundles or logs.
  - **Clean Git History:** Use `feat(KAN-XXX): <summary>` with **zero AI attribution footers or `Co-Authored-By` trailers**.
- `../specs/_TEMPLATE.md` & `../specs/features/KAN-XXX-<slug>.md` — Always read the active feature spec and Jira `Acceptance Criteria` before editing code.
- `../specs/workflows/create-spec-ticket.md` & `../specs/workflows/run-jira-worker.md` — Canonical workflows invoked via `/create-spec-ticket` and `/run-jira-worker` in both Antigravity (`.agent/workflows/`, `twg` CLI) and Claude Code (`.claude/commands/`, `mcp__atlassian__*`).

## 2. Monorepo Structure & Verification Gates (`npm` + Turborepo)
- Workspaces: `apps/web` (`@kestrelmq/web`, Fumadocs & marketing), `apps/dashboard` (`@kestrelmq/dashboard`, Control Plane & BFF), `packages/ui` (`@kestrelmq/ui`, Tailwind v4 + Base UI), `packages/api-client`, `packages/config`.
- Mandatory verification before opening a PR:
  ```bash
  npm run typecheck
  npm run lint
  npm run build
  ```
