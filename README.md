# KestrelMQ Web (`v0.1.0`)

Web frontend, technical documentation, and multi-tenant Control Plane dashboard for **[KestrelMQ](https://github.com/dmereiauron/kestrelmq)** — the self-hosted delivery pipeline for webhooks, email, chat, and custom adapters.

---

## Tech Stack

- **Framework:** Next.js `16.4` (App Router, React `19.3`, `cacheComponents`, `partialPrefetching`, Turbopack)
- **Styling:** Tailwind CSS `v4` (`@tailwindcss/turbopack`) with KestrelMQ dark operational design tokens (`Geist` + `JetBrains Mono`)
- **UI Primitives:** Base UI (`@base-ui/react` + shadcn Base UI components), `lucide-react`, `sonner`
- **Docs Engine:** Fumadocs (`fumadocs-core`, `fumadocs-ui`, `fumadocs-mdx`) powering `/docs` and full-text search at `/api/search`
- **SDK Client:** `@kestrelmq/sdk` (`file:../kestrelmq/sdk`) with typed RFC 9457 `application/problem+json` errors and `X-RateLimit-*` / `Retry-After` header extraction

---

## Architecture

### 1. Same-Origin BFF Proxy (`/api/v1/[...path]`)

Browser requests never call the NestJS origin directly. Instead, `src/lib/kestrel.ts` routes client-side SDK and Control Plane calls through `/api/v1/*` (`src/app/api/v1/[...path]/route.ts`), which forwards requests server-to-server to `${NEXT_PUBLIC_KESTREL_API_URL}/v1/*`:

- **Zero CORS Preflight Friction:** Safely forwards `Authorization`, `X-Workspace-Id`, `X-API-Key`, `Idempotency-Key`, and `X-Request-Id` without browser cross-origin preflight failures.
- **Rate-Limit & Trace Passthrough:** Preserves upstream `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`, and `X-Request-Id` headers for UI banners.
- **RFC 9457 Offline Envelope:** Enforces a 15s upstream timeout (`cache: "no-store"`) and returns a structured `503` `application/problem+json` payload (`https://errors.kestrelmq.io/backend-unreachable`) when the NestJS API is offline.

### 2. Dual-Mode Control Plane (Live API & Stateful Demo Mode)

`AuthProvider` (`src/lib/auth-context.tsx`) manages operator sessions and seamlessly switches the `@kestrelmq/sdk` wrapper between two execution backends:

- **Live API Mode:** Connects to `dmereiauron/kestrelmq` using Argon2id credentials, rotating JWT refresh token families (proactive silent refresh 60s before expiry with single-flight deduplication), and `X-Workspace-Id` tenant isolation.
- **Stateful Demo Mode:** Runs the full Control Plane in the browser (`Acme Commerce` & `Acme Staging` workspaces, cursor-paginated deliveries inspector with `[REDACTED]` secret masking, replay/cancel actions, routing rules, JSON Schema Draft 2020-12 registry, signed inbound gateways, API keys, and RBAC) with `localStorage` persistence (`kmq.auth.session.v1`) and zero backend dependencies.
  - **1-Click Entry:** Visiting `/dashboard/deliveries?demo=1` (via the **Live Demo** CTA on the landing page) automatically invokes `enterDemoMode()` without registration.
  - **Automatic Fallback:** Opening `/dashboard/*` when `${NEXT_PUBLIC_KESTREL_API_URL}/v1/health` is unreachable automatically falls back to Demo Mode.

---

## Quickstart

### Prerequisites

- **Node.js** `>= 22` and `npm`
- Local checkout of [`dmereiauron/kestrelmq`](https://github.com/dmereiauron/kestrelmq) in a sibling directory (`../kestrelmq`) so `@kestrelmq/sdk` (`file:../kestrelmq/sdk`) resolves:

```bash
# Ensure the sibling @kestrelmq/sdk package is built once
cd ../kestrelmq/sdk && npm install && npm run build
cd ../../kestrelmq-web
npm install
```

### Option A: Standalone Demo Mode (No Backend Required)

Run the web app on its own without Docker, PostgreSQL, or Redis:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Live Demo** (or go directly to [http://localhost:3000/dashboard/deliveries?demo=1](http://localhost:3000/dashboard/deliveries?demo=1)) to inspect deliveries, dispatch test events, edit routing rules, and validate schemas against stateful mock data.

### Option B: Full Stack with `dmereiauron/kestrelmq` (Live API Mode)

1. **Boot the KestrelMQ backend on `:3000`** (PostgreSQL 18, Redis 8.2, NestJS API, and BullMQ worker):

   ```bash
   cd ../kestrelmq
   cp .env.example .env   # populate 4 hex secrets (see /docs/getting-started/docker-quickstart)
   docker compose --profile prod up -d --build
   docker compose --profile prod exec api npm run prisma:migrate:deploy
   curl -s http://localhost:3000/v1/health
   ```

2. **Configure & start `kestrelmq-web` on `:3001`:**

   ```bash
   cd ../kestrelmq-web
   cp .env.local.example .env.local
   # NEXT_PUBLIC_KESTREL_API_URL=http://localhost:3000
   npm run dev -- -p 3001
   ```

3. Open [http://localhost:3001/register](http://localhost:3001/register) to create an operator account, provision your first workspace, and toggle between **Live API** and **Demo Mode** at any time from the Control Plane header.

---

## Scripts & Routes

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js 16 Turbopack dev server |
| `npm run lint` | Run ESLint (`eslint-config-next`) |
| `npm run build` | Generate Fumadocs MDX types & build production bundle |
| `npm run start` | Serve production build |

| Route | Purpose |
| --- | --- |
| `/` · `/legal` | Marketing landing page (with 1-click **Live Demo**) & legal terms |
| `/docs` | Fumadocs MDX documentation & architecture guides |
| `/login` · `/register` | Operator authentication flows + Demo Mode entry |
| `/dashboard/deliveries` | Delivery telemetry, keyset pagination, replay/cancel & attempt inspector |
| `/dashboard/rules` | Event routing rules & outbound channel integrations |
| `/dashboard/schemas` | JSON Schema (Draft 2020-12) registry & payload validator |
| `/dashboard/inbound` | Signed inbound webhook gateways (Stripe, Shopify, GitHub, HMAC) |
| `/dashboard/settings` | Workspace settings, API keys, signing secrets & RBAC members |
| `/api/v1/[...path]` | Same-origin BFF proxy to the NestJS Control Plane API |

## License

MIT
