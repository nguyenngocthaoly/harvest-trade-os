import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, ClipboardCheck, Wallet } from "lucide-react";
import { useTrade } from "@/lib/store";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/trade/status-badge";
import { TODAY } from "@/lib/data";
import type { Grade } from "@/lib/rules";
import { meta, notify } from "@/lib/ui";

export const Route = createFileRoute("/field")({
  head: () => meta("Hiện trường", "Màn hình di động cho nhân viên hiện trường: lô hàng, kiểm định, tạm ứng."),
  component: Field,
});

const STATUS_VI: Record<string, string> = { Ready: "Sẵn sàng", Inspecting: "Đang kiểm định", Passed: "Đạt", Downgraded: "Hạ hạng", Failed: "Không đạt", Shipped: "Đã xuất", Approved: "Đã duyệt", Disbursed: "Đã giải ngân", Overdue: "Quá hạn", Requested: "Chờ duyệt", Recovered: "Đã thu hồi" };
const vnd = (v: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(v);
type Tab = "lot" | "qc" | "adv";

function Field() {
  const [tab, setTab] = useState<Tab>("lot");
  const tabs: [Tab, string, typeof Camera][] = [["lot", "Lô hàng", Camera], ["qc", "Kiểm định", ClipboardCheck], ["adv", "Tạm ứng", Wallet]];
  return (
    <div className="mx-auto max-w-md pb-20" lang="vi">
      <h1 className="mb-3 text-lg font-semibold">Hiện trường</h1>
      {tab === "lot" ? <Lots /> : tab === "qc" ? <Qc /> : <Advances />}
      <nav aria-label="Hiện trường" className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-md grid-cols-3 border-t bg-background">
        {tabs.map(([k, label, I]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`flex flex-col items-center gap-0.5 py-2 text-xs ${tab === k ? "text-primary" : "text-muted-foreground"}`}><I className="size-5" />{label}</button>
        ))}
      </nav>
    </div>
  );
}

