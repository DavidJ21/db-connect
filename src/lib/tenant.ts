import { auth } from "@clerk/nextjs/server";

/**
 * Returns the Clerk userId for the current request session.
 * Throws "UNAUTHENTICATED" if no session exists.
 * Call this as the FIRST line of every API route handler.
 */
export async function getTenantId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHENTICATED");
  return userId;
}

