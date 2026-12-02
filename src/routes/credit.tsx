import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTrade } from "@/lib/store";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { StatusBadge } from "@/components/trade/status-badge";
import { TODAY } from "@/lib/data";
import { ADVANCE_TRANSITIONS, agingBucket, daysBetween, type AdvanceStatus } from "@/lib/rules";
import { meta, notify, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/credit")({
  head: () => meta("Credit", "Supplier advance approvals and aging."),
  component: CreditPage,
});

const LABEL: Record<AdvanceStatus, string> = { Approved: "Approve", Disbursed: "Disburse", Recovered: "Recover", Overdue: "Mark overdue", Requested: "Request" };

function CreditPage() {
  const s = useTrade();
  const { t, money } = s;
  const [f, setF] = useState({ supplierId: s.suppliers[0]?.id ?? "", dealId: s.deals[0]?.id ?? "", amount: "", dueDate: "2027-01-31", purpose: "" });
  const out = s.advances.filter((a) => a.status === "Disbursed" || a.status === "Overdue");
  const buckets = ["current", "1-30", "31-60", "60+"].map((b) => ({ b, sum: out.filter((a) => agingBucket(daysBetween(a.dueDate, TODAY)) === b).reduce((x, a) => x + a.amountVnd, 0) }));
  const fs = s.suppliers.find((x) => x.id === f.supplierId);
  return (
    <div>
      <PageHeader title={t("Credit")} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title={t("Approval queue")}><div className="overflow-x-auto"><table className="w-full"><thead className="border-b"><tr>{["Advance", "Supplier", "Deal", "Amount", "Available", "Due date", "Status", ""].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
          <tbody>{s.advances.map((a) => { const sp = s.suppliers.find((x) => x.id === a.supplierId); return (
            <tr key={a.id} className="border-b"><td className={TD}>{a.code}</td><td className={TD}>{sp?.name}</td><td className={TD}>{s.deals.find((d) => d.id === a.dealId)?.code}</td><td className={`${TD} num`}>{money(a.amountVnd)}</td><td className={`${TD} num`}>{sp ? <>{money(sp.creditLimitVnd - s.supplierUsed(sp.id))}<div className="text-xs text-muted-foreground">{t("Pending")}: {money(s.supplierPending(sp.id))}</div></> : ""}</td><td className={`${TD} num`}>{a.dueDate}</td><td className={TD}><StatusBadge status={a.status} /></td>
              <td className={TD}>{ADVANCE_TRANSITIONS[a.status].map((to) => <Button key={to} size="sm" variant="outline" className="mr-1 h-6" permission={to === "Approved" ? "advance.approve" : "advance.finance"} onClick={() => notify(s.transitionAdvance(a.id, to), `${a.code} → ${to}`)}>{t(LABEL[to])}</Button>)}</td></tr>); })}</tbody></table></div></Panel>
        <div className="space-y-4">
          <Panel title={t("Aging")}><ul className="divide-y">{buckets.map(({ b, sum }) => <li key={b} className="flex justify-between px-3 py-1.5"><span>{t(b)}</span><span className={`num ${b !== "current" && sum ? "text-destructive font-semibold" : ""}`}>{money(sum)}</span></li>)}</ul></Panel>
          <Panel title={t("New advance")}><form className="space-y-2 p-3" onSubmit={(e) => { e.preventDefault(); if (notify(s.requestAdvance({ supplierId: f.supplierId, dealId: f.dealId, amountVnd: +f.amount, dueDate: f.dueDate, purpose: f.purpose }), t("Requested"))) setF({ ...f, amount: "", purpose: "" }); }}>
            <label className="block text-xs">{t("Supplier")}<select className="block h-9 w-full rounded-md border bg-background px-2" value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })}>{s.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            {fs && <p className="num text-xs text-muted-foreground">{t("Available")}: {money(fs.creditLimitVnd - s.supplierUsed(fs.id))} · {t("Pending")}: {money(s.supplierPending(fs.id))}</p>}
            <label className="block text-xs">{t("Deal")}<select className="block h-9 w-full rounded-md border bg-background px-2" value={f.dealId} onChange={(e) => setF({ ...f, dealId: e.target.value })}>{s.deals.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select></label>
            <label className="block text-xs">{t("Amount")} (VND)<Input required type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></label>
            <label className="block text-xs">{t("Due date")}<Input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></label>
            <label className="block text-xs">{t("Purpose")}<Input value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} /></label>
            <Button type="submit" size="sm" className="w-full" permission="advance.request">{t("Request")}</Button>
          </form></Panel>
        </div>
      </div>
    </div>
  );
}
