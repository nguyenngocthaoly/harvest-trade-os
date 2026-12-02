import { describe, expect, it } from "vitest";
import {
  canInvoice, canJoinShipment, canTransitionAdvance, canTransitionDeal, canTransitionLot,
  checkAdvanceAgainstLimit, creditUsed, lotValueVnd, supplierPayment,
} from "@/lib/rules";

describe("trade rules", () => {
  it("blocks advances above available credit", () => {
    expect(checkAdvanceAgainstLimit(300, 1000, 800)).not.toBeNull();
    expect(checkAdvanceAgainstLimit(200, 1000, 800)).toBeNull();
  });
  it("counts only outstanding advances as used credit", () => {
    expect(creditUsed([
      { amountVnd: 100, status: "Disbursed" }, { amountVnd: 50, status: "Recovered" },
      { amountVnd: 30, status: "Requested" }, { amountVnd: 20, status: "Overdue" },
    ])).toBe(120);
  });
  it("only Passed or Downgraded lots join shipments", () => {
    expect(canJoinShipment("Passed")).toBe(true);
    expect(canJoinShipment("Downgraded")).toBe(true);
    expect(canJoinShipment("Failed")).toBe(false);
    expect(canJoinShipment("Ready")).toBe(false);
  });
  it("discounts grade B 5% and grade C 12%", () => {
    const base = { qtyMT: 1, basePriceVndPerKg: 100_000, status: "Downgraded" as const, claimsVnd: 0 };
    expect(lotValueVnd({ ...base, grade: "B" })).toBe(95_000_000);
    expect(lotValueVnd({ ...base, grade: "C" })).toBe(88_000_000);
  });
  it("supplier payment = lot value - advances - claims", () => {
    expect(supplierPayment(1000, 300, 50)).toBe(650);
  });
  it("blocks invoicing when B/L differs by more than 0.5%", () => {
    expect(canInvoice(100.5, 100)).toBe(true);
    expect(canInvoice(100.6, 100)).toBe(false);
    expect(canInvoice(99.4, 100)).toBe(false);
  });
  it("allows only valid transitions", () => {
    expect(canTransitionDeal("Draft", "Contracted")).toBe(true);
    expect(canTransitionDeal("Draft", "Sourcing")).toBe(false);
    expect(canTransitionLot("Ready", "Passed")).toBe(false);
    expect(canTransitionLot("Inspecting", "Downgraded")).toBe(true);
    expect(canTransitionAdvance("Requested", "Disbursed")).toBe(false);
    expect(canTransitionAdvance("Disbursed", "Overdue")).toBe(true);
  });
});
