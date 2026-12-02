import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, AlertOctagon, Info } from "lucide-react";
import { useTrade } from "@/lib/store";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { StatusBadge } from "@/components/trade/status-badge";
import { computeAlerts } from "@/lib/alerts";
import { dealCostVnd, dealRevenueVnd } from "@/lib/finance";
import { meta, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/")({
  head: () => meta("Dashboard", "Trading KPIs and operational alerts."),
  component: Dashboard,
});

function Dashboard() {
  const s = useTrade();
  const { t, money } = s;
  const live = s.deals.filter((d) => d.status !== "Draft");
  const volume = live.reduce((a, d) => a + d.qtyMT, 0);
  const rev = live.reduce((a, d) => a + dealRevenueVnd(d), 0);
  const cost = live.reduce((a, d) => a + dealCostVnd(d, s.purchaseContracts, s.lots), 0);
  const margin = rev ? ((rev - cost) / rev) * 100 : 0;
  const otif = s.suppliers.reduce((a, x) => a + x.otif, 0) / s.suppliers.length;
  const limit = s.suppliers.reduce((a, x) => a + x.creditLimitVnd, 0);
  const used = s.suppliers.reduce((a, x) => a + s.supplierUsed(x.id), 0);
  const overdue = s.advances.filter((a) => a.status === "Overdue");
  const alerts = computeAlerts({ ...s, lotTotal: s.shipmentLotTotal, used: s.supplierUsed });

  const kpis = [
    { label: t("Volume (MT)"), value: volume.toLocaleString(), sub: `${live.length} deals` },
    { label: t("Margin %"), value: `${margin.toFixed(1)}%`, sub: money(rev - cost, true) },
    { label: t("OTIF %"), value: `${otif.toFixed(1)}%`, sub: "supplier avg" },
    { label: t("Credit utilization"), value: `${((used / limit) * 100).toFixed(1)}%`, sub: `${money(used, true)} / ${money(limit, true)}` },
    { label: t("Overdue"), value: money(overdue.reduce((a, x) => a + x.amountVnd, 0), true), sub: `${overdue.length} advance(s)`, bad: overdue.length > 0 },
  ];
  const Icon = { critical: AlertOctagon, warning: AlertTriangle, info: Info };
  const tone = { critical: "text-destructive", warning: "text-warning-foreground", info: "text-info" };

  return (
    <div>
      <PageHeader title={t("Dashboard")} sub="Portfolio overview across all open deals" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-md border bg-card p-3">
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</div>
            <div className={`num mt-1 text-2xl font-semibold ${k.bad ? "text-destructive" : ""}`}>{k.value}</div>
            <div className="num text-xs text-muted-foreground">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title={t("Active deals")}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b"><tr><th className={TH}>{t("Deal")}</th><th className={TH}>{t("Buyer")}</th><th className={TH}>{t("Commodity")}</th><th className={`${TH} text-right`}>{t("Qty")}</th><th className={`${TH} text-right`}>{t("Revenue")}</th><th className={TH}>{t("Delivery")}</th><th className={TH}>{t("Status")}</th></tr></thead>
              <tbody>
                {s.deals.map((d) => (
                  <tr key={d.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className={TD}><Link to="/deals/$dealId" params={{ dealId: d.id }} className="font-medium text-primary hover:underline">{d.code}</Link></td>
                    <td className={TD}>{s.buyers.find((b) => b.id === d.buyerId)?.name}</td>
                    <td className={TD}>{d.commodity}</td>
                    <td className={`${TD} num text-right`}>{d.qtyMT} MT</td>
                    <td className={`${TD} num text-right`}>{money(dealRevenueVnd(d), true)}</td>
                    <td className={`${TD} num`}>{d.deliveryDate}</td>
                    <td className={TD}><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title={`${t("Alerts")} (${alerts.length})`}>
          <ul className="max-h-[480px] divide-y overflow-y-auto">
            {alerts.length === 0 && <li className="p-3 text-muted-foreground">{t("No alerts")}</li>}
            {alerts.map((a, i) => {
              const I = Icon[a.level];
              return (
                <li key={i} className="flex gap-2 px-3 py-2">
                  <I className={`mt-0.5 size-4 shrink-0 ${tone[a.level]}`} />
                  <div className="min-w-0">
                    {a.link.dealId ? (
                      <Link to="/deals/$dealId" params={{ dealId: a.link.dealId }} className="font-medium hover:underline">{a.title}</Link>
                    ) : (
                      <Link to={a.link.to as "/credit"} className="font-medium hover:underline">{a.title}</Link>
                    )}
                    <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