function Lots() {
  const s = useTrade();
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const lots = s.lots.filter((l) => l.status === "Ready");
  const ok = s.can("ready");
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Chụp ảnh lô hàng và xác nhận sẵn sàng để kiểm định.</p>
      {lots.length === 0 && <p className="text-sm">Không có lô chờ xác nhận.</p>}
      {lots.map((l) => {
        const ps = photos[l.id] ?? [];
        return (
          <div key={l.id} data-testid="field-lot" className="rounded-lg border bg-card p-3">
            <div className="flex items-center justify-between"><b>{l.code}</b><span className="text-xs">{l.qtyMT} tấn</span></div>
            <p className="text-xs text-muted-foreground">{s.suppliers.find((x) => x.id === l.supplierId)?.name} · {l.warehouse}</p>
            {l.photos ? (
              <><p className="mt-2 text-sm text-success">✓ Đã xác nhận sẵn sàng ({l.photos.length} ảnh)</p><div className="mt-1 flex gap-1">{l.photos.map((u) => <img key={u} src={u} alt={`Ảnh ${l.code}`} className="size-14 rounded object-cover" />)}</div></>
            ) : (
              <div className="mt-2 space-y-2">
                <label className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed text-sm">
                  <Camera className="size-4" />Chụp / chọn ảnh ({ps.length})
                  <input type="file" accept="image/*" capture="environment" multiple className="hidden" aria-label={`Ảnh ${l.code}`} disabled={!ok}
                    onChange={(e) => { const fs = Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)); setPhotos((p) => ({ ...p, [l.id]: [...ps, ...fs] })); e.target.value = ""; }} />
                </label>
                {ps.length > 0 && <div className="flex gap-1">{ps.map((u) => <img key={u} src={u} alt="" className="size-14 rounded object-cover" />)}</div>}
                <Button className="h-11 w-full" permission="ready" disabled={ps.length === 0} onClick={() => notify(s.confirmReady(l.id, ps), `${l.code}: đã xác nhận sẵn sàng`)}>Xác nhận Sẵn sàng</Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Qc() {
  const s = useTrade();
  const lots = s.lots.filter((l) => l.status === "Ready" || l.status === "Inspecting");
  const [sel, setSel] = useState(lots[0]?.id ?? "");
  const [f, setF] = useState({ moisture: "", defects: "", foreign: "", grade: "A" as Grade, failed: false, notes: "" });
  const lot = s.lots.find((l) => l.id === sel);
  const can = s.can("qc");
  return (
    <div className="space-y-3">
      <label className="block text-sm">Chọn lô<select className="mt-1 block h-11 w-full rounded-md border bg-background px-2" value={sel} onChange={(e) => setSel(e.target.value)}>
        {lots.map((l) => <option key={l.id} value={l.id}>{l.code} · {STATUS_VI[l.status]}</option>)}</select></label>
      {lot && <div className="flex items-center gap-2"><StatusBadge status={lot.status} /><span className="text-xs text-muted-foreground">{lot.qtyMT} tấn · {lot.warehouse}</span></div>}
      {lot?.status === "Ready" && <Button className="h-11 w-full" permission="qc" onClick={() => notify(s.startInspection(lot.id), `${lot.code}: bắt đầu kiểm định`)}>Bắt đầu kiểm định</Button>}
      {lot?.status === "Inspecting" && (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault();
          if (notify(s.recordQc(lot.id, { moisture: +f.moisture, defects: +f.defects, foreign: +f.foreign, grade: f.grade, notes: f.notes, inspector: s.role, date: TODAY }, f.failed), `${lot.code}: đã ghi kết quả`)) setF({ moisture: "", defects: "", foreign: "", grade: "A", failed: false, notes: "" }); }}>
          {([["moisture", "Độ ẩm %"], ["defects", "Tỷ lệ lỗi %"], ["foreign", "Tạp chất %"]] as const).map(([k, lb]) => <label key={k} className="block text-sm">{lb}<Input required inputMode="decimal" type="number" step="0.1" className="h-11" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
          <div className="text-sm">Hạng<div className="mt-1 grid grid-cols-3 gap-1">{(["A", "B", "C"] as Grade[]).map((g) => <Button permission="qc" key={g} type="button" variant={f.grade === g ? "default" : "outline"} className="h-11" onClick={() => setF({ ...f, grade: g })}>{g}{g === "B" ? " (−5%)" : g === "C" ? " (−12%)" : ""}</Button>)}</div></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={f.failed} onChange={(e) => setF({ ...f, failed: e.target.checked })} />Không đạt</label>
          <label className="block text-sm">Ghi chú<Input className="h-11" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
          <Button type="submit" className="h-11 w-full" permission="qc">Ghi kết quả</Button>
        </form>
      )}
      {!can && <p className="text-xs text-muted-foreground">Chỉ vai trò QC được ghi kết quả.</p>}
    </div>
  );
}

function Advances() {
  const s = useTrade();
  return (
    <div className="space-y-3">
      {s.suppliers.map((sup) => {
        const used = s.supplierUsed(sup.id);
        const mine = s.advances.filter((a) => a.supplierId === sup.id && a.status !== "Recovered");
        return (
          <div key={sup.id} data-testid="field-adv" className="rounded-lg border bg-card p-3">
            <b className="text-sm">{sup.name}</b>
            <div className="mt-1 h-2 overflow-hidden rounded bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (used / sup.creditLimitVnd) * 100)}%` }} /></div>
            <dl className="num mt-1 grid grid-cols-3 text-xs"><div><dt className="text-muted-foreground">Hạn mức</dt><dd>{vnd(sup.creditLimitVnd)}</dd></div><div><dt className="text-muted-foreground">Đã dùng</dt><dd>{vnd(used)}</dd></div><div><dt className="text-muted-foreground">Còn lại</dt><dd className="font-semibold">{vnd(sup.creditLimitVnd - used)}<div className="font-normal text-muted-foreground">Chờ duyệt: {vnd(s.supplierPending(sup.id))}</div></dd></div></dl>
            {mine.map((a) => <p key={a.id} className={`mt-1 text-xs ${a.status === "Overdue" ? "text-destructive" : ""}`}>{a.code} · {vnd(a.amountVnd)} · {STATUS_VI[a.status]} · hạn {a.dueDate}</p>)}
          </div>
        );
      })}
    </div>
  );
}
