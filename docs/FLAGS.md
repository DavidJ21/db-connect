# FLAGS — Issues, Discoveries & Resolutions

Running log of every flag raised during the build: security concerns, technical discoveries, library surprises, and outstanding action items. Updated at the end of each phase.

---

## Legend

| Symbol | Meaning                                                      |
| ------ | ------------------------------------------------------------ |
| ✅      | Resolved — decision made, code in place                      |
| ⏳      | Outstanding — needs action before a specific phase           |
| 🔒     | Security flag — touches auth, tokens, or financial data      |
| 🔧     | Technical discovery — library/framework behaved unexpectedly |
| ⚠️     | Beginner watch-out — common mistake with real consequences   |

---

## Phase 0 — Setup

### 🔧 F-01: tsconfig `exactOptionalPropertyTypes` breaks Prisma's generated config

**Raised:** Phase 0**Symptom:** `npm run build` failed with: `Type 'string | undefined' is not assignable to type 'string'` in `prisma.config.ts`.**Root cause:** Prisma 7's generated `prisma.config.ts` uses `process.env["DATABASE_URL"]` which returns `string | undefined`, but our strict TypeScript flag `exactOptionalPropertyTypes` requires that optional property assignments also be typed exactly.**Resolution ✅:** Excluded `prisma.config.ts` from the TypeScript compilation scope in `tsconfig.json`:

```json
"exclude": ["node_modules", "prisma.config.ts"]
```

`prisma.config.ts` is a Prisma CLI config file, not app code — it doesn't need to pass app-level TypeScript checks.

---

## Phase 1 — Backend Architecture

### 🔧 F-02: Prisma 7 requires a driver adapter — no bare DATABASE\_URL in constructor

**Raised:** Phase 1**Symptom:** `npm run build` failed with: `Property 'accelerateUrl' is missing ... but required`.**Root cause:** Prisma 7 (installed as `7.8.0`) removed the ability to pass a raw connection string directly to `new PrismaClient()`. It now requires **either** a driver adapter (for direct DB connections) **or** a Prisma Accelerate URL (for their cloud service).**Resolution ✅:** Installed `@neondatabase/serverless` and `@prisma/adapter-neon`, then used `PrismaNeonHttp` in `src/lib/db.ts`:

```typescript
import { PrismaNeonHttp } from "@prisma/adapter-neon";
const adapter = new PrismaNeonHttp(process.env.DATABASE_URL!, {});
export const db = new PrismaClient({ adapter });
```

`PrismaNeonHttp` uses Neon's HTTP API — no persistent WebSocket, which is correct for Vercel serverless functions.**Note:** The Prisma CLI (`prisma migrate`, `prisma studio`) still uses `prisma.config.ts` with the direct URL — only the runtime client uses the adapter.

---

### 🔧 F-03: Next.js 16 deprecated `middleware.ts` — renamed to `proxy.ts`

**Raised:** Phase 1**Symptom:** Build emitted: `⚠ The "middleware" file convention is deprecated. Please use "proxy" instead.`**Root cause:** Next.js 16 renamed the middleware file convention from `middleware.ts` to `proxy.ts`. The exported function can remain a default export — only the filename changes.**Resolution ✅:** Renamed `src/middleware.ts` → `src/proxy.ts`. No code changes needed — the Clerk `clerkMiddleware` default export works identically.

---

### 🔒 F-04: `TOKEN_ENCRYPTION_KEY` — not yet generated

**Raised:** Phase 0, still outstanding**Risk:** All OAuth tokens (Shopify, Meta, Eventbrite) are encrypted with this key before DB storage. If it's missing at runtime, `src/lib/encrypt.ts` throws immediately. If it's lost after tokens are stored, every connected merchant must reconnect.**Status ⏳ — needed before Phase 4Action:** Generate and add to `.env.local` AND Vercel environment variables:

```bash
openssl rand -hex 32
```

Then paste the result as `TOKEN_ENCRYPTION_KEY=` in `.env.local`.**Also store a copy in a password manager** — losing this key = all tokens unrecoverable.

---

### 🔒 F-05: `CLERK_WEBHOOK_SECRET` — not yet configured

