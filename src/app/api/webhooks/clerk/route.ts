import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { db } from "@/lib/db";

// Minimal types for the Clerk webhook events we handle.
// Extend as needed when adding more event types.
type UserCreatedEvent = {
  type: "user.created";
  data: {
    id: string;
    email_addresses: Array<{ email_address: string; primary: boolean }>;
    first_name: string | null;
    last_name: string | null;
  };
};

type UserDeletedEvent = {
  type: "user.deleted";
  data: { id: string };
};

type WebhookEvent = UserCreatedEvent | UserDeletedEvent;

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[clerk-webhook] CLERK_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const payload = await req.text();
  const wh = new Webhook(webhookSecret);

  let event: WebhookEvent;
  try {
    event = wh.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  if (event.type === "user.created") {
    const primaryEmail =
      event.data.email_addresses.find((e) => e.primary)?.email_address ??
      event.data.email_addresses[0]?.email_address ??
      "";
    const name =
      [event.data.first_name, event.data.last_name].filter(Boolean).join(" ") || null;

    // Idempotent: check before create to avoid upsert (upsert needs transactions,
    // which PrismaNeonHttp doesn't support).
    const existing = await db.account.findUnique({ where: { id: event.data.id } });
    if (!existing) {
      await db.account.create({ data: { id: event.data.id, email: primaryEmail, name } });
      await db.costConfig.create({ data: { accountId: event.data.id } });
    }

    console.log(`[clerk-webhook] user.created id=${event.data.id} email=${primaryEmail}`);
  }

  if (event.type === "user.deleted") {
    // Cascade delete: costConfig and all other records removed via onDelete: Cascade
    await db.account.delete({ where: { id: event.data.id } }).catch(() => null);
    console.log(`[clerk-webhook] user.deleted id=${event.data.id}`);
  }

  return NextResponse.json({ received: true });
}
