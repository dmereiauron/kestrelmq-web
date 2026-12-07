# KestrelMQ Web Monorepo (`v0.1.0`)

npm workspaces + Turborepo monorepo powering the public marketing site, Fumadocs MDX documentation, and multi-tenant Control Plane dashboard for **[KestrelMQ](https://github.com/dmereiauron/kestrelmq)** — the self-hosted delivery pipeline for webhooks, email, chat, and custom adapters.

---

## Workspace Layout

```text
kestrelmq-web/
├── apps/
│   ├── web/            # @kestrelmq/web — Landing page, /legal, /ui-kit & Fumadocs (/docs) [port 3001]
│   └── dashboard/      # @kestrelmq/dashboard — Auth, Control Plane (/dashboard/*) & BFF proxy [port 3002]
└── packages/
    ├── ui/             # @kestrelmq/ui — Tailwind v4 tokens, Base UI / shadcn primitives & Kestrel components
    ├── api-client/     # @kestrelmq/api-client — Typed REST/BFF client, RFC 9457 errors & @kestrelmq/sdk Demo Mode
    └── config/         # @kestrelmq/config — Shared TypeScript & ESLint 9 flat configs
```

---

## Tech Stack

- **Monorepo:** npm workspaces + Turborepo (`turbo.json`)
- **Framework:** Next.js `16.4` (App Router, React `19.3`, `cacheComponents`, `partialPrefetching`, Turbopack)
- **Styling:** Tailwind CSS `v4` (`@tailwindcss/turbopack`) with KestrelMQ dark operational design tokens (`Geist` + `JetBrains Mono`)
- **UI Primitives (`@kestrelmq/ui`):** Base UI (`@base-ui/react` + shadcn Base UI components), `lucide-react`, `sonner`
- **Docs Engine (`@kestrelmq/web`):** Fumadocs (`fumadocs-core`, `fumadocs-ui`, `fumadocs-mdx`) powering `/docs` and `/api/search` with zero dashboard/SDK runtime dependencies
- **Control Plane Client (`@kestrelmq/api-client`):** Wraps `@kestrelmq/sdk` with typed RFC 9457 `application/problem+json` errors and `X-RateLimit-*` / `Retry-After` header extraction

---

## Environment Variables & Deployment

### `apps/web` (`kestrelmq.dev` — Vercel Root Directory: `apps/web`)

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_DASHBOARD_URL` | `https://app.kestrelmq.dev` in production; `http://localhost:3002` in development | Origin of `@kestrelmq/dashboard` for Sign In, Register, and Live Demo CTAs |

### `apps/dashboard` (`app.kestrelmq.dev` — Vercel Root Directory: `apps/dashboard`)

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_KESTREL_API_URL` | `http://localhost:3000` | Base URL of the NestJS / Railway Control Plane API (`NEXT_PUBLIC_API_URL` supported as fallback) |
| `NEXT_PUBLIC_WEB_URL` | `https://kestrelmq.dev` in production; `http://localhost:3001` in development | Origin of `@kestrelmq/web` for brand logo and Fumadocs links |

The website checks the existing dashboard session through a hidden `/session-status`
frame. It exchanges only a verified sign-in status with exact origin and window
checks; credentials remain on the dashboard origin. Set `NEXT_PUBLIC_WEB_URL`
and `NEXT_PUBLIC_DASHBOARD_URL` consistently in both apps when using custom or
preview domains. Allow the dashboard frame in any custom `frame-src` policy, and
allow the website origin in the dashboard’s `frame-ancestors` policy. Login/logout
and returning to the website refresh the navigation without copying tokens.

> **Backend CORS Note:** Browser requests inside `apps/dashboard` proxy through its same-origin BFF Route Handler (`/api/v1/[...path]`). On the NestJS / Railway backend, set `CORS_ORIGIN=https://app.kestrelmq.dev` (or `http://localhost:3002` locally) for any direct browser requests.

---

## Quickstart

### Install & Develop

```bash
npm install

# Run both apps in parallel (web on :3001, dashboard on :3002)
npm run dev

# Or run a single app
npm run dev:web
npm run dev:dashboard
```

### Build, Lint & Typecheck

```bash
npm run typecheck
npm run lint
npm run build
```

## License

MIT
