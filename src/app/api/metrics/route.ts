import { NextRequest } from "next/server";
import { getTenantId } from "@/lib/tenant";
import { getMetrics } from "@/lib/metrics";
import { success, error } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  let accountId: string;
  try {
    accountId = await getTenantId();
  } catch {
    return error("Unauthorized", 401);
  }

  const params = req.nextUrl.searchParams;
  const fromStr = params.get("from");
  const toStr = params.get("to");

  const to = toStr ? new Date(toStr) : new Date();
  const from = fromStr ? new Date(fromStr) : new Date(to.getTime() - 30 * 86400000);

  if (isNaN(from.getTime()) || isNaN(to.getTime())) {
    return error("Invalid date format");
  }

  const result = await getMetrics(accountId, from, to);
  return success(result);
}
