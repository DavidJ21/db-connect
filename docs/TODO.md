# TODO — DB Connect

## Phase 0 — Setup

- Run create-next-app
- Install production deps (@clerk/nextjs @prisma/client zod recharts lucide-react clsx tailwind-merge class-variance-authority svix)
- Install dev deps (prisma vitest @playwright/test prettier eslint-plugin-security dotenv)
- Configure tsconfig.json strict settings (noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitReturns)
- shadcn init + baseline components (card, badge, separator, button, input, label, select, dialog, dropdown-menu, skeleton, tooltip, tabs)
- npx prisma init --datasource-provider postgresql
- Create .env.example with all required vars
- Configure next.config.ts with security headers (Clerk, Shopify, Meta, Eventbrite in CSP)
- Create docs/PLAN.md
- Create docs/DECISIONS.md
- Create docs/STACK.md
- Create docs/ARCHITECTURE.md
- Create docs/TODO.md
- Create .claude/agents/file-explorer.md (Haiku 4.5)
- Create .claude/agents/implementor.md (Sonnet 4.6)
- Create .claude/agents/architect.md (Opus 4.8)
- Verify npm run dev starts successfully
- Verify npm run build completes with 0 TS errors
- Verify npm run lint passes

## Phase 1 — Backend Architecture

- Create src/lib/db.ts (Prisma 7 singleton via PrismaNeonHttp adapter)
- Create src/lib/encrypt.ts (AES-256-GCM encrypt/decrypt)
- Create src/lib/tenant.ts (getTenantId, assertOwnership)
- Create src/lib/api-response.ts (success, error, zodError helpers)
- Create src/app/api/health/route.ts
- Create src/proxy.ts (Clerk auth proxy — renamed from middleware per Next.js 16)
- Create src/app/api/webhooks/clerk/route.ts (signature verified, DB writes stubbed for Phase 3)
- Test: GET /api/health returns { status: "ok", db: "ok" } ✓ live Neon DB

## Phase 2 — Data Model

- Write complete prisma/schema.prisma (all models with Decimal(12,4))
- Run npx prisma migrate dev --name init
- Run npx prisma generate
- Create src/lib/profit-engine.ts (pure calculation functions)
- Create prisma/seed.ts (90 days realistic mock data)
- Add prisma seed config to prisma.config.ts (Prisma 7 — not package.json)
- Run npx prisma db seed — 414 orders, 90 ad spend records ✓
- Verify data in npx prisma studio

## Phase 3 — Auth

- Create Clerk application at dashboard.clerk.com
- Copy publishable key + secret key to .env.local
- ClerkProvider already in src/app/layout.tsx (Phase 1)
- Create src/app/(auth)/sign-in/\[\[...sign-in]]/page.tsx
- Create src/app/(auth)/sign-up/\[\[...sign-up]]/page.tsx
- Implement webhook handler to create Account + CostConfig row (idempotent)
- Create src/app/onboarding/page.tsx
- Create src/app/(dashboard)/layout.tsx with auth guard
- Create src/app/(dashboard)/dashboard/page.tsx (placeholder)
- Replace home page with auth-aware redirect
- Configure Clerk webhook at dashboard.clerk.com (user.created, user.deleted)
- Add CLERK\_WEBHOOK\_SECRET to .env.local
- Test: sign up → account row created in DB
- Test: incognito → /dashboard redirects to /sign-in

## Phase 4 — OAuth Connectors

- Create Shopify Partner account at partners.shopify.com
- Create Shopify dev app, note CLIENT\_ID + SECRET
- Add SHOPIFY\_CLIENT\_ID, SHOPIFY\_CLIENT\_SECRET to .env.local
- Create src/lib/token-manager.ts (getDecryptedToken)
- Create src/app/api/integrations/shopify/connect/route.ts
- Create src/app/api/integrations/shopify/callback/route.ts
- Test Shopify OAuth flow end-to-end
- Verify encrypted token in connected\_account\_tokens
- Create src/app/api/sync/\[platform]/route.ts
- Create src/lib/connectors/shopify.ts
- Add META\_APP\_ID, META\_APP\_SECRET to .env.local (already have Meta dev app)
- Create src/app/api/integrations/meta/connect/route.ts
- Create src/app/api/integrations/meta/callback/route.ts
- Create src/lib/connectors/meta.ts
- Add EVENTBRITE\_CLIENT\_ID, EVENTBRITE\_CLIENT\_SECRET to .env.local (already have account)
- Create eventbrite connect + callback routes
- Create src/lib/connectors/eventbrite.ts
- Create src/app/(dashboard)/integrations/page.tsx
- Test: connect Shopify dev store → data syncs → revenue\_records populated

## Phase 5 — Frontend Dashboard

- Update src/app/globals.css with design tokens
- Create src/components/shared/sidebar.tsx
- Create src/components/shared/page-header.tsx
- Create src/components/shared/date-range-picker.tsx
- Create src/components/dashboard/kpi-card.tsx
- Create src/components/dashboard/profit-waterfall.tsx
- Create src/components/dashboard/revenue-chart.tsx
- Create src/app/api/metrics/route.ts
- Create src/app/(dashboard)/dashboard/page.tsx
- Create src/app/(dashboard)/settings/page.tsx (cost config form)
- Add formatCurrency, formatPercent to src/lib/utils.ts
- Test: 8 KPI cards display correct values from seed data
- Test: date range filter updates KPI values
- Test: profit waterfall renders with correct proportions
- Test: update cost config → P\&L recalculates

## Phase 6 — Real Data (on signal)

- Wire Shopify connector to real data in sync route
- Wire Meta connector to real data
- Wire Eventbrite connector to real data
- Create vercel.json with cron config
- Create src/app/api/sync/all/route.ts
- Test with real Shopify dev store
- Deploy to Vercel
- Configure production env vars in Vercel dashboard
- Run production smoke test
