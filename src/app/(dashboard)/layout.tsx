import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/shared/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const tokens = await db.connectedAccountToken.findMany({
    where: { accountId: userId },
    select: { platform: true, updatedAt: true },
  });

  const platforms = tokens.map((t) => ({
    platform: t.platform as string,
    updatedAt: t.updatedAt.getTime(),
  }));

  return (
    <div className="flex h-screen" style={{ background: "#F1F1EE" }}>
      <Sidebar platforms={platforms} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
