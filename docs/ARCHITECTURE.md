# Architecture

## System Architecture

```mermaid
graph TB
    subgraph Browser
        UI[Next.js Frontend\nReact + Tailwind + shadcn]
    end

    subgraph Vercel["Vercel (Next.js App)"]
        MW[Clerk Middleware\nAuth Guard]
        API[API Route Handlers\napp/api/**]
        TIL[Tenant Isolation Layer\nlib/tenant.ts]
        PE[Profit Engine\nlib/profit-engine.ts]
        ENC[Token Encryption\nlib/encrypt.ts]
        SYNC[Sync Jobs\napi/sync/**]
    end

    subgraph DB["Neon (PostgreSQL)"]
        PG[(PostgreSQL\nPrisma ORM)]
    end

    subgraph External["External APIs"]
        SH[Shopify Admin API]
        MT[Meta Marketing API]
        EB[Eventbrite API]
    end

    subgraph Auth["Clerk"]
        CL[Clerk Auth\nSession Tokens]
        WH[Webhooks\nuser.created]
    end

    UI -->|HTTPS| MW
    MW -->|Verified session| API
    API --> TIL
    TIL -->|account_id scoped| PG
    API --> PE
    SYNC -->|Encrypted token| ENC
    ENC -->|Decrypted token| SH
    ENC -->|Decrypted token| MT
    ENC -->|Decrypted token| EB
    SH -->|Orders| SYNC
    MT -->|Ad Insights| SYNC
    EB -->|Ticket Sales| SYNC
    SYNC -->|Upsert records| PG
    CL -->|userId in session| MW
    WH -->|user.created| API
```

## Auth & OAuth Sequence

```mermaid
sequenceDiagram
    participant M as Merchant Browser
    participant N as Next.js App
    participant CL as Clerk
    participant DB as PostgreSQL
    participant SH as Shopify

    Note over M,SH: Part 1 — Merchant signs up to YOUR app

    M->>N: GET /sign-up
    N->>CL: Render SignUp component
    M->>CL: Enter email + password
    CL->>N: Webhook user.created (userId)
    N->>N: Verify Svix signature
    N->>DB: INSERT accounts (id=userId)
    N->>DB: INSERT cost_configs
    CL->>M: Redirect /onboarding

    Note over M,SH: Part 2 — Merchant connects THEIR Shopify store

    M->>N: GET /api/integrations/shopify/connect?shop=xyz.myshopify.com
    N->>N: Generate CSRF state, store in cookie
    N->>M: 302 Redirect to Shopify OAuth URL
    M->>SH: Merchant grants permissions
    SH->>N: GET /api/integrations/shopify/callback?code=X&hmac=Y&state=Z
    N->>N: Verify HMAC signature (mandatory)
    N->>N: Verify state matches cookie
    N->>SH: POST /oauth/access_token (exchange code)
    SH->>N: accessToken
    N->>N: encrypt(accessToken) → ciphertext
    N->>DB: UPSERT connected_account_tokens (encrypted)
    N->>M: Redirect /integrations?connected=shopify

    Note over M,SH: Part 3 — Data sync (background)

    N->>DB: SELECT encrypted token WHERE accountId=X, platform=SHOPIFY
    N->>N: decrypt(ciphertext) → accessToken
    N->>SH: GET /admin/api/orders.json (paginated)
    SH->>N: Orders JSON
    N->>N: Map to RevenueRecord[]
    N->>DB: UPSERT revenue_records (accountId=X)
```

## Entity Relationship Diagram

```mermaid
erDiagram
    accounts ||--o{ stores : owns
    accounts ||--o{ connected_account_tokens : has
    accounts ||--o{ revenue_records : owns
    accounts ||--o{ order_line_items : owns
    accounts ||--o{ products : owns
    accounts ||--o{ ad_spend_records : owns
    accounts ||--|| cost_configs : has
    revenue_records ||--o{ order_line_items : contains
    products ||--o{ order_line_items : maps_to

    accounts {
        string id PK "= Clerk userId"
        string email
        string name
        enum plan "FREE | PRO | BUSINESS"
        datetime createdAt
    }

    connected_account_tokens {
        string id PK
        string accountId FK
        enum platform "SHOPIFY | EVENTBRITE | MANUAL"
        string encryptedToken "AES-256-GCM"
        datetime tokenExpiresAt
        string scopes
        json metadata
    }

    revenue_records {
        string id PK
        string accountId FK
        enum platform
        string externalId "order/ticket ID from source"
        datetime occurredAt
        decimal grossRevenue "Decimal(12,4)"
        decimal refundAmount "Decimal(12,4)"
        decimal platformFees "Decimal(12,4)"
        decimal shippingRevenue "Decimal(12,4)"
        string currency
    }

    order_line_items {
        string id PK
        string accountId FK
        string revenueRecordId FK
        string productId FK
        string sku
        string name
        int quantity
        decimal unitPrice "Decimal(12,4)"
        decimal unitCogs "Decimal(12,4)"
    }

    products {
        string id PK
        string accountId FK
        string sku
        string name
        decimal cogsAmount "Decimal(12,4)"
    }

    ad_spend_records {
        string id PK
        string accountId FK
        enum adPlatform "META | GOOGLE | MANUAL"
        string campaignId
        string campaignName
        date date
        decimal spend "Decimal(12,4)"
        int impressions
        int clicks
    }

    cost_configs {
        string id PK
        string accountId FK
        decimal shippingPerOrder "Decimal(12,4)"
        decimal paymentProcessorPct "Decimal(6,4)"
        decimal paymentProcessorFixed "Decimal(12,4)"
        decimal otherFeePct "Decimal(6,4)"
    }
```
