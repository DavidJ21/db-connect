import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("DATABASE_URL is not set");

// PrismaNeon is a factory — it takes a config and creates its own Pool (WebSocket)
// internally. Supports transactions, unlike PrismaNeonHttp.
// Node.js 22+ has native WebSocket so no ws package needed.
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

const ACCOUNT_ID = process.env["SEED_ACCOUNT_ID"] || "user_demo_seed001";
const ACCOUNT_EMAIL = process.env["SEED_ACCOUNT_EMAIL"] || "demo@dbconnect.app";

const PRODUCTS = [
  { sku: "WIDGET-A", name: "Premium Widget A", price: 149.99, cogs: 42.0 },
  { sku: "WIDGET-B", name: "Standard Widget B", price: 89.99, cogs: 24.0 },
  { sku: "BUNDLE-C", name: "Deluxe Bundle C", price: 199.99, cogs: 65.0 },
  { sku: "ITEM-D", name: "Basic Item D", price: 49.99, cogs: 12.0 },
  { sku: "ACC-E", name: "Pro Accessory E", price: 79.99, cogs: 22.0 },
] as const;

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

function toDecimal(n: number): string {
  return n.toFixed(4);
}

async function main() {
  console.log("Cleaning existing seed data...");
  // Delete child records before account (cascade may not fire with deleteMany)
  await prisma.orderLineItem.deleteMany({ where: { revenueRecord: { accountId: ACCOUNT_ID } } });
  await prisma.revenueRecord.deleteMany({ where: { accountId: ACCOUNT_ID } });
  await prisma.adSpendRecord.deleteMany({ where: { accountId: ACCOUNT_ID } });
  await prisma.product.deleteMany({ where: { accountId: ACCOUNT_ID } });
  await prisma.store.deleteMany({ where: { accountId: ACCOUNT_ID } });
  await prisma.costConfig.deleteMany({ where: { accountId: ACCOUNT_ID } });

  // Create account only if it doesn't exist (supports seeding into a real Clerk account)
  const existing = await prisma.account.findUnique({ where: { id: ACCOUNT_ID } });
  if (!existing) {
    console.log("Creating account...");
    await prisma.account.create({
      data: {
        id: ACCOUNT_ID,
        email: ACCOUNT_EMAIL,
        name: "Demo Merchant",
        plan: "PRO",
      },
    });
  } else {
    console.log("Account already exists, seeding into existing account...");
  }

  await prisma.store.create({
    data: {
      accountId: ACCOUNT_ID,
      name: "Demo Store",
      domain: "demo-store.myshopify.com",
      platform: "SHOPIFY",
    },
  });

  await prisma.costConfig.create({
    data: {
      accountId: ACCOUNT_ID,
      shippingPerOrder: toDecimal(8.5),
      paymentProcessorPct: toDecimal(0.029),
      paymentProcessorFixed: toDecimal(0.3),
      otherCostsPct: toDecimal(0),
    },
  });

  console.log("Creating products...");
  const createdProducts: { id: string; price: number; cogs: number; sku: string; name: string }[] =
    [];
  for (const p of PRODUCTS) {
    const product = await prisma.product.create({
      data: {
        accountId: ACCOUNT_ID,
        sku: p.sku,
        name: p.name,
        cogsAmount: toDecimal(p.cogs),
      },
    });
    createdProducts.push({ id: product.id, price: p.price, cogs: p.cogs, sku: p.sku, name: p.name });
  }

  console.log("Generating 90 days of orders and ad spend...");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 90);

  let orderCounter = 1;

  for (let day = 0; day < 90; day++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + day);

    const ordersToday = rand(3, 6);

    for (let o = 0; o < ordersToday; o++) {
      const orderTime = new Date(date);
      orderTime.setHours(rand(8, 22), rand(0, 59), rand(0, 59));

      // Pick 1-3 products randomly
      const shuffled = [...createdProducts].sort(() => Math.random() - 0.5);
      const itemCount = rand(1, 3);
      const selected = shuffled.slice(0, itemCount);

      let grossRevenue = 0;

      const lineItems = selected.map((p) => {
        const qty = rand(1, 3);
        grossRevenue += p.price * qty;
        return {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          quantity: qty,
          unitPrice: toDecimal(p.price),
          unitCogs: toDecimal(p.cogs),
        };
      });

      // ~5% refund rate on random orders
      const refundAmount = Math.random() < 0.05 ? grossRevenue * 0.5 : 0;
      // Shopify platform fee: 2.9%
      const platformFees = grossRevenue * 0.029;

      const orderId = `SHOP-${String(orderCounter++).padStart(5, "0")}`;

      await prisma.revenueRecord.create({
        data: {
          accountId: ACCOUNT_ID,
          platform: "SHOPIFY",
          externalId: orderId,
          occurredAt: orderTime,
          grossRevenue: toDecimal(grossRevenue),
          refundAmount: toDecimal(refundAmount),
          platformFees: toDecimal(platformFees),
          currency: "AUD",
          lineItems: {
            create: lineItems,
          },
        },
      });
    }

    // Meta ad spend: one record per day
    const spend = randFloat(60, 120);
    const impressions = rand(8000, 20000);
    const clicks = rand(80, 300);

    await prisma.adSpendRecord.create({
      data: {
        accountId: ACCOUNT_ID,
        adPlatform: "META",
        campaignId: "META-CAMPAIGN-001",
        campaignName: "Awareness — All Products",
        date: date,
        spend: toDecimal(spend),
        impressions,
        clicks,
      },
    });
  }

  const totalOrders = orderCounter - 1;
  console.log(`Done. Created ${totalOrders} orders across 90 days + 90 Meta ad spend records.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
