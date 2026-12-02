// Pure business rules for TechCoop Trade OS. Keep side-effect free so they stay testable.
export type DealStatus = "Draft" | "Contracted" | "Sourcing" | "In execution" | "Delivered" | "Settled";
export type LotStatus = "Ready" | "Inspecting" | "Passed" | "Downgraded" | "Failed" | "Shipped";
export type AdvanceStatus = "Requested" | "Approved" | "Disbursed" | "Recovered" | "Overdue";
export type Grade = "A" | "B" | "C";

export const DEAL_FLOW: DealStatus[] = ["Draft", "Contracted", "Sourcing", "In execution", "Delivered", "Settled"];

export const LOT_TRANSITIONS: Record<LotStatus, LotStatus[]> = {
  Ready: ["Inspecting"],
  Inspecting: ["Passed", "Downgraded", "Failed"],
  Passed: ["Shipped"],
  Downgraded: ["Shipped"],
  Failed: [],
  Shipped: [],
};

export const ADVANCE_TRANSITIONS: Record<AdvanceStatus, AdvanceStatus[]> = {
  Requested: ["Approved"],
  Approved: ["Disbursed"],
  Disbursed: ["Recovered", "Overdue"],
  Overdue: ["Recovered"],
  Recovered: [],
};

export function nextDealStatus(s: DealStatus): DealStatus | null {
  const i = DEAL_FLOW.indexOf(s);
  return DEAL_FLOW[i + 1] ?? null;
}
export function canTransitionDeal(from: DealStatus, to: DealStatus) {
  return nextDealStatus(from) === to;
}
export function canTransitionLot(from: LotStatus, to: LotStatus) {
  return LOT_TRANSITIONS[from].includes(to);
}
export function canTransitionAdvance(from: AdvanceStatus, to: AdvanceStatus) {
  return ADVANCE_TRANSITIONS[from].includes(to);
}

/** Downgraded price: grade B -5%, grade C -12%. */
export function gradeDiscount(grade: Grade): number {
  return grade === "B" ? 0.05 : grade === "C" ? 0.12 : 0;
}

export interface LotLike {
  qtyMT: number;
  basePriceVndPerKg: number;
  grade: Grade;
  status: LotStatus;
  claimsVnd: number;
}
export function lotUnitPrice(lot: LotLike) {
  return lot.basePriceVndPerKg * (1 - gradeDiscount(lot.grade));
}
export function lotValueVnd(lot: LotLike) {
  if (lot.status === "Failed") return 0;
  return Math.round(lot.qtyMT * 1000 * lotUnitPrice(lot));
}

export function canJoinShipment(status: LotStatus) {
  return status === "Passed" || status === "Downgraded";
}

/** Advances that still consume a supplier's credit line. */
export const OUTSTANDING: AdvanceStatus[] = ["Requested", "Approved", "Disbursed", "Overdue"];
export function creditPending(advances: { amountVnd: number; status: AdvanceStatus }[]) {
  return advances.filter((a) => a.status === "Requested").reduce((sum, a) => sum + a.amountVnd, 0);
}
export function creditUsed(advances: { amountVnd: number; status: AdvanceStatus }[]) {
  return advances.filter((a) => OUTSTANDING.includes(a.status)).reduce((s, a) => s + a.amountVnd, 0);
}
export function checkAdvanceAgainstLimit(amountVnd: number, limitVnd: number, usedVnd: number): string | null {
  if (amountVnd <= 0) return "Amount must be positive";
  const available = limitVnd - usedVnd;
  if (amountVnd > available) return "Exceeds available credit limit";
  return null;
}

/** Supplier payment = lot value - advances - claims. */
export function supplierPayment(lotValue: number, advances: number, claims: number) {
  return lotValue - advances - claims;
}

export const BL_TOLERANCE = 0.005;
export function blVariance(blQtyMT: number, lotTotalMT: number) {
  if (lotTotalMT === 0) return blQtyMT === 0 ? 0 : 1;
  return Math.abs(blQtyMT - lotTotalMT) / lotTotalMT;
}
export function canInvoice(blQtyMT: number, lotTotalMT: number) {
  return lotTotalMT > 0 && blVariance(blQtyMT, lotTotalMT) <= BL_TOLERANCE;
}

export function daysBetween(fromISO: string, toISO: string) {
  return Math.round((Date.parse(toISO) - Date.parse(fromISO)) / 86400000);
}
export function agingBucket(daysPastDue: number): "current" | "1-30" | "31-60" | "60+" {
  if (daysPastDue <= 0) return "current";
  if (daysPastDue <= 30) return "1-30";
  if (daysPastDue <= 60) return "31-60";
  return "60+";
}
