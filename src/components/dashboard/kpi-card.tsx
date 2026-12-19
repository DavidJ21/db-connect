export function KpiCard({
  label,
  value,
  sub,
  delta,
  deltaColor,
}: {
  label: string;
  value: string;
  sub?: string;
  delta?: string;
  deltaColor?: string;
}) {
  return (
    <div
      className="rounded-[15px] border bg-white p-[17px_18px] transition-shadow hover:-translate-y-px hover:shadow-lg"
      style={{ borderColor: "#E7E7E3", boxShadow: "0 1px 2px rgba(24,24,27,.04)" }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#71717A]">{label}</span>
        {delta && <span className="text-[11.5px] font-semibold" style={{ color: deltaColor }}>{delta}</span>}
      </div>
      <div className="mt-[11px] font-mono text-[26px] font-semibold tracking-tight">{value}</div>
      {sub && <div className="mt-[3px] text-[11.5px] text-[#A1A1AA]">{sub}</div>}
    </div>
  );
}
