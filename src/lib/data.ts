import type { AdvanceStatus, DealStatus, Grade, LotStatus } from "./rules";

export const TODAY = "2026-12-02";
export const FX_VND_PER_USD = 25_400;

export type Commodity = "Cashew" | "Coffee" | "Durian" | "Pepper";
export interface Supplier { id: string; name: string; province: string; commodity: Commodity; score: number; otif: number; creditLimitVnd: number }
export interface Buyer { id: string; name: string; country: string; market: "Export" | "Domestic" }
export interface Activity { ts: string; text: string }
export interface Deal { id: string; code: string; buyerId: string; commodity: Commodity; spec: string; qtyMT: number; priceUsdPerMT: number; incoterm: string; port: string; deliveryDate: string; status: DealStatus; activity: Activity[] }
export interface PurchaseContract { id: string; code: string; dealId: string; supplierId: string; qtyMT: number; priceVndPerKg: number }
export interface QcResult { moisture: number; defects: number; foreign: number; grade: Grade; notes: string; inspector: string; date: string }
export interface Lot { id: string; code: string; dealId: string; supplierId: string; qtyMT: number; basePriceVndPerKg: number; grade: Grade; status: LotStatus; claimsVnd: number; warehouse: string; qc?: QcResult; photos?: string[] }
export type ShipStage = "Booking" | "Stuffing" | "In transit" | "Arrived" | "Delivered";
export const SHIP_STAGES: ShipStage[] = ["Booking", "Stuffing", "In transit", "Arrived", "Delivered"];
export type DocKey = "CI" | "PL" | "PHYTO" | "CO" | "BL";
export const DOC_KEYS: DocKey[] = ["CI", "PL", "PHYTO", "CO", "BL"];
export interface Shipment { id: string; code: string; dealId: string; stage: ShipStage; lotIds: string[]; blQtyMT: number; vessel: string; container: string; eta: string; docs: Record<DocKey, boolean>; invoiced: boolean }
export interface Advance { id: string; code: string; supplierId: string; dealId: string; amountVnd: number; status: AdvanceStatus; requestedAt: string; dueDate: string; purpose: string }

export const suppliers: Supplier[] = [
  { id: "S1", name: "HTX Điều Bình Phước", province: "Bình Phước", commodity: "Cashew", score: 88, otif: 94, creditLimitVnd: 2_500_000_000 },
  { id: "S2", name: "HTX Nông nghiệp Đồng Xoài", province: "Bình Phước", commodity: "Cashew", score: 76, otif: 86, creditLimitVnd: 1_500_000_000 },
  { id: "S3", name: "HTX Cà phê Ea Kmát", province: "Đắk Lắk", commodity: "Coffee", score: 64, otif: 72, creditLimitVnd: 1_200_000_000 },
  { id: "S4", name: "HTX Cà phê Cư M'gar", province: "Đắk Lắk", commodity: "Coffee", score: 82, otif: 91, creditLimitVnd: 2_000_000_000 },
  { id: "S5", name: "HTX Sầu riêng Cai Lậy", province: "Tiền Giang", commodity: "Durian", score: 79, otif: 88, creditLimitVnd: 1_800_000_000 },
  { id: "S6", name: "HTX Sầu riêng Krông Pắc", province: "Đắk Lắk", commodity: "Durian", score: 71, otif: 80, creditLimitVnd: 1_000_000_000 },
  { id: "S7", name: "HTX Cà phê Bảo Lộc", province: "Lâm Đồng", commodity: "Coffee", score: 90, otif: 96, creditLimitVnd: 2_200_000_000 },
  { id: "S8", name: "HTX Hồ tiêu Chư Sê", province: "Gia Lai", commodity: "Pepper", score: 68, otif: 78, creditLimitVnd: 800_000_000 },
];

export const buyers: Buyer[] = [
  { id: "B1", name: "Hanseatic Nuts GmbH", country: "DE", market: "Export" },
  { id: "B2", name: "Pacific Roasters Co.", country: "US", market: "Export" },
  { id: "B3", name: "Saigon Food JSC", country: "VN", market: "Domestic" },
  { id: "B4", name: "Golden Orchard Trading", country: "CN", market: "Export" },
  { id: "B5", name: "Kyoto Fine Foods KK", country: "JP", market: "Export" },
];

