# DB Connect — Full Build Plan

## Project Summary
Multi-tenant SaaS profit dashboard. Merchants connect Shopify, Meta Ads, and Eventbrite to see true profit and unit economics in one place.

## Stack
See STACK.md for full details.

## Phase Status

| Phase | Name | Status |
|-------|------|--------|
| 0 | Setup | ✅ Complete |
| 1 | Backend Architecture | ✅ Complete |
| 2 | Data Model | ✅ Complete |
| 3 | Auth | ✅ Complete |
| 4 | Connectors / OAuth | ⬜ Next |
| 5 | Frontend Dashboard | ⬜ Pending |
| 6 | Real Data (on signal) | ⬜ Not started |

---

## Phase 0 — Setup ✅
**Goal:** Working repo, all deps installed, /docs files created, subagents scaffolded.

Completed:
- Next.js 16 app scaffolded with TypeScript strict mode, Tailwind v4, App Router, src/ dir
- Production deps: @clerk/nextjs, @prisma/client, zod, recharts, lucide-react, clsx, tailwind-merge, class-variance-authority, svix
- Dev deps: prisma, vitest, @playwright/test, @testing-library/react, prettier, eslint-plugin-security, dotenv
- tsconfig.json: strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes + noImplicitReturns + noFallthroughCasesInSwitch
- shadcn/ui initialized + baseline components added (card, badge, separator, button, input, label, select, dialog, dropdown-menu, skeleton, tooltip, tabs)
- Prisma 6 initialized with prisma.config.ts
- next.config.ts: security headers (CSP, HSTS, X-Frame-Options, etc.) + Clerk/Shopify/Meta/Eventbrite in CSP connect-src
- .env.example: all required env var placeholders
- /docs: PLAN.md, DECISIONS.md, STACK.md, ARCHITECTURE.md, TODO.md
- .claude/agents/: file-explorer (Haiku), implementor (Sonnet), architect (Opus)
- CLAUDE.md + AGENTS.md at project root

---

## Phase 1 — Backend Architecture ⬜
**Goal:** API structure, Prisma singleton, health check endpoint, tenant isolation pattern.

Key files to create:
- `src/lib/db.ts` — Prisma client singleton
- `src/lib/encrypt.ts` — AES-256-GCM encrypt/decrypt
- `src/lib/tenant.ts` — getTenantId(), assertOwnership()
- `src/lib/api-response.ts` — success(), error(), zodError()
- `src/app/api/health/route.ts` — GET /api/health
- `src/middleware.ts` — Clerk auth middleware
- `src/app/api/webhooks/clerk/route.ts` — user lifecycle events

**Security flags:**
- encrypt.ts must throw immediately if TOKEN_ENCRYPTION_KEY is missing/wrong length
- Webhook handler must verify Svix signature before acting

**Verify:** `curl localhost:3000/api/health` → `{ "status": "ok", "db": "ok" }`

---

## Phase 2 — Data Model ⬜
**Goal:** Complete Prisma schema, migrations, realistic mock seed data.

Key files:
- `prisma/schema.prisma` — all models with Decimal(12,4) for money
- `src/lib/profit-engine.ts` — pure calculation functions
- `prisma/seed.ts` — 90 days realistic mock data

**Verify:** `npx prisma studio` — seed data with realistic P&L

---

## Phase 3 — Auth ⬜
**Goal:** Clerk sign-up/login, DB account on signup, multi-tenant isolation enforced.

**Accounts needed:**
- Create Clerk app at dashboard.clerk.com
- Copy publishable key + secret key to .env.local

Key files:
- `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`
- `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`
- `src/app/layout.tsx` — wrap with ClerkProvider
- `src/app/(dashboard)/layout.tsx` — auth guard
- `src/app/onboarding/page.tsx`

**Verify:** Sign up → account row in DB. Incognito → redirects to /sign-in.

---

## Phase 4 — Connectors / OAuth ⬜
**Goal:** OAuth flows for Shopify, Meta, Eventbrite. Tokens encrypted per tenant.

**Accounts needed:**
- Shopify Partner account (create at partners.shopify.com)
- Meta developer app: already have ✓
- Eventbrite developer account: already have ✓

**Security flags:**
- Shopify HMAC verification is mandatory
- CSRF state verified on all OAuth callbacks
- Sync routes must be POST (not GET)

---

## Phase 5 — Frontend Dashboard ⬜
**Goal:** Full Tailwind UI on mock seed data.

MVP metrics: Revenue, Net Revenue, Ad Spend, COGS, Net Profit, ROAS, Contribution Margin %, Cost Per Order.

UI components:
- 8 KPI cards in responsive grid
- Profit waterfall chart (Recharts)
- Revenue/spend/profit area chart over time
- Date range filter (Last 7/30/90 days + custom)
- Cost config settings page

---

## Phase 6 — Real Data (on signal only) ⬜
Wire live API data through connectors. Dashboard UI unchanged. Vercel cron job every 4 hours.
