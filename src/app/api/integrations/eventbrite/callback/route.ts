import { NextRequest, NextResponse } from "next/server";
import { getTenantId } from "@/lib/tenant";
import { encrypt } from "@/lib/encrypt";
import { db } from "@/lib/db";
import { error } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  let accountId: string;
  try {
    accountId = await getTenantId();
  } catch {
    return error("Unauthorized", 401);
  }

  const params = req.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");

  if (!code || !state) return error("Missing required parameters");

  const storedState = req.cookies.get("eventbrite_oauth_state")?.value;
  if (!storedState || storedState !== state) {
    return error("State mismatch", 403);
  }

  const clientId = process.env.EVENTBRITE_CLIENT_ID!;
  const clientSecret = process.env.EVENTBRITE_CLIENT_SECRET!;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/eventbrite/callback`;

  const tokenRes = await fetch("https://www.eventbrite.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }).toString(),
  });

  if (!tokenRes.ok) return error("Failed to exchange code for token", 502);

  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const encryptedToken = encrypt(access_token);

  const existing = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "EVENTBRITE" } },
  });

  if (existing) {
    await db.connectedAccountToken.update({
      where: { accountId_platform: { accountId, platform: "EVENTBRITE" } },
      data: { encryptedToken },
    });
  } else {
    await db.connectedAccountToken.create({
      data: { accountId, platform: "EVENTBRITE", encryptedToken },
    });
  }

  const response = NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_APP_URL}/integrations?connected=eventbrite`
  );
  response.cookies.delete("eventbrite_oauth_state");
  return response;
}
