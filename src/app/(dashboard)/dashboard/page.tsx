import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";

export default async function DashboardPage() {
  const { userId } = await auth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50">
      <div className="flex items-center gap-3">
        <UserButton />
        <p className="text-sm text-zinc-600">Signed in as {userId}</p>
      </div>
      <h1 className="text-2xl font-semibold text-zinc-900">
        Dashboard — coming in Phase 5
      </h1>
      <p className="text-zinc-500 text-sm">Auth is working. DB and seed data are ready.</p>
    </div>
  );
}
