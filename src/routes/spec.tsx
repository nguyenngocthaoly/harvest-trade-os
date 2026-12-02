import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { Mermaid } from "@/components/trade/mermaid";
import { meta, TD, TH } from "@/lib/ui";

export const Route = createFileRoute("/spec")({
  head: () => meta("Spec", "Data model, state machines and business rules of TechCoop Trade OS."),
  component: Spec,
});

const OBJECTS: { name: string; fields: [string, string, string][] }[] = [
  { name: "Supplier", fields: [["id", "string", "S1…"], ["name", "string", "Cooperative name"], ["province", "string", ""], ["commodity", "Commodity", "Cashew | Coffee | Durian | Pepper"], ["score", "number", "0–100"], ["otif", "number", "On-time in-full %"], ["creditLimitVnd", "number", "Advance credit line"]] },
  { name: "Buyer", fields: [["id", "string", ""], ["name", "string", ""], ["country", "string", "ISO code"], ["market", "enum", "Export | Domestic"]] },
  { name: "Deal (sales contract)", fields: [["id / code", "string", "DL-xxxx"], ["buyerId", "→ Buyer", ""], ["commodity", "Commodity", ""], ["spec", "string", "Quality spec"], ["qtyMT", "number", "Tonnes"], ["priceUsdPerMT", "number", ""], ["incoterm", "string", "FOB, CIF…"], ["port", "string", ""], ["deliveryDate", "date", ""], ["status", "DealStatus", "see state diagram"], ["activity", "Activity[]", "Audit trail"]] },
  { name: "PurchaseContract", fields: [["id / code", "string", "PC-xxxx"], ["dealId", "→ Deal", ""], ["supplierId", "→ Supplier", ""], ["qtyMT", "number", ""], ["priceVndPerKg", "number", ""]] },
  { name: "Lot", fields: [["id / code", "string", "LT-xxxx"], ["dealId", "→ Deal", ""], ["supplierId", "→ Supplier", ""], ["qtyMT", "number", ""], ["basePriceVndPerKg", "number", ""], ["grade", "A | B | C", ""], ["status", "LotStatus", ""], ["claimsVnd", "number", "Quality claims"], ["warehouse", "string", ""], ["qc", "QcResult?", "moisture, defects, foreign, grade, notes, inspector, date"]] },
  { name: "Shipment", fields: [["id / code", "string", "SH-xxxx"], ["dealId", "→ Deal", ""], ["stage", "ShipStage", ""], ["lotIds", "→ Lot[]", ""], ["blQtyMT", "number", "Quantity on B/L"], ["vessel / container / eta", "string", ""], ["docs", "CI, PL, PHYTO, CO, BL → boolean", "Checklist"], ["invoiced", "boolean", ""]] },
  { name: "Advance", fields: [["id / code", "string", "ADV-xxx"], ["supplierId", "→ Supplier", ""], ["dealId", "→ Deal", ""], ["amountVnd", "number", ""], ["status", "AdvanceStatus", ""], ["requestedAt / dueDate", "date", ""], ["purpose", "string", ""]] },
  { name: "AiAuditEntry", fields: [["id", "number", ""], ["ts", "datetime", ""], ["feature", "enum", "Document Reader | Ask Data"], ["decision", "enum", "Approved | Edited & approved | Rejected | Useful | Not useful"], ["role", "Role", "Who decided"], ["summary", "string", ""]] },
];

const DIAGRAMS: [string, string][] = [
  ["Deal", `stateDiagram-v2
  [*] --> Draft
  Draft --> Contracted
  Contracted --> Sourcing
  Sourcing --> In_execution
  In_execution --> Delivered
  Delivered --> Settled
  Settled --> [*]`],
  ["Lot", `stateDiagram-v2
  [*] --> Ready
  Ready --> Inspecting
  Inspecting --> Passed: grade A
  Inspecting --> Downgraded: grade B / C
  Inspecting --> Failed
  Passed --> Shipped
  Downgraded --> Shipped
  Failed --> [*]
  Shipped --> [*]`],
  ["Advance", `stateDiagram-v2
  [*] --> Requested
  Requested --> Approved: within credit limit
  Approved --> Disbursed
  Disbursed --> Recovered
  Disbursed --> Overdue
  Overdue --> Recovered
  Recovered --> [*]`],
  ["Shipment", `stateDiagram-v2
  [*] --> Booking
  Booking --> Stuffing
  Stuffing --> In_transit
  In_transit --> Arrived
  Arrived --> Delivered
  Delivered --> [*]`],
];

