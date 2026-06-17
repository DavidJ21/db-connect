import { NextRequest } from "next/server";
import { getTenantId } from "@/lib/tenant";
import { syncShopify } from "@/lib/connectors/shopify";
import { syncMeta } from "@/lib/connectors/meta";
import { syncEventbrite } from "@/lib/connectors/eventbrite";
import { success, error } from "@/lib/api-response";

export async function POST(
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

  try {
    switch (platform) {
      case "shopify":
        await syncShopify(accountId);
        break;
      case "meta":
        await syncMeta(accountId);
        break;
      case "eventbrite":
        await syncEventbrite(accountId);
        break;
      default:
        return error("Unknown platform");
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Sync failed";
    if (message.startsWith("NOT_CONNECTED:")) {
      return error(`${platform} is not connected`, 400);
    }
    return error(message, 500);
  }

  return success({ synced: true, platform });
}
