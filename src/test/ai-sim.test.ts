import { describe, expect, it } from "vitest";
import { answerQuestion, extractDocument, parseQuestion, qtyFlag } from "@/lib/ai-sim";
import { deals, purchaseContracts, shipments, TODAY } from "@/lib/data";

describe("simulated AI", () => {
  it("flags document qty mismatch above 0.5%", () => {
    expect(qtyFlag(23.2, 24).mismatch).toBe(true);
    expect(qtyFlag(23.9, 24).mismatch).toBe(false);
  });
  it("reads qty from the document name", () => {
    expect(extractDocument("BL_23.2MT.pdf", shipments[0]!).qtyMT).toBe(23.2);
    expect(extractDocument("packing_list.pdf", shipments[0]!).docType).toBe("PL");
  });
  it("understands a Vietnamese margin question", () => {
    expect(parseQuestion("Biên lợi nhuận hạt điều tháng này?")).toEqual({ metric: "margin", commodity: "Cashew", thisMonth: true });
    const a = answerQuestion("biên lợi nhuận điều tháng này", deals, purchaseContracts, TODAY);
    expect(a.rows.map((r) => r.label)).toEqual(["DL-2611"]);
    expect(a.sql).toMatch(/^-- read-only\nSELECT/);
  });
});
