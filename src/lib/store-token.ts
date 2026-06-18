import { db } from "@/lib/db";

export async function storeToken(
  accountId: string,
  platform: "SHOPIFY" | "META" | "EVENTBRITE",
  encryptedToken: string,
  extra?: { shopDomain?: string; tokenExpiresAt?: Date }
): Promise<void> {
  const existing = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform } },
  });

  if (existing) {
    await db.connectedAccountToken.update({
      where: { accountId_platform: { accountId, platform } },
      data: { encryptedToken, ...extra },
    });
  } else {
    await db.connectedAccountToken.create({
      data: { accountId, platform, encryptedToken, ...extra },
    });
  }
}
