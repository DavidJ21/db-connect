import { db } from "@/lib/db";
import { decrypt } from "@/lib/encrypt";

export async function syncMeta(accountId: string): Promise<void> {
  const token = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "META" } },
    select: { encryptedToken: true, tokenExpiresAt: true },
  });
  if (!token) throw new Error("NOT_CONNECTED:META");

  if (token.tokenExpiresAt && token.tokenExpiresAt < new Date()) {
    throw new Error("META_TOKEN_EXPIRED: merchant must reconnect Meta Ads");
  }

  // Phase 6: implement real Meta Ads Insights API sync
  // GET /act_{adAccountId}/insights?fields=spend,date_start&time_increment=1
  void decrypt(token.encryptedToken); // validates token is decryptable
}
