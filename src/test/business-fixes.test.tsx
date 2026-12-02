import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TradeProvider, useTrade } from "@/lib/store";
import { canAct, DEFAULT_ROLE, ROLES, type Perm } from "@/lib/permissions";
import { dealCostVnd, dealRevenueVnd, supplierSettlement } from "@/lib/finance";
import { answerQuestion } from "@/lib/ai-sim";
import { creditPending } from "@/lib/rules";
import { DocumentReader } from "@/components/ai/document-reader";
import { deals, shipments, type Lot, type Advance, type PurchaseContract } from "@/lib/data";

const deal = deals[0];
if (!deal) throw new Error("Missing deal fixture");
const contract: PurchaseContract = { id: "P", code: "PC", dealId: deal.id, supplierId: "S", qtyMT: 10, priceVndPerKg: 100_000 };
const lot = (status: Lot["status"], patch: Partial<Lot> = {}): Lot => ({
  id: status, code: status, dealId: deal.id, supplierId: "S", qtyMT: 1,
  basePriceVndPerKg: 100_000, grade: "A", status, claimsVnd: 0, warehouse: "WH", ...patch,
});
const advance = (status: Advance["status"], amountVnd: number): Advance => ({
  id: status, code: status, supplierId: "S", dealId: deal.id, amountVnd, status,
  requestedAt: "2026-12-02", dueDate: "2027-01-01", purpose: "Test",
});

describe("requested business corrections", () => {
  it("settles only Passed, Downgraded and Shipped lots and their claims", () => {
    const ls = [lot("Passed"), lot("Downgraded", { grade: "B", claimsVnd: 1_000_000 }), lot("Shipped"),
      lot("Ready", { claimsVnd: 20_000_000 }), lot("Inspecting"), lot("Failed")];
    expect(supplierSettlement(deal.id, "S", ls, [advance("Disbursed", 400_000_000)]))
      .toEqual({ value: 295_000_000, claims: 1_000_000, adv: 400_000_000, payable: -106_000_000 });
  });
  it("adds discounted inspected values and claims without failed lot value", () => {
    expect(dealCostVnd(deal, [contract], [lot("Downgraded", { grade: "B", claimsVnd: 2_000_000 }),
      lot("Shipped", { grade: "C" }), lot("Failed", { claimsVnd: 3_000_000 })])).toBe(188_000_000);
  });
  it("prices Ready and Inspecting lots at the purchase contract price without grade discount", () => {
    expect(dealCostVnd(deal, [contract], [lot("Ready", { grade: "C", basePriceVndPerKg: 5 }),
      lot("Inspecting", { grade: "B", basePriceVndPerKg: 5 })])).toBe(200_000_000);
  });
  it("uses the same corrected cost in simulated margin answers", () => {
    const ls = [lot("Downgraded", { grade: "B", claimsVnd: 2_000_000 }), lot("Failed")];
    const a = answerQuestion("cashew margin", [deal], [contract], "2026-12-02", ls);
    expect(a.total).toBeCloseTo((dealRevenueVnd(deal) - 97_000_000) / dealRevenueVnd(deal) * 100);
  });
  it("starts as Ops and makes Management read-only for every action", () => {
    const { result } = renderHook(useTrade, { wrapper: TradeProvider });
    expect(DEFAULT_ROLE).toBe("Ops");
    expect(result.current.role).toBe("Ops");
    const permissions: Perm[] = ["deal", "advance.request", "advance.approve", "advance.finance", "qc", "ready", "ship", "invoice", "ai.decide"];
    for (const p of permissions) expect(canAct("Management", p)).toBe(false);
    for (const role of ROLES) expect(canAct(role, "ship")).toBe(role === "Ops");
    act(() => result.current.setRole("Management"));
    const before = result.current.shipments;
    act(() => result.current.updateShipment(before[0]?.id ?? "", { blQtyMT: 1 }));
    expect(result.current.shipments).toEqual(before);
  });
  it("shows Requested reservations separately as Pending", () => {
    expect(creditPending([advance("Requested", 30), advance("Approved", 20), advance("Disbursed", 100)])).toBe(30);
  });
  it("does not double-count a request's reservation during approval", () => {
    const { result } = renderHook(useTrade, { wrapper: TradeProvider });
    act(() => result.current.setRole("Sourcing"));
    const supplier = result.current.suppliers[0];
    if (!supplier) throw new Error("Missing supplier fixture");
    const available = supplier.creditLimitVnd - result.current.supplierUsed(supplier.id);
    act(() => expect(result.current.requestAdvance({ supplierId: supplier.id, dealId: deal.id, amountVnd: available, dueDate: "2027-01-01", purpose: "Reserve remaining credit" })).toBeNull());
    expect(result.current.supplierUsed(supplier.id)).toBe(supplier.creditLimitVnd);
    act(() => expect(result.current.requestAdvance({ supplierId: supplier.id, dealId: deal.id, amountVnd: 1, dueDate: "2027-01-01", purpose: "Over limit" })).toBe("Exceeds available credit limit"));
    const requested = result.current.advances.at(-1);
    if (!requested) throw new Error("Missing requested advance");
    act(() => result.current.setRole("Credit"));
    act(() => expect(result.current.transitionAdvance(requested.id, "Approved")).toBeNull());
    expect(result.current.supplierUsed(supplier.id)).toBe(supplier.creditLimitVnd);
  });
  it.each(["PL", "BL"] as const)("approval of %s only changes B/L quantity for BL and ticks its checkbox", (docType) => {
    function Reader() {
      const s = useTrade();
      const sh = s.shipments[0];
      if (!sh) return null;
      return <><DocumentReader sh={sh} lotTotal={s.shipmentLotTotal(sh)} />
        <output data-testid="state">{JSON.stringify({ qty: sh.blQtyMT, docs: sh.docs, audit: s.aiAudit.length })}</output></>;
    }
    render(<TradeProvider><Reader /></TradeProvider>);
    fireEvent.change(screen.getByLabelText("Upload B/L or Packing List"), { target: { files: [new File(["mock"], `${docType}_23.2MT.pdf`, { type: "application/pdf" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const initial = shipments[0];
    if (!initial) throw new Error("Missing shipment fixture");
    const actual = JSON.parse(screen.getByTestId("state").textContent ?? "{}");
    expect(actual.qty).toBe(docType === "BL" ? 23.2 : initial.blQtyMT);
    expect(actual.docs[docType]).toBe(true);
    expect(actual.audit).toBe(1);
  });
});