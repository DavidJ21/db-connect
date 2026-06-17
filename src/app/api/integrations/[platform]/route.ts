import { NextRequest } from "next/server";
import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";
import { success, error } from "@/lib/api-response";

const VALID_PLATFORMS = ["SHOPIFY", "META", "EVENTBRITE"] as const;
type ValidPlatform = (typeof VALID_PLATFORMS)[number];

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  let accountId: string;
  try {
    accountId = await getTenantId();
  } catch {
    return error("Unauthorized", 401);
  }

  const { platform } = await params;
  const platformUpper = platform.toUpperCase() as ValidPlatform;

  if (!VALID_PLATFORMS.includes(platformUpper)) {
    return error("Unknown platform");
  }

  await db.connectedAccountToken
    .delete({ where: { accountId_platform: { accountId, platform: platformUpper } } })
    .catch(() => null);

  return success({ disconnected: true, platform: platformUpper });
}
