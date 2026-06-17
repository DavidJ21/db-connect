import { db } from "@/lib/db";
import { decrypt } from "@/lib/encrypt";

export async function syncEventbrite(accountId: string): Promise<void> {
  const token = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "EVENTBRITE" } },
    select: { encryptedToken: true },
  });
  if (!token) throw new Error("NOT_CONNECTED:EVENTBRITE");

  // Phase 6: implement real Eventbrite API sync
  // GET /v3/organizers/{id}/orders/ → map to revenue_records (platform="EVENTBRITE")
  void decrypt(token.encryptedToken); // validates token is decryptable
}
