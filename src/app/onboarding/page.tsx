import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function OnboardingPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-50 px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-semibold text-zinc-900">Welcome to DB Connect</h1>
        <p className="mt-2 text-zinc-500 text-sm">
          Your account is ready. Connect your first platform to start seeing your
          true profit numbers.
        </p>
      </div>
      <Link
        href="/dashboard"
        className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-6 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
