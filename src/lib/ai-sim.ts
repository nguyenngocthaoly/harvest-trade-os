// Simulated AI (no LLM). Deterministic, pure helpers so proposals are testable.
import { FX_VND_PER_USD, type Commodity, type Deal, type PurchaseContract, type Shipment } from "./data";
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
export function answerQuestion(q: string, deals: Deal[], pcs: PurchaseContract[], today: string): Answer {
  const parsed = parseQuestion(q);
  const month = today.slice(0, 7);
  const ds = deals.filter((d) => d.status !== "Draft" && (!parsed.commodity || d.commodity === parsed.commodity) && (!parsed.thisMonth || d.deliveryDate.startsWith(month)));
  const calc = (d: Deal) => {
    const rev = d.qtyMT * d.priceUsdPerMT * FX_VND_PER_USD;
    const cost = pcs.filter((p) => p.dealId === d.id).reduce((a, p) => a + p.qtyMT * 1000 * p.priceVndPerKg, 0);
    return { rev, cost };
  };
  const rows = ds.map((d) => { const { rev, cost } = calc(d); return { label: d.code, value: parsed.metric === "revenue" ? rev : parsed.metric === "volume" ? d.qtyMT : rev ? ((rev - cost) / rev) * 100 : 0 }; });
  const sums = ds.reduce((a, d) => { const c = calc(d); return { rev: a.rev + c.rev, cost: a.cost + c.cost, qty: a.qty + d.qtyMT }; }, { rev: 0, cost: 0, qty: 0 });
  const total = parsed.metric === "revenue" ? sums.rev : parsed.metric === "volume" ? sums.qty : sums.rev ? ((sums.rev - sums.cost) / sums.rev) * 100 : 0;
  const where = [`d.status <> 'Draft'`, parsed.commodity && `d.commodity = '${parsed.commodity}'`, parsed.thisMonth && `to_char(d.delivery_date, 'YYYY-MM') = '${month}'`].filter(Boolean).join("\n  AND ");
  const sel = parsed.metric === "volume" ? "SUM(d.qty_mt) AS volume_mt"
    : parsed.metric === "revenue" ? `SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}) AS revenue_vnd`
    : `100.0 * (SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}) - SUM(pc.cost_vnd))\n       / NULLIF(SUM(d.qty_mt * d.price_usd_per_mt * ${FX_VND_PER_USD}), 0) AS margin_pct`;
  const join = parsed.metric === "margin" ? `\nLEFT JOIN (SELECT deal_id, SUM(qty_mt * 1000 * price_vnd_per_kg) AS cost_vnd\n           FROM purchase_contracts GROUP BY deal_id) pc ON pc.deal_id = d.id` : "";
  const sql = `-- read-only\nSELECT d.code, ${sel}\nFROM deals d${join}\nWHERE ${where}\nGROUP BY ROLLUP (d.code);`;
  return { parsed, rows, total, sql };
}
