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

  const clientId = process.env.EVENTBRITE_CLIENT_ID;
  if (!clientId) return error("Eventbrite not configured", 503);

  const state = randomBytes(16).toString("hex");
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/eventbrite/callback`;

  const oauthUrl = new URL("https://www.eventbrite.com/oauth/authorize");
  oauthUrl.searchParams.set("response_type", "code");
  oauthUrl.searchParams.set("client_id", clientId);
  oauthUrl.searchParams.set("redirect_uri", redirectUri);
  oauthUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(oauthUrl.toString());
  response.cookies.set("eventbrite_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });

  return response;
}
