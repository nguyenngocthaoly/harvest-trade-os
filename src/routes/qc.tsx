import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTrade } from "@/lib/store";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { StatusBadge } from "@/components/trade/status-badge";
import { TODAY } from "@/lib/data";
import type { Grade } from "@/lib/rules";
import { meta, notify } from "@/lib/ui";

export const Route = createFileRoute("/qc")({
  head: () => meta("QC Inspection", "Inspect lots and record grade results."),
  component: QcPage,
});

function QcPage() {
  const s = useTrade();
  const { t } = s;
  const [sel, setSel] = useState(s.lots[0]?.id ?? "");
  const [f, setF] = useState({ moisture: "", defects: "", foreign: "", grade: "A" as Grade, failed: false, notes: "" });
  const lot = s.lots.find((l) => l.id === sel);
  return (
    <div>
      <PageHeader title={t("QC Inspection")} sub="Grade A → Passed · B (−5%) / C (−12%) → Downgraded" />
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Panel title={t("Lots")}><ul className="max-h-[600px] divide-y overflow-y-auto">{s.lots.map((l) => (
          <li key={l.id}><button type="button" onClick={() => setSel(l.id)} className={`flex w-full items-center justify-between px-3 py-1.5 text-left ${sel === l.id ? "bg-muted" : "hover:bg-muted/50"}`}><span>{l.code} <span className="text-xs text-muted-foreground">{l.qtyMT} MT</span></span><StatusBadge status={l.status} /></button></li>))}</ul></Panel>
        {lot ? <Panel title={`${lot.code} · ${s.suppliers.find((x) => x.id === lot.supplierId)?.name}`}>
          <div className="space-y-3 p-3">
            <div className="flex items-center gap-2"><StatusBadge status={lot.status} /><span className="text-xs text-muted-foreground">{lot.warehouse}</span></div>
            {lot.qc && <p className="text-xs">Last result: moisture {lot.qc.moisture}%, defects {lot.qc.defects}%, foreign {lot.qc.foreign}%, grade {lot.qc.grade}. {lot.qc.notes}</p>}
            {lot.status === "Ready" && <Button size="sm" permission="qc" onClick={() => notify(s.startInspection(lot.id), `${lot.code} → Inspecting`)}>{t("Start inspection")}</Button>}
            {lot.status === "Inspecting" && <form className="grid max-w-md grid-cols-2 gap-2" onSubmit={(e) => { e.preventDefault();
              notify(s.recordQc(lot.id, { moisture: +f.moisture, defects: +f.defects, foreign: +f.foreign, grade: f.grade, notes: f.notes, inspector: s.role, date: TODAY }, f.failed), t("Record result")); }}>
              {(["moisture", "defects", "foreign"] as const).map((k) => <label key={k} className="text-xs">{t(k === "moisture" ? "Moisture" : k === "defects" ? "Defects" : "Foreign matter")} %<Input required type="number" step="0.1" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
              <label className="text-xs">{t("Grade")}<select className="block h-9 w-full rounded-md border bg-background px-2" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value as Grade })}><option>A</option><option>B</option><option>C</option></select></label>
              <label className="col-span-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={f.failed} onChange={(e) => setF({ ...f, failed: e.target.checked })} />{t("Failed")}</label>
              <label className="col-span-2 text-xs">{t("Notes")}<Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
              <Button type="submit" size="sm" permission="qc" className="col-span-2">{t("Record result")}</Button>
            </form>}
          </div></Panel> : <Panel><p className="p-3">{t("Select a lot")}</p></Panel>}
      </div>
    </div>
  );
}
