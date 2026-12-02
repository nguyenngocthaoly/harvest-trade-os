import { createFileRoute, Link } from "@tanstack/react-router";
import { useTrade } from "@/lib/store";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { StatusBadge } from "@/components/trade/status-badge";
import { dealCostVnd, dealRevenueVnd, supplierSettlement } from "@/lib/finance";
import { blVariance, canInvoice, lotValueVnd, nextDealStatus } from "@/lib/rules";
import { meta, notify, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/deals/$dealId")({
  head: () => meta("Deal workspace", "Contracts, lots, shipments and finance for one deal."),
  component: DealPage,
});

function DealPage() {
  const { dealId } = Route.useParams();
  const s = useTrade();
  const { t, money } = s;
  const d = s.deals.find((x) => x.id === dealId);
  if (!d) return <div>Deal not found. <Link to="/deals" className="text-primary underline">Back</Link></div>;
  const buyer = s.buyers.find((b) => b.id === d.buyerId);
  const pcs = s.purchaseContracts.filter((p) => p.dealId === d.id);
  const lots = s.lots.filter((l) => l.dealId === d.id);
  const ships = s.shipments.filter((x) => x.dealId === d.id);
  const sup = (id: string) => s.suppliers.find((x) => x.id === id)?.name ?? id;
  const next = nextDealStatus(d.status);
  const rev = dealRevenueVnd(d), cost = dealCostVnd(d, s.purchaseContracts, s.lots);
  return (
    <div>
      <PageHeader title={`${d.code} · ${buyer?.name ?? ""}`} sub={`${d.commodity} · ${d.spec}`}
        actions={<div className="flex items-center gap-2"><StatusBadge status={d.status} />
          {next && <Button size="sm" permission="deal"
            onClick={() => notify(s.transitionDeal(d.id, next), `${d.code} → ${next}`)}>{t("Advance")}: {t(next)}</Button>}</div>} />
      <Tabs defaultValue="sc">
        <TabsList>
          {[["sc", "Sales contract"], ["pc", "Purchase contracts"], ["lots", "Lots"], ["sh", "Shipments & docs"], ["fin", "Finance"], ["act", "Activity"]].map(([v, l]) => <TabsTrigger key={v} value={v ?? ""}>{t(l ?? "")}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="sc"><Panel><dl className="grid grid-cols-2 gap-3 p-3 md:grid-cols-4">
          {[["Buyer", `${buyer?.name} (${buyer?.country}, ${buyer?.market})`], ["Qty", `${d.qtyMT} MT`], ["Price", `$${d.priceUsdPerMT}/MT ${d.incoterm}`], ["Revenue", money(rev)], ["Port", d.port], ["Delivery", d.deliveryDate], ["Spec", d.spec]].map(([k, v]) => <div key={k}><dt className="text-[11px] uppercase text-muted-foreground">{t(k ?? "")}</dt><dd className="num font-medium">{v}</dd></div>)}
        </dl></Panel></TabsContent>
        <TabsContent value="pc"><Panel><table className="w-full"><thead className="border-b"><tr>{["Contract", "Supplier", "Qty", "Price", "Value"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
          <tbody>{pcs.map((p) => <tr key={p.id} className="border-b"><td className={TD}>{p.code}</td><td className={TD}>{sup(p.supplierId)}</td><td className={`${TD} num`}>{p.qtyMT} MT</td><td className={`${TD} num`}>{p.priceVndPerKg.toLocaleString()} ₫/kg</td><td className={`${TD} num`}>{money(p.qtyMT * 1000 * p.priceVndPerKg)}</td></tr>)}</tbody></table></Panel></TabsContent>
        <TabsContent value="lots"><Panel><table className="w-full"><thead className="border-b"><tr>{["Lot", "Supplier", "Qty", "Grade", "Value", "Status"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
          <tbody>{lots.map((l) => <tr key={l.id} className="border-b"><td className={TD}>{l.code}</td><td className={TD}>{sup(l.supplierId)}</td><td className={`${TD} num`}>{l.qtyMT} MT</td><td className={TD}>{l.grade}</td><td className={`${TD} num`}>{money(lotValueVnd(l))}</td><td className={TD}><StatusBadge status={l.status} /></td></tr>)}</tbody></table></Panel></TabsContent>
        <TabsContent value="sh"><Panel><table className="w-full"><thead className="border-b"><tr>{["Shipment", "Stage", "B/L qty", "Lot total", "Variance", "Documents", "Invoice"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
          <tbody>{ships.map((x) => { const tot = s.shipmentLotTotal(x); const ok = canInvoice(x.blQtyMT, tot); return <tr key={x.id} className="border-b"><td className={TD}>{x.code}</td><td className={TD}>{t(x.stage)}</td><td className={`${TD} num`}>{x.blQtyMT}</td><td className={`${TD} num`}>{tot}</td><td className={`${TD} num ${ok ? "" : "text-destructive"}`}>{tot ? (blVariance(x.blQtyMT, tot) * 100).toFixed(2) + "%" : "—"}</td><td className={TD}>{Object.entries(x.docs).map(([k, v]) => <span key={k} className={`mr-1 text-xs ${v ? "text-success" : "text-muted-foreground line-through"}`}>{k}</span>)}</td>
            <td className={TD}>{x.invoiced ? t("Invoiced") : <Button size="sm" variant="outline" permission="invoice" onClick={() => notify(s.invoice(x.id), `${x.code} ${t("Invoiced")}`)}>{t("Invoice")}</Button>}</td></tr>; })}</tbody></table></Panel></TabsContent>
        <TabsContent value="fin"><div className="grid gap-3">
          <Panel><div className="grid grid-cols-3 gap-3 p-3">{[["Revenue", rev], ["Cost", cost], ["Margin", rev - cost]].map(([k, v]) => <div key={k as string}><div className="text-[11px] uppercase text-muted-foreground">{t(k as string)}</div><div className="num text-lg font-semibold">{money(v as number)}</div></div>)}</div></Panel>
          <Panel title={t("Supplier payments")}><table className="w-full"><thead className="border-b"><tr>{["Supplier", "Lot value", "Advances", "Claims", "Payable"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
            <tbody>{[...new Set(pcs.map((p) => p.supplierId))].map((id) => { const r = supplierSettlement(d.id, id, s.lots, s.advances); return <tr key={id} className="border-b"><td className={TD}>{sup(id)}</td><td className={`${TD} num`}>{money(r.value)}</td><td className={`${TD} num`}>−{money(r.adv)}</td><td className={`${TD} num`}>−{money(r.claims)}</td><td className={`${TD} num font-semibold`}>{r.payable < 0 ? <>{t("Supplier owes")}: {money(-r.payable)}</> : money(r.payable)}</td></tr>; })}</tbody></table></Panel></div></TabsContent>
        <TabsContent value="act"><Panel><ul className="divide-y">{[...d.activity].reverse().map((a, i) => <li key={i} className="flex gap-3 px-3 py-2"><span className="num text-xs text-muted-foreground">{a.ts}</span>{a.text}</li>)}</ul></Panel></TabsContent>
      </Tabs>
    </div>
  );
}
