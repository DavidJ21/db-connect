# Tech Stack

As of June 2026.

## Runtime

| Tool | Version | Rationale |
|------|---------|-----------|
| Next.js | 16.x (App Router) | Full-stack: SSR + API routes in one project |
| React | 19.x | Required by Next.js 16 |
| TypeScript | 5.x (strict) | Type safety, required across all files |
| Node.js | 22.x LTS | Runs Next.js; required on Vercel |

## Styling

| Tool | Version | Rationale |
|------|---------|-----------|
| Tailwind CSS | 4.x | Utility-first, @theme tokens for design system |
| shadcn/ui | latest | Accessible components, copies source into project |
| class-variance-authority | 0.7.x | Typed component variants |
| clsx + tailwind-merge | 2.x / 3.x | Clean conditional class merging |
| lucide-react | 1.x | Icon set used by shadcn |

## Data

| Tool | Version | Rationale |
|------|---------|-----------|
| PostgreSQL | 16.x | Relational, ACID, excellent for financial data |
| Prisma | 6.x | Type-safe ORM + migrations |
| Neon | Serverless | Postgres host, free tier, Vercel integration |

## Auth & Identity

| Tool | Version | Rationale |
|------|---------|-----------|
| Clerk | 6.x | Drop-in multi-tenant auth, free for < 10k MAU |
| svix | 1.x | Webhook signature verification (Clerk uses Svix) |

## Validation & Logic

| Tool | Version | Rationale |
|------|---------|-----------|
| Zod | 3.x | Runtime schema validation, pairs with TypeScript |
| recharts | 2.x | React chart library, composable |

## Testing (post-MVP)

| Tool | Version | Rationale |
|------|---------|-----------|
| Vitest | 3.x | Fast unit testing, ESM-native |
| Playwright | 1.x | E2E browser testing |
| @testing-library/react | 16.x | Component testing |

## Hosting

| Service | Purpose |
|---------|---------|
| Vercel | Next.js hosting, cron jobs, edge middleware |
| Neon | Serverless Postgres (free tier: 512MB) |
| Clerk | Auth (free tier: 10,000 MAU) |
