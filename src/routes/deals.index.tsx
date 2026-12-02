import { createFileRoute, Link } from "@tanstack/react-router";
import { useTrade } from "@/lib/store";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { StatusBadge } from "@/components/trade/status-badge";
import { dealCostVnd, dealRevenueVnd } from "@/lib/finance";
import { meta, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/deals/")({
  head: () => meta("Deals", "All sales deals and their execution status."),
  component: Deals,
});

function Deals() {
  const s = useTrade();
  const { t, money } = s;
  return (
    <div>
      <PageHeader title={t("Deal Workspace")} sub="Select a deal to open its workspace" />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b"><tr>{["Deal", "Buyer", "Commodity", "Qty", "Price", "Revenue", "Margin %", "Delivery", "Status"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
            <tbody>
              {s.deals.map((d) => {
                const r = dealRevenueVnd(d), c = dealCostVnd(d, s.purchaseContracts, s.lots);
                return (
                  <tr key={d.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className={TD}><Link to="/deals/$dealId" params={{ dealId: d.id }} className="font-medium text-primary hover:underline">{d.code}</Link></td>
                    <td className={TD}>{s.buyers.find((b) => b.id === d.buyerId)?.name}</td>
                    <td className={TD}>{d.commodity} <span className="text-muted-foreground">· {d.spec}</span></td>
                    <td className={`${TD} num`}>{d.qtyMT} MT</td>
                    <td className={`${TD} num`}>${d.priceUsdPerMT.toLocaleString()}/MT {d.incoterm}</td>
                    <td className={`${TD} num`}>{money(r, true)}</td>
                    <td className={`${TD} num`}>{r ? (((r - c) / r) * 100).toFixed(1) + "%" : "—"}</td>
                    <td className={`${TD} num`}>{d.deliveryDate}</td>
                    <td className={TD}><StatusBadge status={d.status} /></td>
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
