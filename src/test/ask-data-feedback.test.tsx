import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { canAct, ROLES } from "@/lib/permissions";
import { TradeProvider, useTrade } from "@/lib/store";

describe("Ask Data feedback", () => {
  it.each(ROLES)("lets %s record both usefulness ratings with role and answer context", (role) => {
    const { result } = renderHook(useTrade, { wrapper: TradeProvider });
    act(() => result.current.setRole(role));
    expect(canAct(role, "ai.feedback")).toBe(true);
    const before = { deals: result.current.deals, lots: result.current.lots, shipments: result.current.shipments, advances: result.current.advances };
    for (const decision of ["Useful", "Not useful"] as const) {
      act(() => result.current.logAi("Ask Data", decision, '"cashew margin this month?" → 12.3%'));
      expect(result.current.aiAudit[0]).toMatchObject({ feature: "Ask Data", decision, role, summary: '"cashew margin this month?" → 12.3%' });
      expect(result.current.aiAudit[0]?.ts).toMatch(/^2026-12-02 \d{2}:\d{2}:\d{2}$/);
    }
    expect(result.current.aiAudit).toHaveLength(2);
    expect({ deals: result.current.deals, lots: result.current.lots, shipments: result.current.shipments, advances: result.current.advances }).toEqual(before);
  });

  it("does not allow Management feedback access to approve AI or documents", () => {
    const { result } = renderHook(useTrade, { wrapper: TradeProvider });
    act(() => result.current.setRole("Management"));
    act(() => {
      result.current.logAi("Ask Data", "Approved", "Blocked approval");
      result.current.logAi("Document Reader", "Approved", "Blocked document");
      result.current.logAi("Document Reader", "Useful", "Invalid document feedback");
    });
    expect(result.current.aiAudit).toHaveLength(0);
    expect(canAct("Management", "ai.decide")).toBe(false);
    expect(canAct("Management", "ship")).toBe(false);
  });
});