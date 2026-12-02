import { FX_VND_PER_USD, type Advance, type Deal, type Lot, type PurchaseContract } from "./data";
import { lotValueVnd, supplierPayment } from "./rules";

export const dealRevenueVnd = (d: Deal) => d.qtyMT * d.priceUsdPerMT * FX_VND_PER_USD;
export function dealCostVnd(d: Deal, pcs: PurchaseContract[], lots: Lot[]) {
  const contracts = pcs.filter((p) => p.dealId === d.id);
  const dealLots = lots.filter((l) => l.dealId === d.id);
  if (dealLots.length === 0) return contracts.reduce((sum, p) => sum + p.qtyMT * 1000 * p.priceVndPerKg, 0);
  return dealLots.reduce((sum, l) => {
    const uninspected = l.status === "Ready" || l.status === "Inspecting";
    const supplierContracts = contracts.filter((p) => p.supplierId === l.supplierId);
    const contractedQty = supplierContracts.reduce((qty, p) => qty + p.qtyMT, 0);
    const price = contractedQty > 0
      ? supplierContracts.reduce((value, p) => value + p.qtyMT * p.priceVndPerKg, 0) / contractedQty
      : l.basePriceVndPerKg;
    return sum + (uninspected ? Math.round(l.qtyMT * 1000 * price) : lotValueVnd(l)) + l.claimsVnd;
  }, 0);
}

export function supplierSettlement(dealId: string, supplierId: string, lots: Lot[], advances: Advance[]) {
  const ls = lots.filter((l) => l.dealId === dealId && l.supplierId === supplierId && ["Passed", "Downgraded", "Shipped"].includes(l.status));
  const value = ls.reduce((s, l) => s + lotValueVnd(l), 0);
  const claims = ls.reduce((s, l) => s + l.claimsVnd, 0);
  const adv = advances
    .filter((a) => a.dealId === dealId && a.supplierId === supplierId && (a.status === "Disbursed" || a.status === "Overdue"))
    .reduce((s, a) => s + a.amountVnd, 0);
  return { value, claims, adv, payable: supplierPayment(value, adv, claims) };
}
