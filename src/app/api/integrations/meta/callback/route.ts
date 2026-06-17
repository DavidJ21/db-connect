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

  // 1. Verify CSRF state
  const storedState = req.cookies.get("meta_oauth_state")?.value;
  if (!storedState || storedState !== state) {
    return error("State mismatch", 403);
  }

  const appId = process.env.META_APP_ID!;
  const appSecret = process.env.META_APP_SECRET!;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/meta/callback`;

  // 2. Exchange code for short-lived token
  const tokenRes = await fetch(
    `https://graph.facebook.com/v19.0/oauth/access_token?` +
      new URLSearchParams({ client_id: appId, redirect_uri: redirectUri, client_secret: appSecret, code })
  );

  if (!tokenRes.ok) return error("Failed to exchange code for token", 502);

  const { access_token: shortToken } = (await tokenRes.json()) as { access_token: string };

  // 3. Exchange for long-lived token (~60 days)
  const longRes = await fetch(
    `https://graph.facebook.com/v19.0/oauth/access_token?` +
      new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: appId,
        client_secret: appSecret,
        fb_exchange_token: shortToken,
      })
  );

  if (!longRes.ok) return error("Failed to get long-lived token", 502);

  const { access_token, expires_in } = (await longRes.json()) as {
    access_token: string;
    expires_in: number;
  };

  const tokenExpiresAt = new Date(Date.now() + expires_in * 1000);
  const encryptedToken = encrypt(access_token);

  // 4. Store (idempotent)
  const existing = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "META" } },
  });

  if (existing) {
    await db.connectedAccountToken.update({
      where: { accountId_platform: { accountId, platform: "META" } },
      data: { encryptedToken, tokenExpiresAt },
    });
  } else {
    await db.connectedAccountToken.create({
      data: { accountId, platform: "META", encryptedToken, tokenExpiresAt },
    });
  }

  const response = NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_APP_URL}/integrations?connected=meta`
  );
  response.cookies.delete("meta_oauth_state");
  return response;
}