const RULES: { title: string; g: string; w: string; t: string }[] = [
  { title: "Credit limit", g: "a supplier with credit limit L and reserved and outstanding advances U (Requested, Approved, Disbursed, Overdue), excluding the request being approved", w: "an advance of amount A is requested or approved and A > L − U", t: "the action is blocked with \"Exceeds available credit limit\"" },
  { title: "Positive advance", g: "any supplier", w: "an advance of amount ≤ 0 is requested", t: "it is rejected with \"Amount must be positive\"" },
  { title: "Shipment eligibility", g: "a lot with status other than Passed or Downgraded", w: "Ops adds it to a shipment", t: "it is blocked; Passed/Downgraded lots join and become Shipped" },
  { title: "Same deal", g: "a lot and a shipment of different deals", w: "the lot is added to the shipment", t: "it is blocked with \"Lot belongs to another deal\"" },
  { title: "Downgrade pricing", g: "a lot with base price P", w: "QC grades it B or C", t: "its unit price is P × 0.95 (B) or P × 0.88 (C); grade A keeps P" },
  { title: "Failed lot value", g: "a lot with status Failed", w: "its value is computed", t: "the value is 0" },
  { title: "Supplier payment", g: "Passed, Downgraded or Shipped lots, disbursed/overdue advances and eligible-lot claims for a supplier on a deal", w: "settlement is computed", t: "payment = lot value − advances − claims; negative payment is shown as Supplier owes" },
  { title: "Deal cost", g: "inspected and uninspected lots on a deal", w: "cost and margin are computed", t: "cost = inspected lot value after grade discounts (Failed = 0) + uninspected quantities at purchase contract prices + claims" },
  { title: "B/L tolerance", g: "a shipment with lot total T and B/L quantity Q", w: "Finance invoices it and |Q − T| / T > 0.5%", t: "invoicing is blocked" },
  { title: "Forward-only status", g: "a deal, lot or advance", w: "a status change skips a step or goes backwards", t: "it is rejected as an invalid transition" },
  { title: "Role permissions", g: "a role (Sales, Sourcing, Credit, QC, Ops, Finance)", w: "the user acts outside their permission", t: "the control is disabled; Management is read-only except for Ask Data feedback; disabled action tooltips list allowed roles" },
  { title: "AI proposals", g: "an AI Document Reader result", w: "a user approves, edits or rejects it", t: "nothing changes until approval, and the decision is written to the AI audit log" },
  { title: "Ask Data feedback", g: "an Ask Data answer and any role, including Management", w: "the user marks it Useful or Not useful", t: "the rating, role, question, answer and time are written to the AI audit log without changing trade data" },
  { title: "Document qty flag", g: "an uploaded B/L or Packing List with quantity Q", w: "|Q − lot total| / lot total > 0.5%", t: "a red mismatch flag is shown; only BL approval updates B/L quantity and can block invoicing, while PL approval only ticks PL" },
];

function Spec() {
  return (
    <div className="space-y-4">
      <PageHeader title="Spec" sub="Data model, state machines and business rules" />
      <Panel title="Objects & fields">
        <div className="grid gap-3 p-3 md:grid-cols-2">
          {OBJECTS.map((o) => (
            <div key={o.name} className="rounded-md border">
              <h3 className="border-b bg-muted px-3 py-1.5 text-xs font-semibold">{o.name}</h3>
              <table className="w-full text-xs"><thead><tr><th className={TH}>Field</th><th className={TH}>Type</th><th className={TH}>Notes</th></tr></thead>
                <tbody>{o.fields.map(([f, ty, n]) => <tr key={f} className="border-t"><td className={`${TD} font-mono`}>{f}</td><td className={TD}>{ty}</td><td className="px-3 py-1.5 text-muted-foreground">{n}</td></tr>)}</tbody></table>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="State diagrams (Mermaid)">
        <div className="grid gap-3 p-3 md:grid-cols-2">
          {DIAGRAMS.map(([n, c]) => <div key={n} data-testid="diagram" className="rounded-md border p-2"><h3 className="mb-1 text-xs font-semibold">{n}</h3><Mermaid chart={c} /></div>)}
        </div>
      </Panel>
      <Panel title="Business rules (Given / When / Then)">
        <ol className="divide-y">
          {RULES.map((r, i) => (
            <li key={r.title} className="px-3 py-2 text-sm">
              <div className="mb-1 text-xs font-semibold">{i + 1}. {r.title}</div>
              <p><b className="text-primary">Given</b> {r.g}</p><p><b className="text-primary">When</b> {r.w}</p><p><b className="text-primary">Then</b> {r.t}</p>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
