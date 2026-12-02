import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import * as seed from "./data";
import type { Advance, Deal, DocKey, Lot, QcResult, Shipment, ShipStage } from "./data";
import {
  canInvoice, canJoinShipment, canTransitionAdvance, canTransitionDeal, canTransitionLot,
  checkAdvanceAgainstLimit, creditPending, creditUsed, type AdvanceStatus, type DealStatus,
} from "./rules";
import { translate, type Lang } from "./i18n";
import { canAct, DEFAULT_ROLE, PERMS, type Perm, type Role } from "./permissions";
export { ROLES, type Role, type Perm } from "./permissions";

export type Currency = "VND" | "USD";
type Result = string | null;
export type AiDecision = "Approved" | "Edited & approved" | "Rejected" | "Useful" | "Not useful";
export interface AiAuditEntry { id: number; ts: string; feature: "Document Reader" | "Ask Data"; decision: AiDecision; role: Role; summary: string }

function useTradeState() {
  const [role, setRole] = useState<Role>(DEFAULT_ROLE);
  const [lang, setLang] = useState<Lang>("en");
  const [currency, setCurrency] = useState<Currency>("VND");
  const [deals, setDeals] = useState<Deal[]>(seed.deals);
  const [lots, setLots] = useState<Lot[]>(seed.lots);
  const [shipments, setShipments] = useState<Shipment[]>(seed.shipments);
  const [advances, setAdvances] = useState<Advance[]>(seed.advances);
  const [aiAudit, setAiAudit] = useState<AiAuditEntry[]>([]);
  const { suppliers, buyers, purchaseContracts } = seed;

  const t = useCallback((k: string) => translate(lang, k), [lang]);
  const can = useCallback((p: Perm) => canAct(role, p), [role]);
  const permissionHint = (p: Perm) => `${role === "Management" ? `${t("Management is read-only")}. ` : ""}${t("Allowed roles")}: ${PERMS[p].map(t).join(", ")}`;
  const money = useCallback((vnd: number, compact = false) => {
    const v = currency === "VND" ? vnd : vnd / seed.FX_VND_PER_USD;
    return new Intl.NumberFormat(currency === "VND" ? "vi-VN" : "en-US", {
      style: "currency", currency, maximumFractionDigits: currency === "VND" ? 0 : compact ? 1 : 0,
      ...(compact ? { notation: "compact" as const } : {}),
    }).format(v);
  }, [currency]);

  const log = (dealId: string, text: string) =>
    setDeals((ds) => ds.map((d) => (d.id === dealId ? { ...d, activity: [...d.activity, { ts: seed.TODAY, text: `${text} (${role})` }] } : d)));

  const supplierUsed = (supplierId: string, list = advances) => creditUsed(list.filter((a) => a.supplierId === supplierId));
  const supplierPending = (supplierId: string) => creditPending(advances.filter((a) => a.supplierId === supplierId));

  const transitionDeal = (id: string, to: DealStatus): Result => {
    if (!can("deal")) return permissionHint("deal");
    const d = deals.find((x) => x.id === id);
    if (!d || !canTransitionDeal(d.status, to)) return "Invalid transition";
    setDeals((ds) => ds.map((x) => (x.id === id ? { ...x, status: to } : x)));
    log(id, `Status ${d.status} → ${to}`);
    return null;
  };

  const startInspection = (lotId: string): Result => {
    if (!can("qc")) return permissionHint("qc");
    const l = lots.find((x) => x.id === lotId);
    if (!l || !canTransitionLot(l.status, "Inspecting")) return "Invalid transition";
    setLots((ls) => ls.map((x) => (x.id === lotId ? { ...x, status: "Inspecting" } : x)));
    log(l.dealId, `${l.code} inspection started`);
    return null;
  };

  const confirmReady = (lotId: string, photos: string[]): Result => {
    if (!can("ready")) return permissionHint("ready");
    const l = lots.find((x) => x.id === lotId);
    if (!l || l.status !== "Ready") return "Lot is not Ready";
    if (photos.length === 0) return "At least one photo is required";
    setLots((ls) => ls.map((x) => (x.id === lotId ? { ...x, photos } : x)));
    log(l.dealId, `${l.code} confirmed Ready in field with ${photos.length} photo(s)`);
    return null;
  };

  const recordQc = (lotId: string, q: QcResult, failed: boolean): Result => {
    if (!can("qc")) return permissionHint("qc");
    const l = lots.find((x) => x.id === lotId);
    const to = failed ? "Failed" : q.grade === "A" ? "Passed" : "Downgraded";
    if (!l || !canTransitionLot(l.status, to)) return "Invalid transition";
    setLots((ls) => ls.map((x) => (x.id === lotId ? { ...x, status: to, grade: q.grade, qc: q } : x)));
    log(l.dealId, `${l.code} QC → ${to} (grade ${q.grade})`);
    return null;
  };

  const addLotToShipment = (shipId: string, lotId: string): Result => {
    if (!can("ship")) return permissionHint("ship");
    const l = lots.find((x) => x.id === lotId);
    const s = shipments.find((x) => x.id === shipId);
    if (!l || !s) return "Not found";
    if (!canJoinShipment(l.status)) return "Only Passed or Downgraded lots can join a shipment";
    if (l.dealId !== s.dealId) return "Lot belongs to another deal";
    setLots((ls) => ls.map((x) => (x.id === lotId ? { ...x, status: "Shipped" } : x)));
    setShipments((ss) => ss.map((x) => (x.id === shipId ? { ...x, lotIds: [...x.lotIds, lotId] } : x)));
    log(s.dealId, `${l.code} added to ${s.code}`);
    return null;
  };

  const updateShipment = (shipId: string, patch: Partial<Pick<Shipment, "stage" | "blQtyMT">>) =>
    can("ship") && setShipments((ss) => ss.map((x) => (x.id === shipId ? { ...x, ...patch } : x)));
  const moveShipment = (shipId: string, stage: ShipStage) => {
    if (!can("ship")) return;
    const s = shipments.find((x) => x.id === shipId);
    updateShipment(shipId, { stage });
    if (s) log(s.dealId, `${s.code} → ${stage}`);
  };
  const toggleDoc = (shipId: string, doc: DocKey) =>
    can("ship") && setShipments((ss) => ss.map((x) => (x.id === shipId ? { ...x, docs: { ...x.docs, [doc]: !x.docs[doc] } } : x)));

  const shipmentLotTotal = (s: Shipment) => lots.filter((l) => s.lotIds.includes(l.id)).reduce((a, l) => a + l.qtyMT, 0);
  const invoice = (shipId: string): Result => {
    if (!can("invoice")) return permissionHint("invoice");
    const s = shipments.find((x) => x.id === shipId);
    if (!s) return "Not found";
    if (!canInvoice(s.blQtyMT, shipmentLotTotal(s))) return "B/L quantity differs from lot total by more than 0.5%";
    setShipments((ss) => ss.map((x) => (x.id === shipId ? { ...x, invoiced: true } : x)));
    log(s.dealId, `${s.code} invoiced`);
    return null;
  };

  const requestAdvance = (a: { supplierId: string; dealId: string; amountVnd: number; dueDate: string; purpose: string }): Result => {
    if (!can("advance.request")) return permissionHint("advance.request");
    const sup = suppliers.find((x) => x.id === a.supplierId);
    if (!sup) return "Supplier not found";
    const err = checkAdvanceAgainstLimit(a.amountVnd, sup.creditLimitVnd, supplierUsed(a.supplierId));
    if (err) return err;
    const code = `ADV-${301 + advances.length}`;
    setAdvances((as) => [...as, { ...a, id: `A${as.length + 1}`, code, status: "Requested", requestedAt: seed.TODAY }]);
    log(a.dealId, `${code} requested for ${sup.name}`);
    return null;
  };

  const transitionAdvance = (id: string, to: AdvanceStatus): Result => {
    const permission = to === "Approved" ? "advance.approve" : "advance.finance";
    if (!can(permission)) return permissionHint(permission);
    const a = advances.find((x) => x.id === id);
    if (!a || !canTransitionAdvance(a.status, to)) return "Invalid transition";
    if (to === "Approved") {
      const sup = suppliers.find((x) => x.id === a.supplierId);
      const err = sup ? checkAdvanceAgainstLimit(a.amountVnd, sup.creditLimitVnd, supplierUsed(a.supplierId, advances.filter((x) => x.id !== id))) : "Supplier not found";
      if (err) return err;
    }
    setAdvances((as) => as.map((x) => (x.id === id ? { ...x, status: to } : x)));
    log(a.dealId, `${a.code} → ${to}`);
    return null;
  };

  const logAi = (feature: AiAuditEntry["feature"], decision: AiDecision, summary: string, dealId?: string) => {
    const feedback = decision === "Useful" || decision === "Not useful";
    if (feedback && feature !== "Ask Data") return;
    if (!can(feature === "Document Reader" ? "ship" : feedback ? "ai.feedback" : "ai.decide")) return;
    const ts = `${seed.TODAY} ${new Date().toTimeString().slice(0, 8)}`;
    setAiAudit((xs) => [{ id: xs.length + 1, ts, feature, decision, role, summary }, ...xs]);
    if (dealId) log(dealId, `AI ${feature}: ${decision} — ${summary}`);
  };

  return {
    aiAudit, logAi,
    role, setRole, lang, setLang, currency, setCurrency, t, can, permissionHint, money,
    suppliers, buyers, purchaseContracts, deals, lots, shipments, advances,
    supplierUsed, supplierPending, shipmentLotTotal,
    transitionDeal, confirmReady, startInspection, recordQc, addLotToShipment, updateShipment, moveShipment, toggleDoc, invoice,
    requestAdvance, transitionAdvance,
  };
}

type Store = ReturnType<typeof useTradeState>;
const Ctx = createContext<Store | null>(null);
export function TradeProvider({ children }: { children: ReactNode }) {
  const store = useTradeState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
export function useTrade() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useTrade outside TradeProvider");
  return useMemo(() => s, [s]);
}
