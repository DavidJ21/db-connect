import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getTenantId } from "@/lib/tenant";
import { error } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await getTenantId();
  } catch {
    return error("Unauthorized", 401);
  }

  const shop = req.nextUrl.searchParams.get("shop");
  if (!shop) return error("Missing shop parameter");

  const shopDomain = shop.includes(".myshopify.com") ? shop : `${shop}.myshopify.com`;

  const state = randomBytes(16).toString("hex");
  const clientId = process.env.SHOPIFY_CLIENT_ID!;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/shopify/callback`;

  const oauthUrl = new URL(`https://${shopDomain}/admin/oauth/authorize`);
  oauthUrl.searchParams.set("client_id", clientId);
  oauthUrl.searchParams.set("scope", "read_orders,read_products");
  oauthUrl.searchParams.set("redirect_uri", redirectUri);
  oauthUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(oauthUrl.toString());
  response.cookies.set("shopify_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });

  return response;
}
