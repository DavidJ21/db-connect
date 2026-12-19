"use client";

import { useRouter, useSearchParams } from "next/navigation";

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
    <div className="flex gap-[3px] rounded-[11px] border bg-white p-[3px]" style={{ borderColor: "#E7E7E3" }}>
      {presets.map((p) => (
        <button
          key={p.value}
          onClick={() => router.push(`/dashboard?range=${p.value}`)}
          className="rounded-lg px-[13px] py-0 text-[12.5px] font-semibold transition-all"
          style={{
            height: 30,
            border: "none",
            cursor: "pointer",
            ...(current === p.value
              ? { background: "#18181B", color: "#fff" }
              : { background: "transparent", color: "#71717A" }),
          }}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
