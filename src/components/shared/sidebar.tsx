"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";

interface SyncedPlatform {
  platform: string;
  updatedAt: number;
}

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: (c: string) => (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (c: string) => (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
    ),
  },
];

const ACCENT = "#4F46E5";

const platformMeta: Record<string, { letter: string; bg: string; color: string }> = {
  SHOPIFY: { letter: "S", bg: "#95BF47", color: "#fff" },
  META: { letter: "M", bg: "#0866FF", color: "#fff" },
  EVENTBRITE: { letter: "E", bg: "#EDEDEA", color: "#A1A1AA" },
};

function timeAgo(ts: number) {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function Sidebar({ platforms }: { platforms: SyncedPlatform[] }) {
  const pathname = usePathname();
  const synced = new Map(platforms.map((p) => [p.platform, p.updatedAt]));
  const allPlatforms = ["SHOPIFY", "META", "EVENTBRITE"];

  return (
    <aside className="sticky top-0 flex h-screen w-[236px] shrink-0 flex-col border-r" style={{ background: "#FBFBFA", borderColor: "#E7E7E3" }}>
      <div className="flex items-center gap-[11px] px-5 pb-6 pt-[22px]">
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px]" style={{ background: ACCENT, boxShadow: "0 2px 6px -1px rgba(79,70,229,.45)" }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M4 7c0-1.6 3.6-3 8-3s8 1.4 8 3-3.6 3-8 3-8-1.4-8-3Z" fill="#fff" /><path d="M4 7v5c0 1.6 3.6 3 8 3s8-1.4 8-3V7" stroke="#fff" strokeWidth="1.6" /><path d="M4 12v5c0 1.6 3.6 3 8 3s8-1.4 8-3v-5" stroke="#fff" strokeWidth="1.6" /></svg>
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-bold tracking-tight">DB Connect</div>
          <div className="mt-px text-[11px] font-medium text-[#A1A1AA]">Profit intelligence</div>
        </div>
      </div>

      <nav className="flex flex-col gap-[3px] px-3">
        <div className="px-[10px] pb-2 pt-[6px] text-[10.5px] font-semibold uppercase tracking-[.07em] text-[#B4B4BB]">Analyze</div>
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-[11px] rounded-[10px] px-[11px] py-[9px] text-[13.5px] font-medium transition-colors"
              style={active ? { background: `${ACCENT}14`, color: ACCENT, fontWeight: 600 } : { color: "#52525B" }}
            >
              {item.icon(active ? ACCENT : "#71717A")}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-[14px]">
        <div className="rounded-[13px] border bg-white p-[14px]" style={{ borderColor: "#E7E7E3" }}>
          <div className="mb-[11px] flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[#52525B]">Sources synced</span>
            {platforms.length > 0 && (
              <span className="flex items-center gap-[5px] text-[10.5px] font-semibold text-[#059669]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" style={{ boxShadow: "0 0 0 3px rgba(16,185,129,.18)" }} />
                Live
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {allPlatforms.map((key) => {
              const meta = platformMeta[key]!;
              const ts = synced.get(key);
              const connected = !!ts;
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] text-[10px] font-bold" style={{ background: connected ? meta.bg : "#EDEDEA", color: connected ? meta.color : "#A1A1AA" }}>
                    {meta.letter}
                  </span>
                  <span className="flex-1 text-[11.5px]" style={{ color: connected ? "#3F3F46" : "#A1A1AA" }}>
                    {key.charAt(0) + key.slice(1).toLowerCase()}
                  </span>
                  <span className="text-[10px] text-[#A1A1AA]">{ts ? timeAgo(ts) : "—"}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-[10px] px-[6px] pb-1 pt-3">
          <UserButton />
        </div>
      </div>
    </aside>
  );
}
