import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getTenantId } from "@/lib/tenant";
import { error } from "@/lib/api-response";

export async function GET(_req: NextRequest) {
  try {
    await getTenantId();
  } catch {
    return error("Unauthorized", 401);
  }

  const appId = process.env.META_APP_ID;
  if (!appId) return error("Meta app not configured", 503);

  const state = randomBytes(16).toString("hex");
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/meta/callback`;

  const oauthUrl = new URL("https://www.facebook.com/v19.0/dialog/oauth");
  oauthUrl.searchParams.set("client_id", appId);
  oauthUrl.searchParams.set("redirect_uri", redirectUri);
  oauthUrl.searchParams.set("state", state);
  oauthUrl.searchParams.set("scope", "ads_read,ads_management");

  const response = NextResponse.redirect(oauthUrl.toString());
  response.cookies.set("meta_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });

  return response;
}
