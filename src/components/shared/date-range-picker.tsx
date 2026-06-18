"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const presets = [
  { label: "7d", value: "7" },
  { label: "30d", value: "30" },
  { label: "90d", value: "90" },
];

export function DateRangePicker() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("range") || "30";

  return (
    <div className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1">
      {presets.map((p) => (
        <button
          key={p.value}
          onClick={() => router.push(`/dashboard?range=${p.value}`)}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            current === p.value
              ? "bg-zinc-900 text-white"
              : "text-zinc-600 hover:bg-zinc-100"
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