const act = (...items: [string, string][]): Activity[] => items.map(([ts, text]) => ({ ts, text }));

export const deals: Deal[] = [
  { id: "D1", code: "DL-2611", buyerId: "B1", commodity: "Cashew", spec: "W320 WW, moisture ≤5%", qtyMT: 40, priceUsdPerMT: 7200, incoterm: "FOB", port: "Cát Lái", deliveryDate: "2026-12-20", status: "In execution", activity: act(["2026-10-05", "Sales contract SC-2611 signed"], ["2026-10-12", "PCs issued to S1, S2"], ["2026-11-20", "Lot LT-1103 downgraded to grade B"]) },
  { id: "D2", code: "DL-2612", buyerId: "B2", commodity: "Coffee", spec: "Robusta G1 S18, moisture ≤12.5%", qtyMT: 60, priceUsdPerMT: 4650, incoterm: "FOB", port: "Cát Lái", deliveryDate: "2027-01-15", status: "Sourcing", activity: act(["2026-11-02", "Contract signed"], ["2026-11-10", "Sourcing started: S3, S4, S7"]) },
  { id: "D3", code: "DL-2613", buyerId: "B4", commodity: "Durian", spec: "Ri6 frozen whole, grade A", qtyMT: 24, priceUsdPerMT: 3900, incoterm: "CIF", port: "Hữu Nghị (Lạng Sơn)", deliveryDate: "2026-12-08", status: "In execution", activity: act(["2026-11-01", "Contract signed"], ["2026-11-28", "Container stuffed, B/L issued 23.2 MT"]) },
  { id: "D4", code: "DL-2614", buyerId: "B3", commodity: "Coffee", spec: "Robusta G2 S16", qtyMT: 30, priceUsdPerMT: 4400, incoterm: "DAP", port: "Bình Dương WH", deliveryDate: "2026-11-25", status: "Delivered", activity: act(["2026-10-01", "Contract signed"], ["2026-11-24", "Delivered to buyer warehouse"]) },
  { id: "D5", code: "DL-2615", buyerId: "B5", commodity: "Cashew", spec: "W240 WW premium", qtyMT: 20, priceUsdPerMT: 7450, incoterm: "CFR", port: "Cát Lái", deliveryDate: "2027-02-10", status: "Contracted", activity: act(["2026-11-25", "Contract signed"]) },
  { id: "D6", code: "DL-2616", buyerId: "B4", commodity: "Durian", spec: "Monthong fresh", qtyMT: 18, priceUsdPerMT: 4100, incoterm: "CIF", port: "Hữu Nghị (Lạng Sơn)", deliveryDate: "2027-03-01", status: "Draft", activity: act(["2026-11-30", "Draft created"]) },
];

export const purchaseContracts: PurchaseContract[] = [
  { id: "P1", code: "PC-1101", dealId: "D1", supplierId: "S1", qtyMT: 24, priceVndPerKg: 165_000 },
  { id: "P2", code: "PC-1102", dealId: "D1", supplierId: "S2", qtyMT: 16, priceVndPerKg: 163_000 },
  { id: "P3", code: "PC-1201", dealId: "D2", supplierId: "S3", qtyMT: 20, priceVndPerKg: 108_000 },
  { id: "P4", code: "PC-1202", dealId: "D2", supplierId: "S4", qtyMT: 20, priceVndPerKg: 109_000 },
  { id: "P5", code: "PC-1203", dealId: "D2", supplierId: "S7", qtyMT: 20, priceVndPerKg: 110_000 },
  { id: "P6", code: "PC-1301", dealId: "D3", supplierId: "S5", qtyMT: 14, priceVndPerKg: 85_000 },
  { id: "P7", code: "PC-1302", dealId: "D3", supplierId: "S6", qtyMT: 10, priceVndPerKg: 84_000 },
  { id: "P8", code: "PC-1401", dealId: "D4", supplierId: "S4", qtyMT: 30, priceVndPerKg: 102_000 },
  { id: "P9", code: "PC-1501", dealId: "D5", supplierId: "S1", qtyMT: 20, priceVndPerKg: 172_000 },
];

