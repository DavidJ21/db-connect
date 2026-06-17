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

/**
 * Verifies that the given resource belongs to the current tenant.
 * Throws "FORBIDDEN" if there is a mismatch — prevents cross-tenant data leakage.
 * Call after fetching any record by a bare ID.
 */
export async function assertOwnership(resourceAccountId: string): Promise<void> {
  const tenantId = await getTenantId();
  if (resourceAccountId !== tenantId) throw new Error("FORBIDDEN");
}
