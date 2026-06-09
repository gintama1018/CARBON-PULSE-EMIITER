# CarbonPulse

A full-stack carbon footprint intelligence platform — track daily CO2 emissions across transport, food, energy, shopping, and waste; get AI-powered weekly insights via Gemini; set goals; and benchmark against your community.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `GEMINI_API_KEY` — Google Gemini API key for AI insights
- Required env: `SESSION_SECRET` — Express session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Frontend:** React 18 + Vite + Wouter + TanStack Query + Recharts + Framer Motion + shadcn/ui + Tailwind
- **API:** Express 5
- **DB:** PostgreSQL + Drizzle ORM
- **AI:** Google Gemini 1.5 Flash via @google/generative-ai
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts (20+ endpoints)
- `lib/db/src/schema/` — Drizzle ORM schema: users, activities, emission_factors, insights, goals
- `lib/api-client-react/src/` — Orval-generated React Query hooks + custom fetch with user ID injection
- `artifacts/api-server/src/routes/` — all Express route handlers
- `artifacts/api-server/src/services/carbonCalc.ts` — IPCC AR6 2023 emission factors (in-memory)
- `artifacts/api-server/src/services/gemini.ts` — Gemini 1.5 Flash insight generation
- `artifacts/carbonpulse/src/pages/` — all frontend pages

## Architecture decisions

- **Auth pattern:** No Firebase in backend — uses `x-user-id` header for user identification. Frontend calls `/auth/verify-token` with email, gets user back, stores in localStorage + React context. The `setUserId()` function in `@workspace/api-client-react` injects the header on every request.
- **Emission factors:** In-memory in `carbonCalc.ts` (IPCC AR6 2023 + CEA 2023 regional grid data). Not seeded to DB — `/emission-factors` endpoint reads from that object directly.
- **Dark mode:** Forced globally by adding `dark` class to `document.documentElement` in App.tsx. All CSS variables defined for dark theme only (`:root` and `.dark` are identical).
- **Gemini fallback:** If `GEMINI_API_KEY` is unset or call fails, returns a sensible fallback insight. Never throws to the user.
- **Weekly insight upsert:** `/insights/generate` uses `onConflictDoUpdate` so re-running within the same week overwrites rather than creates a duplicate.

## Product

- **Dashboard (Cockpit):** Today's CO2, weekly budget ring, streak, category donut, recent activities
- **Log Activity:** Category + subcategory picker (from live emission factors), quantity input, real-time CO2 preview, transport mode comparison bar chart
- **AI Insights:** Gemini-powered weekly analysis card (insight text, primary driver, suggested action, projected annual saving), 8-week trend line chart
- **Goals:** Create/archive weekly kg targets per category, live progress bars
- **Community:** Percentile gauge vs regional users, community trend chart
- **Settings:** Display name, region (IN/US/EU/AU), weekly budget kg

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before editing frontend hooks
- Run `pnpm --filter @workspace/db run push` after any DB schema change
- `pnpm run typecheck:libs` must be run before leaf artifact checks if you change any `lib/*` package
- The `custom-fetch.ts` in `lib/api-client-react` is a shared library file (not generated) — Orval only generates the hooks and schemas in `src/generated/`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
