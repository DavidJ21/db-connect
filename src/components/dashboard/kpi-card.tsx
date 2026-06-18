import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  subValue,
  positive,
}: {
  label: string;
  value: string;
  subValue?: string;
  positive?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <p className="text-xs font-medium text-zinc-500">{label}</p>
        <p className={cn("mt-1 text-2xl font-semibold tracking-tight", positive === true && "text-green-600", positive === false && "text-red-600")}>
          {value}
        </p>
        {subValue && <p className="mt-0.5 text-xs text-zinc-400">{subValue}</p>}
      </CardContent>
    </Card>
  );
}
