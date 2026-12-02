// Simulated AI (no LLM). Deterministic, pure helpers so proposals are testable.
import { FX_VND_PER_USD, type Commodity, type Deal, type Lot, type PurchaseContract, type Shipment } from "./data";
import { dealCostVnd } from "./finance";
import { blVariance, BL_TOLERANCE } from "./rules";

export type AiDocType = "BL" | "PL";
export interface DocProposal { docType: AiDocType; docNo: string; vessel: string; container: string; qtyMT: number; confidence: number }

/** Pretend-OCR: reads hints from the file name (e.g. "BL_23.2MT.pdf"), else falls back to the shipment record. */
export function extractDocument(fileName: string, sh: Shipment): DocProposal {
  const n = fileName.toUpperCase();
  const docType: AiDocType = /PL|PACK/.test(n) && !/BL|B-L|LADING/.test(n) ? "PL" : "BL";
  const m = n.match(/(\d+(?:[.,]\d+)?)\s*MT/);
  const qtyMT = m?.[1] ? parseFloat(m[1].replace(",", ".")) : sh.blQtyMT;
  return { docType, docNo: `${docType === "BL" ? "MAEU" : "PL"}-${sh.code.replace(/\D/g, "")}`, vessel: sh.vessel, container: sh.container, qtyMT, confidence: m ? 0.97 : 0.82 };
}

export function documentQuantityPatch(p: DocProposal): Partial<Pick<Shipment, "blQtyMT">> {
  return p.docType === "BL" ? { blQtyMT: p.qtyMT } : {};
}

export function qtyFlag(docQtyMT: number, lotTotalMT: number) {
  const variance = blVariance(docQtyMT, lotTotalMT);
  return { variance, mismatch: variance > BL_TOLERANCE };
}

export type Metric = "margin" | "revenue" | "volume";
export interface Parsed { metric: Metric; commodity: Commodity | null; thisMonth: boolean }
const strip = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

export function parseQuestion(q: string): Parsed {
  const s = strip(q);
  const metric: Metric = /doanh thu|revenue|sales/.test(s) ? "revenue" : /san luong|khoi luong|volume|tan|\bmt\b/.test(s) ? "volume" : "margin";
  const commodity: Commodity | null = /dieu|cashew/.test(s) ? "Cashew" : /ca phe|coffee/.test(s) ? "Coffee" : /sau rieng|durian/.test(s) ? "Durian" : /tieu|pepper/.test(s) ? "Pepper" : null;
  return { metric, commodity, thisMonth: /thang nay|this month/.test(s) };
}

export interface Answer { parsed: Parsed; rows: { label: string; value: number }[]; total: number; sql: string }
export function answerQuestion(q: string, deals: Deal[], pcs: PurchaseContract[], today: string, lots: Lot[]): Answer {
  const parsed = parseQuestion(q);
  const month = today.slice(0, 7);
  const ds = deals.filter((d) => d.status !== "Draft" && (!parsed.commodity || d.commodity === parsed.commodity) && (!parsed.thisMonth || d.deliveryDate.startsWith(month)));
  const calc = (d: Deal) => {
    const rev = d.qtyMT * d.priceUsdPerMT * FX_VND_PER_USD;
    const cost = dealCostVnd(d, pcs, lots);
    return { rev, cost };
  };
  const rows = ds.map((d) => { const { rev, cost } = calc(d); return { label: d.code, value: parsed.metric === "revenue" ? rev : parsed.metric === "volume" ? d.qtyMT : rev ? ((rev - cost) / rev) * 100 : 0 }; });
  const sums = ds.reduce((a, d) => { const c = calc(d); return { rev: a.rev + c.rev, cost: a.cost + c.cost, qty: a.qty + d.qtyMT }; }, { rev: 0, cost: 0, qty: 0 });
  const total = parsed.metric === "revenue" ? sums.rev : parsed.metric === "volume" ? sums.qty : sums.rev ? ((sums.rev - sums.cost) / sums.rev) * 100 : 0;
  const where = [`d.status <> 'Draft'`, parsed.commodity && `d.commodity = '${parsed.commodity}'`, parsed.thisMonth && `to_char(d.delivery_date, 'YYYY-MM') = '${month}'`].filter(Boolean).join("\n  AND ");
  const sel = parsed.metric === "volume" ? "SUM(d.qty_mt) AS volume_mt"
    : parsed.metric === "revenue" ? `SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}) AS revenue_vnd`
    : `100.0 * (SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}) - SUM(COALESCE(lc.cost_vnd, pc.cost_vnd, 0)))\n       / NULLIF(SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}), 0) AS margin_pct`;
  const join = parsed.metric === "margin" ? `
LEFT JOIN (
  SELECT l.deal_id, SUM(
    CASE WHEN l.status = 'Failed' THEN 0
         WHEN l.status IN ('Ready', 'Inspecting') THEN l.qty_mt * 1000 * COALESCE(cp.price_vnd_per_kg, l.base_price_vnd_per_kg)
         ELSE ROUND(l.qty_mt * 1000 * l.base_price_vnd_per_kg *
              CASE l.grade WHEN 'B' THEN 0.95 WHEN 'C' THEN 0.88 ELSE 1 END)
    END + l.claims_vnd) AS cost_vnd
  FROM lots l
  LEFT JOIN (SELECT deal_id, supplier_id,
    SUM(qty_mt * price_vnd_per_kg) / NULLIF(SUM(qty_mt), 0) AS price_vnd_per_kg
    FROM purchase_contracts GROUP BY deal_id, supplier_id) cp
    ON cp.deal_id = l.deal_id AND cp.supplier_id = l.supplier_id
  GROUP BY l.deal_id
) lc ON lc.deal_id = d.id
LEFT JOIN (SELECT deal_id, SUM(qty_mt * 1000 * price_vnd_per_kg) AS cost_vnd
           FROM purchase_contracts GROUP BY deal_id) pc ON pc.deal_id = d.id` : "";
  const sql = `-- read-only\nSELECT d.code, ${sel}\nFROM deals d${join}\nWHERE ${where}\nGROUP BY ROLLUP (d.code);`;
  return { parsed, rows, total, sql };
}
