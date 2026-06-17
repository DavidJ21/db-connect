# Architecture Decision Records

## ADR-001: Clerk over Supabase Auth
Date: 2026-06-17
Status: Accepted

**Context:** Need merchant sign-up/login. Two options: Clerk (third-party auth service) or Supabase Auth (bundled with Supabase Postgres).

**Decision:** Use Clerk.

**Rationale:** Clerk provides pre-built React components (SignIn, SignUp, UserButton), webhook-based user lifecycle events, and multi-tenancy support — all without writing any session management code. Supabase Auth requires more custom wiring. Since we're using Neon (not Supabase) for Postgres, choosing Supabase Auth would create a split vendor dependency with fewer benefits.

**Consequence:** We pay per MAU above 10,000 on Clerk. Acceptable at MVP stage.

---

## ADR-002: Neon over Supabase Postgres
Date: 2026-06-17
Status: Accepted

**Context:** Need hosted Postgres for production.

**Decision:** Use Neon.

**Rationale:** Neon is serverless Postgres with a Vercel integration for automatic connection pooling via pgBouncer. Since we chose Clerk for auth, we don't need the Supabase bundle.

**Consequence:** Supabase's realtime subscriptions are not available. Acceptable — not needed at MVP.

---

## ADR-003: OAuth tokens encrypted at rest
Date: 2026-06-17
Status: Accepted (non-negotiable)

**Context:** Shopify, Meta, and Eventbrite OAuth access tokens must be stored in Postgres.

**Decision:** Encrypt all tokens with AES-256-GCM before writing to DB. Store IV and auth tag alongside ciphertext. Key sourced from `TOKEN_ENCRYPTION_KEY` environment variable.

**Rationale:** If the database is compromised, raw tokens allow an attacker to exfiltrate all connected merchants' store data. Encryption at rest mitigates this. The encryption key is never in the database.

**Security consequence:** Losing `TOKEN_ENCRYPTION_KEY` means all stored tokens are unrecoverable. Store the key in Vercel environment variables AND a secure password manager.

---

## ADR-004: Generic RevenueRecord for all platforms
Date: 2026-06-17
Status: Accepted

**Context:** Need to support Shopify orders and Eventbrite ticket sales as revenue sources.

**Decision:** Single `revenue_records` table with a `platform` enum column. All revenue sources write to the same model.

**Rationale:** The profit calculation doesn't care whether revenue came from Shopify or Eventbrite — it's all gross revenue minus costs. A unified model means the profit engine is simpler and adding a new platform only requires a new connector, not a schema change.

---

## ADR-005: Account ID = Clerk User ID
Date: 2026-06-17
Status: Accepted

**Context:** Need a stable tenant identifier linking Clerk sessions to DB records.

**Decision:** The `accounts.id` primary key equals the Clerk `userId` string (e.g., `user_2abc123`). Created by the Clerk `user.created` webhook.

**Rationale:** Eliminates the need for a separate lookup table. Every API route calls `auth()` from Clerk, gets `userId`, and uses it directly as `account_id` in all queries.

---

## ADR-006: src/ directory layout
Date: 2026-06-17
Status: Accepted

**Context:** Choosing between root-level `app/` vs `src/app/`.

**Decision:** Use `src/` directory, matching cult-barber-studio (the more complete reference project in this workspace).

**Rationale:** Cleaner separation between source code and config files at root level.

---

## ADR-008: @prisma/adapter-neon + PrismaNeonHttp for the runtime client
Date: 2026-06-17
Status: Accepted

**Context:** Prisma 7 (installed as "prisma@7.8.0") requires either a driver adapter OR a Prisma Accelerate URL. It does NOT accept a bare DATABASE_URL in the PrismaClient constructor.

**Decision:** Use `@neondatabase/serverless` + `@prisma/adapter-neon`'s `PrismaNeonHttp` class.

**Rationale:** `PrismaNeonHttp` uses Neon's HTTP API — no persistent WebSocket connection. This is the correct choice for Vercel serverless functions where connections are ephemeral.

**Consequence:** `prisma.config.ts` (for CLI/migrations) and `src/lib/db.ts` (for runtime) use different connection approaches. The CLI reads `DATABASE_URL` via dotenv; the runtime client uses the Neon adapter.

---

## ADR-009: proxy.ts instead of middleware.ts
Date: 2026-06-17
Status: Accepted

**Context:** Next.js 16 deprecated `middleware.ts` in favour of `proxy.ts`. The build emits a deprecation warning if the old name is used.

**Decision:** Use `src/proxy.ts` with a default export wrapping `clerkMiddleware`.

**Rationale:** Follow the current Next.js 16 convention to avoid warnings and ensure forward compatibility.

---

## ADR-007: Prisma 7 with prisma.config.ts
Date: 2026-06-17
Status: Accepted

**Context:** Prisma 6 introduced a new `prisma.config.ts` file for database URL configuration (replacing the `env("DATABASE_URL")` in schema.prisma).

**Decision:** Use Prisma 6's new config file approach.

**Rationale:** This is the current Prisma 6 convention. The generated client lives in `src/generated/prisma/`.
