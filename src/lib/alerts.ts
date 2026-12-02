import { TODAY, type Advance, type Deal, type Lot, type Shipment, type Supplier } from "./data";
import { BL_TOLERANCE, blVariance, daysBetween } from "./rules";

export interface Alert { level: "critical" | "warning" | "info"; title: string; detail: string; link: { to: string; dealId?: string } }

export function computeAlerts(p: {
  advances: Advance[]; shipments: Shipment[]; lots: Lot[]; deals: Deal[]; suppliers: Supplier[];
  lotTotal: (s: Shipment) => number; used: (id: string) => number;
}): Alert[] {
  const out: Alert[] = [];
  const sup = (id: string) => p.suppliers.find((s) => s.id === id)?.name ?? id;
  for (const a of p.advances.filter((x) => x.status === "Overdue"))
    out.push({ level: "critical", title: `Overdue advance ${a.code}`, detail: `${sup(a.supplierId)} · ${daysBetween(a.dueDate, TODAY)} days past due`, link: { to: "/credit" } });
  for (const s of p.shipments) {
    const total = p.lotTotal(s);
    if (s.blQtyMT > 0 && total > 0 && blVariance(s.blQtyMT, total) > BL_TOLERANCE)
      out.push({ level: "critical", title: `B/L quantity mismatch · ${s.code}`, detail: `B/L ${s.blQtyMT} MT vs lots ${total} MT (${((s.blQtyMT - total) / total * 100).toFixed(1)}%) — invoicing blocked`, link: { to: "/logistics" } });
  }
  for (const l of p.lots.filter((x) => x.status === "Downgraded"))
    out.push({ level: "warning", title: `Lot ${l.code} downgraded to grade ${l.grade}`, detail: `${sup(l.supplierId)} · ${l.qc?.notes ?? ""}`, link: { to: "/qc" } });
  for (const l of p.lots.filter((x) => x.status === "Failed"))
    out.push({ level: "warning", title: `Lot ${l.code} failed QC`, detail: `${sup(l.supplierId)} · ${l.qc?.notes ?? ""}`, link: { to: "/qc" } });
  for (const s of p.suppliers) {
    const u = p.used(s.id) / s.creditLimitVnd;
    if (u >= 0.5) out.push({ level: "info", title: `${s.name} at ${(u * 100).toFixed(0)}% of credit limit`, detail: "Review before approving new advances", link: { to: "/suppliers" } });
  }
  for (const d of p.deals.filter((x) => x.status === "In execution" || x.status === "Sourcing")) {
    const days = daysBetween(TODAY, d.deliveryDate);
    if (days <= 21) out.push({ level: "info", title: `${d.code} delivers in ${days} days`, detail: d.spec, link: { to: "/deals/$dealId", dealId: d.id } });
  }
  return out;
}
