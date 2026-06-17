import { db } from "@/lib/db";
import { decrypt } from "@/lib/encrypt";

export async function getDecryptedToken(
  accountId: string,
  platform: "SHOPIFY" | "META" | "EVENTBRITE"
): Promise<string> {
  const token = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform } },
    select: { encryptedToken: true },
  });
  if (!token) throw new Error(`NOT_CONNECTED:${platform}`);
  return decrypt(token.encryptedToken);
}
