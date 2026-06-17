-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('SHOPIFY', 'META', 'EVENTBRITE');

-- CreateEnum
CREATE TYPE "AdPlatform" AS ENUM ('META', 'GOOGLE');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('FREE', 'PRO', 'ENTERPRISE');

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "plan" "Plan" NOT NULL DEFAULT 'FREE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stores" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT,
    "platform" "Platform" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connected_account_tokens" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "encryptedToken" TEXT NOT NULL,
    "tokenExpiresAt" TIMESTAMP(3),
    "shopDomain" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connected_account_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revenue_records" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "externalId" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "grossRevenue" DECIMAL(12,4) NOT NULL,
    "refundAmount" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "platformFees" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'AUD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "revenue_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_line_items" (
    "id" TEXT NOT NULL,
    "revenueRecordId" TEXT NOT NULL,
    "productId" TEXT,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,4) NOT NULL,
    "unitCogs" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "cogsAmount" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_spend_records" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "adPlatform" "AdPlatform" NOT NULL,
    "campaignId" TEXT NOT NULL,
    "campaignName" TEXT,
    "date" DATE NOT NULL,
    "spend" DECIMAL(12,4) NOT NULL,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_spend_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cost_configs" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "shippingPerOrder" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "paymentProcessorPct" DECIMAL(6,4) NOT NULL DEFAULT 0.029,
    "paymentProcessorFixed" DECIMAL(12,4) NOT NULL DEFAULT 0.3,
    "otherCostsPct" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cost_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_email_key" ON "accounts"("email");

-- CreateIndex
CREATE INDEX "stores_accountId_idx" ON "stores"("accountId");

-- CreateIndex
CREATE INDEX "connected_account_tokens_accountId_idx" ON "connected_account_tokens"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "connected_account_tokens_accountId_platform_key" ON "connected_account_tokens"("accountId", "platform");

-- CreateIndex
CREATE INDEX "revenue_records_accountId_idx" ON "revenue_records"("accountId");

-- CreateIndex
CREATE INDEX "revenue_records_accountId_occurredAt_idx" ON "revenue_records"("accountId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "revenue_records_accountId_platform_externalId_key" ON "revenue_records"("accountId", "platform", "externalId");

-- CreateIndex
CREATE INDEX "order_line_items_revenueRecordId_idx" ON "order_line_items"("revenueRecordId");

-- CreateIndex
CREATE INDEX "products_accountId_idx" ON "products"("accountId");

-- CreateIndex
CREATE INDEX "ad_spend_records_accountId_idx" ON "ad_spend_records"("accountId");

-- CreateIndex
CREATE INDEX "ad_spend_records_accountId_date_idx" ON "ad_spend_records"("accountId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ad_spend_records_accountId_adPlatform_campaignId_date_key" ON "ad_spend_records"("accountId", "adPlatform", "campaignId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "cost_configs_accountId_key" ON "cost_configs"("accountId");

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connected_account_tokens" ADD CONSTRAINT "connected_account_tokens_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line_items" ADD CONSTRAINT "order_line_items_revenueRecordId_fkey" FOREIGN KEY ("revenueRecordId") REFERENCES "revenue_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line_items" ADD CONSTRAINT "order_line_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_spend_records" ADD CONSTRAINT "ad_spend_records_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cost_configs" ADD CONSTRAINT "cost_configs_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