const qc = (moisture: number, defects: number, foreign: number, grade: Grade, notes = ""): QcResult => ({ moisture, defects, foreign, grade, notes, inspector: "N. T. Hạnh", date: "2026-11-20" });
type LotSeed = [string, string, string, number, number, Grade, LotStatus, number, string, QcResult?];
const lotSeeds: LotSeed[] = [
  ["LT-1101", "D1", "S1", 12, 165_000, "A", "Shipped", 0, "Bình Phước WH1", qc(4.6, 1.2, 0.1, "A")],
  ["LT-1102", "D1", "S1", 12, 165_000, "A", "Passed", 0, "Bình Phước WH1", qc(4.8, 1.5, 0.1, "A")],
  ["LT-1103", "D1", "S2", 8, 163_000, "B", "Downgraded", 4_000_000, "Đồng Xoài WH", qc(5.4, 4.1, 0.3, "B", "Moisture above spec, 4% broken")],
  ["LT-1104", "D1", "S2", 8, 163_000, "A", "Inspecting", 0, "Đồng Xoài WH"],
  ["LT-1201", "D2", "S3", 10, 108_000, "A", "Ready", 0, "Buôn Ma Thuột WH"],
  ["LT-1202", "D2", "S3", 10, 108_000, "A", "Ready", 0, "Buôn Ma Thuột WH"],
  ["LT-1203", "D2", "S4", 10, 109_000, "A", "Passed", 0, "Cư M'gar WH", qc(12.1, 2.0, 0.2, "A")],
  ["LT-1204", "D2", "S4", 10, 109_000, "A", "Inspecting", 0, "Cư M'gar WH"],
  ["LT-1205", "D2", "S7", 10, 110_000, "A", "Passed", 0, "Bảo Lộc WH", qc(11.8, 1.6, 0.1, "A")],
  ["LT-1206", "D2", "S7", 10, 110_000, "A", "Ready", 0, "Bảo Lộc WH"],
  ["LT-1301", "D3", "S5", 7, 85_000, "A", "Shipped", 0, "Cai Lậy cold store", qc(0, 0.8, 0, "A")],
  ["LT-1302", "D3", "S5", 7, 85_000, "A", "Shipped", 0, "Cai Lậy cold store", qc(0, 1.0, 0, "A")],
  ["LT-1303", "D3", "S6", 10, 84_000, "A", "Shipped", 0, "Krông Pắc cold store", qc(0, 1.4, 0, "A")],
  ["LT-1401", "D4", "S4", 15, 102_000, "A", "Shipped", 0, "Cư M'gar WH", qc(12.4, 2.4, 0.2, "A")],
  ["LT-1402", "D4", "S4", 15, 102_000, "A", "Shipped", 0, "Cư M'gar WH", qc(12.2, 2.2, 0.2, "A")],
  ["LT-1501", "D5", "S1", 10, 172_000, "A", "Ready", 0, "Bình Phước WH2"],
  ["LT-1502", "D5", "S1", 10, 172_000, "A", "Ready", 0, "Bình Phước WH2"],
  ["LT-1207", "D2", "S3", 5, 108_000, "C", "Failed", 0, "Buôn Ma Thuột WH", qc(14.2, 9.5, 1.2, "C", "Mould detected, rejected")],
  ["LT-1105", "D1", "S1", 4, 165_000, "A", "Ready", 0, "Bình Phước WH1"],
  ["LT-1304", "D3", "S6", 3, 84_000, "A", "Ready", 0, "Krông Pắc cold store"],
];
export const lots: Lot[] = lotSeeds.map(([code, dealId, supplierId, qtyMT, base, grade, status, claimsVnd, warehouse, q], i) => ({
  id: `L${i + 1}`, code, dealId, supplierId, qtyMT, basePriceVndPerKg: base, grade, status, claimsVnd, warehouse, ...(q ? { qc: q } : {}),
}));
const lotId = (code: string) => lots.find((l) => l.code === code)?.id ?? "";

