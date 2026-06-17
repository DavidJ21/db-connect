import { db } from "@/lib/db";
import { decrypt } from "@/lib/encrypt";

interface ShopifyOrder {
  id: number;
  created_at: string;
  total_price: string;
  currency: string;
  financial_status: string;
}

export async function syncShopify(accountId: string): Promise<void> {
  const token = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "SHOPIFY" } },
    select: { encryptedToken: true, shopDomain: true },
  });
  if (!token?.shopDomain) throw new Error("NOT_CONNECTED:SHOPIFY");

  const accessToken = decrypt(token.encryptedToken);
  const shopDomain = token.shopDomain;

  const since = new Date();
  since.setDate(since.getDate() - 90);

  const res = await fetch(
    `https://${shopDomain}/admin/api/2024-01/orders.json?` +
      new URLSearchParams({
        status: "any",
        created_at_min: since.toISOString(),
        limit: "250",
        fields: "id,created_at,total_price,currency,financial_status",
      }),
    { headers: { "X-Shopify-Access-Token": accessToken } }
  );

  if (!res.ok) {
    throw new Error(`Shopify API error ${res.status}`);
  }

  const { orders } = (await res.json()) as { orders: ShopifyOrder[] };
  if (orders.length === 0) return;

  // createMany with skipDuplicates → single INSERT ... ON CONFLICT DO NOTHING
  // Safe with PrismaNeonHttp (no transaction needed)
  await db.revenueRecord.createMany({
    data: orders.map((order) => ({
      accountId,
      platform: "SHOPIFY" as const,
      externalId: String(order.id),
      occurredAt: new Date(order.created_at),
      grossRevenue: parseFloat(order.total_price),
      currency: order.currency || "AUD",
    })),
    skipDuplicates: true,
  });
}
