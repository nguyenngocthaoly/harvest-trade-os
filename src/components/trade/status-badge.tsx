import { cn } from "@/lib/utils";
import { useTrade } from "@/lib/store";

const TONE: Record<string, string> = {
  Draft: "bg-muted text-muted-foreground", Contracted: "bg-info/15 text-info", Sourcing: "bg-info/15 text-info",
  "In execution": "bg-primary/15 text-primary", Delivered: "bg-success/15 text-success", Settled: "bg-muted text-foreground",
  Ready: "bg-muted text-muted-foreground", Inspecting: "bg-info/15 text-info", Passed: "bg-success/15 text-success",
  Downgraded: "bg-warning/20 text-warning-foreground", Failed: "bg-destructive/15 text-destructive", Shipped: "bg-primary/15 text-primary",
  Requested: "bg-info/15 text-info", Approved: "bg-primary/15 text-primary", Disbursed: "bg-warning/20 text-warning-foreground",
  Recovered: "bg-success/15 text-success", Overdue: "bg-destructive/15 text-destructive",
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { t } = useTrade();
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[11px] font-medium", TONE[status] ?? "bg-muted", className)}>
      {t(status)}
    </span>
  );
}
