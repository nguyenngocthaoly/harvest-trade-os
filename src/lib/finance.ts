import { FX_VND_PER_USD, type Advance, type Deal, type Lot, type PurchaseContract } from "./data";
import { lotValueVnd, supplierPayment } from "./rules";

export const dealRevenueVnd = (d: Deal) => d.qtyMT * d.priceUsdPerMT * FX_VND_PER_USD;
export const dealCostVnd = (d: Deal, pcs: PurchaseContract[]) =>
  pcs.filter((p) => p.dealId === d.id).reduce((s, p) => s + p.qtyMT * 1000 * p.priceVndPerKg, 0);

export function supplierSettlement(dealId: string, supplierId: string, lots: Lot[], advances: Advance[]) {
  const ls = lots.filter((l) => l.dealId === dealId && l.supplierId === supplierId);
  const value = ls.reduce((s, l) => s + lotValueVnd(l), 0);
  const claims = ls.reduce((s, l) => s + l.claimsVnd, 0);
  const adv = advances
    .filter((a) => a.dealId === dealId && a.supplierId === supplierId && (a.status === "Disbursed" || a.status === "Overdue"))
    .reduce((s, a) => s + a.amountVnd, 0);
  return { value, claims, adv, payable: supplierPayment(value, adv, claims) };
}