**Raised:** Phase 1**Risk:** The webhook handler at `/api/webhooks/clerk` verifies the Svix signature on every request. Without the secret, the signature check cannot run and the handler returns 500. With a wrong or missing secret, no user accounts will be created in the DB when merchants sign up.**Status ⏳ — needed in Phase 3Action:** After creating the Clerk app at dashboard.clerk.com:

1. Go to Webhooks → Add endpoint → `https://your-domain/api/webhooks/clerk`
2. Select events: `user.created`, `user.deleted`
3. Copy the Signing Secret → paste as `CLERK_WEBHOOK_SECRET=` in `.env.local`

---

### 🔒 F-06: Webhook DB writes stubbed until Phase 3

**Raised:** Phase 1**Context:** The Clerk webhook handler (`src/app/api/webhooks/clerk/route.ts`) verifies signatures correctly, but the `db.account.create()` and `db.costConfig.create()` calls are commented out with `// Phase 3` markers. Until Phase 2's migration runs, those Prisma models don't exist.**Status ⏳ — complete in Phase 3Action:** After running `prisma migrate dev` in Phase 2 and setting up Clerk in Phase 3, uncomment the DB writes in the webhook handler.

---

## Phase 2 — Data Model

### 🔧 F-17: Prisma 7 `prisma generate` must be run AFTER `prisma migrate dev`

**Raised:** Phase 2**Symptom:** `migrate dev` ran and created all tables correctly in Postgres, but the generated `src/generated/prisma/internal/class.ts` still contained the old empty schema. Running `prisma.account.deleteMany()` threw `TypeError: Cannot read properties of undefined` because `prisma.account` was `undefined`.**Root cause:** `prisma migrate dev` and `prisma generate` are separate steps. When the schema had no models before, `generate` ran with the old schema. After writing the new schema, `migrate dev` applied the SQL but the runtime data model in `class.ts` remained from the previous generate run.**Resolution ✅:** Run `npx prisma generate` explicitly after updating the schema. In future, always verify `class.ts` contains the expected models before seeding:

```bash
npx prisma generate  # always run this after schema changes
```

---

### 🔧 F-18: Prisma 7 enums are TypeScript union types, not JS objects

**Raised:** Phase 2**Context:** In Prisma 5/6, enums were exported as JS objects: `Platform.SHOPIFY`, `Plan.FREE`. In Prisma 7, they are generated as TypeScript union types only — no runtime values. The generated `enums.ts` is empty for runtime JS.**Resolution ✅:** Use string literals directly:

```typescript
// ❌ Old way (Prisma 5/6)
platform: Platform.SHOPIFY

// ✅ Prisma 7 way
platform: "SHOPIFY"
```

TypeScript still validates these against the union type, so typos are caught at compile time.

---

### 🔧 F-19: `PrismaNeonHttp` does NOT support transactions — Prisma 7 wraps some writes

**Raised:** Phase 2**Symptom:** Even a simple `prisma.revenueRecord.create({ ... })` (no nested writes) threw `Error: Transactions are not supported in HTTP mode` when using `PrismaNeonHttp`.**Root cause:** Prisma 7's new query compiler (`query-interpreter.ts`) wraps certain write operations in transactions. Models with compound unique constraints or specific Decimal fields may trigger this. `PrismaNeonHttp` (Neon's HTTP API) cannot run transactions.**Resolution ✅:** For any write that may trigger a transaction, use `PrismaNeon` (WebSocket adapter). `PrismaNeon` is a factory — pass a config object, not a Pool:

```typescript
// ❌ Wrong (PrismaNeon is a factory, not a Pool wrapper)
const pool = new Pool({ connectionString });
const adapter = new PrismaNeon(pool);

// ✅ Correct
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });
```

**Implication for app routes:** API routes using `src/lib/db.ts` (which uses `PrismaNeonHttp`) should avoid Prisma operations that trigger implicit transactions. Test each model's create/upsert in the serverless context. The health endpoint (`SELECT 1`) and read operations are safe. For any route that fails with the transaction error, the model may need to be split into separate HTTP requests.

---

### 🔧 F-20: Prisma 7 seed config belongs in `prisma.config.ts`, not `package.json`