const docs = (CI: boolean, PL: boolean, PHYTO: boolean, CO: boolean, BL: boolean) => ({ CI, PL, PHYTO, CO, BL });
export const shipments: Shipment[] = [
  { id: "H1", code: "SH-2611-A", dealId: "D1", stage: "In transit", lotIds: [lotId("LT-1101")], blQtyMT: 12.02, vessel: "MSC Aurora", container: "MSCU 482113-0", eta: "2026-12-28", docs: docs(true, true, true, true, true), invoiced: false },
  { id: "H2", code: "SH-2611-B", dealId: "D1", stage: "Booking", lotIds: [], blQtyMT: 0, vessel: "Maersk Saigon", container: "—", eta: "2027-01-10", docs: docs(false, false, false, false, false), invoiced: false },
  { id: "H3", code: "SH-2613-A", dealId: "D3", stage: "In transit", lotIds: [lotId("LT-1301"), lotId("LT-1302"), lotId("LT-1303")], blQtyMT: 23.2, vessel: "Truck convoy 51C", container: "TGHU 771204-5", eta: "2026-12-06", docs: docs(true, true, true, false, true), invoiced: false },
  { id: "H4", code: "SH-2614-A", dealId: "D4", stage: "Delivered", lotIds: [lotId("LT-1401"), lotId("LT-1402")], blQtyMT: 30.05, vessel: "Domestic truck", container: "—", eta: "2026-11-24", docs: docs(true, true, false, false, true), invoiced: true },
  { id: "H5", code: "SH-2612-A", dealId: "D2", stage: "Stuffing", lotIds: [], blQtyMT: 0, vessel: "ONE Harmony", container: "ONEU 300981-2", eta: "2027-01-12", docs: docs(false, false, false, false, false), invoiced: false },
];

export const advances: Advance[] = [
  { id: "A1", code: "ADV-301", supplierId: "S1", dealId: "D1", amountVnd: 900_000_000, status: "Disbursed", requestedAt: "2026-10-14", dueDate: "2026-12-25", purpose: "Raw cashew purchase" },
  { id: "A2", code: "ADV-302", supplierId: "S2", dealId: "D1", amountVnd: 400_000_000, status: "Disbursed", requestedAt: "2026-10-16", dueDate: "2026-12-20", purpose: "Processing cost" },
  { id: "A3", code: "ADV-303", supplierId: "S3", dealId: "D2", amountVnd: 650_000_000, status: "Overdue", requestedAt: "2026-09-20", dueDate: "2026-11-15", purpose: "Harvest pre-finance" },
  { id: "A4", code: "ADV-304", supplierId: "S4", dealId: "D2", amountVnd: 500_000_000, status: "Approved", requestedAt: "2026-11-18", dueDate: "2027-01-20", purpose: "Drying & sorting" },
  { id: "A5", code: "ADV-305", supplierId: "S7", dealId: "D2", amountVnd: 600_000_000, status: "Requested", requestedAt: "2026-11-29", dueDate: "2027-01-25", purpose: "Harvest pre-finance" },
  { id: "A6", code: "ADV-306", supplierId: "S6", dealId: "D3", amountVnd: 700_000_000, status: "Requested", requestedAt: "2026-11-30", dueDate: "2026-12-30", purpose: "Cold storage" },
  { id: "A7", code: "ADV-307", supplierId: "S4", dealId: "D4", amountVnd: 800_000_000, status: "Recovered", requestedAt: "2026-09-25", dueDate: "2026-11-30", purpose: "Harvest pre-finance" },
  { id: "A8", code: "ADV-308", supplierId: "S5", dealId: "D3", amountVnd: 450_000_000, status: "Disbursed", requestedAt: "2026-11-05", dueDate: "2026-12-15", purpose: "Packing materials" },
];
