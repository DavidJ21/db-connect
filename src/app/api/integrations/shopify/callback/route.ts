import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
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
  const hmac = params.get("hmac");
  const state = params.get("state");
  const code = params.get("code");
  const shop = params.get("shop");

  if (!hmac || !state || !code || !shop) {
    return error("Missing required parameters");
  }

  // 1. Verify CSRF state
  const storedState = req.cookies.get("shopify_oauth_state")?.value;
  if (!storedState || storedState !== state) {
    return error("State mismatch — possible CSRF attack", 403);
  }

  // 2. Verify Shopify HMAC (mandatory — skipping this would allow token injection)
  const allParams: Record<string, string> = {};
  params.forEach((value, key) => {
    if (key !== "hmac") allParams[key] = value;
  });
  const message = Object.keys(allParams)
    .sort()
    .map((k) => `${k}=${allParams[k]}`)
    .join("&");

  const expectedDigest = createHmac("sha256", process.env.SHOPIFY_CLIENT_SECRET!)
    .update(message)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedDigest);
  const actualBuf = Buffer.from(hmac);
  if (
    expectedBuf.length !== actualBuf.length ||
    !timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return error("Invalid HMAC signature", 403);
  }

  // 3. Exchange code for access token
  const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
      code,
    }),
  });

  if (!tokenRes.ok) {
    return error("Failed to exchange code for token", 502);
  }

  const { access_token } = (await tokenRes.json()) as { access_token: string };

  // 4. Encrypt and store (idempotent — findUnique + update/create avoids upsert transaction)
  const encryptedToken = encrypt(access_token);

  const existing = await db.connectedAccountToken.findUnique({
    where: { accountId_platform: { accountId, platform: "SHOPIFY" } },
  });

  if (existing) {
    await db.connectedAccountToken.update({
      where: { accountId_platform: { accountId, platform: "SHOPIFY" } },
      data: { encryptedToken, shopDomain: shop },
    });
  } else {
    await db.connectedAccountToken.create({
      data: { accountId, platform: "SHOPIFY", encryptedToken, shopDomain: shop },
    });
  }

  const response = NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_APP_URL}/integrations?connected=shopify`
  );
  response.cookies.delete("shopify_oauth_state");
  return response;
}