**Raised:** Phase 2**Symptom:** `npx prisma db seed` returned `⚠️ No seed command configured` even though `package.json` had `"prisma": { "seed": "tsx prisma/seed.ts" }`.**Root cause:** Prisma 7 moved the seed command out of `package.json` and into `prisma.config.ts` under `migrations.seed`.**Resolution ✅:** In `prisma.config.ts`:

```typescript
export default defineConfig({
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",  // ← Prisma 7 location
  },
  ...
});
```

The `package.json` entry `"prisma": { "seed": "..." }` is a Prisma 5/6 convention — not used in Prisma 7.

---

## Upcoming Flags (phases not yet started)

These are flagged in advance so they're not missed.

---

### 🔒 F-07: All money must be `Decimal(12,4)` — never JS `number` or `float`

**Relevant phase:** Phase 2 (schema), Phase 2 (profit engine)**Risk:** JavaScript's `number` type cannot represent `0.1 + 0.2` accurately. Using `float` for financial amounts will cause rounding errors that compound over time and produce wrong P\&L figures.**Resolution plan ✅ (pre-planned):**

- Prisma schema: all revenue, cost, and fee fields use `@db.Decimal(12,4)`
- Profit engine (`src/lib/profit-engine.ts`): convert Decimal values to integer cents before arithmetic, convert back to display format
- Never use `parseFloat()` on a financial value from the DB

---

### 🔒 F-08: Every DB query MUST include `WHERE accountId = tenantId`

**Relevant phase:** Phase 2+ (all API routes)**Risk:** One forgotten `where: { accountId: tenantId }` filter lets Merchant A read Merchant B's data. This is the most common multi-tenant security bug.**Resolution plan ✅ (pattern established):**

```typescript
// ALWAYS do this in every route
const tenantId = await getTenantId(); // throws 401 if no session
const data = await db.someModel.findMany({
  where: { accountId: tenantId }, // ← never skip this
});
```

The `implementor` subagent has this rule enforced in `.claude/agents/implementor.md`.

---

### 🔒 F-09: Shopify HMAC signature verification is mandatory on OAuth callback

**Relevant phase:** Phase 4**Risk:** Shopify signs the OAuth callback URL parameters with HMAC-SHA256. If the callback handler doesn't verify this before exchanging the code for a token, any attacker can craft a fake callback URL pointing to a malicious shop domain and inject a fraudulent token.**Resolution plan:** Verify the `hmac` query parameter against all other query params using `SHOPIFY_CLIENT_SECRET` before calling the token exchange endpoint. Reject with 401 if verification fails.

---

### 🔒 F-10: OAuth callbacks need CSRF state parameter

**Relevant phase:** Phase 4**Risk:** Without a CSRF state token, an attacker can trick a logged-in merchant into completing an OAuth flow that connects the attacker's shop to the merchant's account.**Resolution plan:** On the `/connect` route, generate `crypto.randomBytes(16).toString("hex")`, store it in a short-lived (10 min) signed cookie, and verify it matches the `state` query param on the `/callback` route.

---

### 🔒 F-11: Sync routes must be POST (not GET)

**Relevant phase:** Phase 4**Risk:** A `GET` sync route can be triggered by embedding a URL in an `<img>` tag or link on a malicious page (CSRF via browser navigation). A `POST` route requires a deliberate form submission or fetch call with correct headers.**Resolution plan:** All `/api/sync/*` routes use `POST` only. The frontend "Sync Now" button uses `fetch(url, { method: "POST" })`.

---

### 🔒 F-12: Meta OAuth token must be exchanged for a long-lived token

**Relevant phase:** Phase 4**Risk:** Meta's initial OAuth code exchange returns a short-lived user access token (valid \~1–2 hours). Storing this token and using it for sync jobs means syncs will fail after a few hours.**Resolution plan:** After the initial exchange, immediately call Meta's token exchange endpoint to get a long-lived token (valid 60 days), store that, and set `tokenExpiresAt` accordingly. Refresh within 24 hours of expiry.

---

### 🔒 F-13: Vercel cron route must verify `CRON_SECRET` header

**Relevant phase:** Phase 6**Risk:** The `/api/sync/all` cron endpoint, if unprotected, can be triggered by anyone who knows the URL — running sync jobs for all tenants and consuming API rate limits.**Resolution plan:** Add the following check at the top of the cron route:

