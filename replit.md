# GST & Tax Compliance Monitor

A professional AI-powered web application for tracking GST filings, monitoring tax compliance status, and generating AI-driven insights across businesses.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/gst-monitor run dev` — run the frontend (port assigned by workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Demo Credentials

- Admin: `admin@gstmonitor.in` / `admin123`
- User: `demo@gstmonitor.in` / `demo123`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (3 tables: users, compliance_records, audit_logs)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React 18 + Vite + Tailwind CSS + shadcn/ui + Recharts
- Auth: Custom JWT (SHA-256, 7-day expiry) stored in localStorage as `gst_token`

## Where things live

- DB schema: `lib/db/src/schema/` (users.ts, compliance.ts, audit-logs.ts)
- API contract: `lib/api-spec/openapi.yaml`
- Generated hooks: `lib/api-client-react/src/generated/api.ts`
- Generated Zod schemas: `lib/api-zod/src/generated/api.ts`
- API routes: `artifacts/api-server/src/routes/` (auth, compliance, audit, stats, ai, health)
- Frontend pages: `artifacts/gst-monitor/src/pages/`
- Seed data: `artifacts/api-server/src/lib/seed.ts` (30 records, seeded on first startup)

## Architecture decisions

- Auth is simple SHA-256 JWT (no bcrypt) to keep it dependency-light; rotate `SESSION_SECRET` in prod
- AI endpoints are simulated server-side (no external AI API calls) — replace with Groq/Flask calls for real AI
- Soft delete on compliance records (`is_deleted` flag) preserves audit trail
- Stats endpoints use raw SQL aggregations for performance
- `setAuthTokenGetter` from `@workspace/api-client-react/custom-fetch` wires JWT into every API call

## Product

- **Dashboard**: 4 KPI cards (total, compliant, non-compliant, pending), monthly trend chart, status donut, recent activity feed
- **Compliance List**: Paginated table with search, status/GST type filter, CSV export
- **Compliance Detail**: Full record view + AI Describe, AI Recommend, AI Report panels
- **Audit Log**: Full history of all CRUD and AI actions
- **AI Health**: Service status page

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/api-spec/openapi.yaml`, always run codegen before touching frontend or backend types
- Orval auto-derives `<OperationIdPascal>Body` names — never name a component schema that way (causes TS2308)
- Google Fonts must go in `index.html` via `<link>` — not in CSS `@import url(...)` (PostCSS ordering error)
- The `custom-fetch` subpath export must be declared in `lib/api-client-react/package.json` exports

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
