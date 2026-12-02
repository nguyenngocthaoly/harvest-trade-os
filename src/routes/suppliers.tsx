import { createFileRoute } from "@tanstack/react-router";
import { useTrade } from "@/lib/store";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { meta, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/suppliers")({
  head: () => meta("Suppliers", "Cooperative suppliers with score, OTIF and credit position."),
  component: Suppliers,
});

function Suppliers() {
  const s = useTrade();
  const { t, money } = s;
  return (
    <div>
      <PageHeader title={t("Suppliers")} sub={`${s.suppliers.length} cooperatives`} />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b"><tr>{["Supplier", "Province", "Commodity", "Score", "OTIF %", "Credit limit", "Used", "Available", "Credit utilization"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
            <tbody>
              {s.suppliers.map((x) => {
                const used = s.supplierUsed(x.id);
                const pct = (used / x.creditLimitVnd) * 100;
                return (
                  <tr key={x.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className={`${TD} font-medium`}>{x.name}</td>
                    <td className={TD}>{x.province}</td>
                    <td className={TD}>{x.commodity}</td>
                    <td className={`${TD} num`}><span className={x.score >= 80 ? "text-success font-semibold" : x.score < 70 ? "text-destructive font-semibold" : ""}>{x.score}</span></td>
                    <td className={`${TD} num`}>{x.otif}%</td>
                    <td className={`${TD} num`}>{money(x.creditLimitVnd)}</td>
                    <td className={`${TD} num`}>{money(used)}</td>
                    <td className={`${TD} num font-medium`}>{money(x.creditLimitVnd - used)}<div className="text-xs font-normal text-muted-foreground">{t("Pending")}: {money(s.supplierPending(x.id))}</div></td>
                    <td className={TD}>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div className={`h-full ${pct > 75 ? "bg-destructive" : pct > 50 ? "bg-warning" : "bg-primary"}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                        <span className="num text-xs">{pct.toFixed(0)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