```typescript
nif (req.headers.get("Authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

Vercel automatically passes the `CRON_SECRET` when triggering via `vercel.json` cron config.

---

### ⚠️ F-14: OAuth tokens must NEVER appear in logs

**Relevant phase:** Phase 4+**Risk:** If a decrypted OAuth token appears in a log line (even a debug log), it can be captured by log aggregation services and become a persistent security liability.**Resolution plan:** `src/lib/encrypt.ts` has a JSDoc comment on `decrypt()`: "NEVER log or return the result in API responses." The `implementor` agent has a rule: "Never log decrypted tokens." When logging sync activity, log the platform name and account ID only.

---

### ⚠️ F-15: Store timestamps in UTC, display in merchant's timezone

**Relevant phase:** Phase 2 (schema), Phase 5 (dashboard)**Risk:** If timestamps are stored in a local timezone, date-grouping queries ("orders today") will produce wrong results for merchants not in the server's timezone.**Resolution plan:** All `DateTime` fields in Prisma schema store UTC (Postgres default). The dashboard's date-range filter sends UTC ISO strings to the API. The frontend converts UTC timestamps to the merchant's local timezone client-side for display.

---

### ⚠️ F-16: Neon connection pooling — use pgBouncer URL in production

**Relevant phase:** Phase 6 (deploy)**Risk:** In serverless environments (Vercel), each function invocation opens a new database connection. Without connection pooling, you can exhaust Neon's connection limit.**Resolution plan:** Neon provides two connection strings: a direct connection and a pooled connection (via pgBouncer). In Vercel, the Neon integration automatically sets `DATABASE_URL` to the pooled URL. Verify this is the case before Phase 6 deployment.

---

## Summary Table

| #    | Flag                                                                        | Phase | Status           |
| ---- | --------------------------------------------------------------------------- | ----- | ---------------- |
| F-01 | `exactOptionalPropertyTypes` breaks `prisma.config.ts`                      | 0     | ✅ Resolved       |
| F-02 | Prisma 7 requires driver adapter, not bare URL                              | 1     | ✅ Resolved       |
| F-03 | Next.js 16: `middleware.ts` → `proxy.ts`                                    | 1     | ✅ Resolved       |
| F-04 | `TOKEN_ENCRYPTION_KEY` not yet generated                                    | 0–4   | ⏳ Before Phase 4 |
| F-05 | `CLERK_WEBHOOK_SECRET` not yet configured                                   | 1–3   | ⏳ Phase 3        |
| F-06 | Webhook DB writes stubbed                                                   | 1–3   | ⏳ Phase 3        |
| F-17 | `prisma generate` must be run explicitly after schema changes               | 2     | ✅ Resolved       |
| F-18 | Prisma 7 enums are union types, not JS objects — use string literals        | 2     | ✅ Resolved       |
| F-19 | `PrismaNeonHttp` doesn't support transactions; `PrismaNeon` factory pattern | 2     | ✅ Resolved       |
| F-20 | Prisma 7 seed config belongs in `prisma.config.ts`, not `package.json`      | 2     | ✅ Resolved       |
| F-07 | Money must be `Decimal(12,4)` — never float                                 | 2     | ✅ In schema      |
| F-08 | Every DB query must filter by `accountId`                                   | 2+    | ⏳ Ongoing        |
| F-09 | Shopify HMAC verification mandatory                                         | 4     | ⏳ Phase 4        |
| F-10 | CSRF state token on all OAuth callbacks                                     | 4     | ⏳ Phase 4        |
| F-11 | Sync routes must be POST                                                    | 4     | ⏳ Phase 4        |
| F-12 | Meta token must be exchanged for long-lived                                 | 4     | ⏳ Phase 4        |
| F-13 | Vercel cron route must verify `CRON_SECRET`                                 | 6     | ⏳ Phase 6        |
| F-14 | Decrypted tokens must never appear in logs                                  | 4+    | ⏳ Ongoing        |
| F-15 | Store UTC, display in merchant timezone                                     | 2+    | ✅ UTC in schema  |
| F-16 | Neon pgBouncer pooled URL in production                                     | 6     | ⏳ Phase 6        |
