import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTrade } from "@/lib/store";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel } from "@/components/trade/page-header";
import { DOC_KEYS, SHIP_STAGES } from "@/lib/data";
import { blVariance, canInvoice, canJoinShipment } from "@/lib/rules";
import { meta, notify } from "@/lib/ui";
import { DocumentReader } from "@/components/ai/document-reader";

export const Route = createFileRoute("/logistics")({
  head: () => meta("Logistics", "Shipment kanban and export document checklist."),
  component: Logistics,
});

function Logistics() {
  const s = useTrade();
  const { t } = s;
  const [sel, setSel] = useState(s.shipments[0]?.id ?? "");
  const sh = s.shipments.find((x) => x.id === sel);
  const ops = s.can("ship");
  return (
    <div>
      <PageHeader title={t("Logistics")} />
      <div className="grid grid-cols-5 gap-2">{SHIP_STAGES.map((st, i) => (
        <div key={st} className="rounded-md bg-muted p-2"><h3 className="mb-2 text-[11px] font-semibold uppercase text-muted-foreground">{t(st)}</h3>
          {s.shipments.filter((x) => x.stage === st).map((x) => { const done = DOC_KEYS.filter((k) => x.docs[k]).length; return (
            <div key={x.id} onClick={() => setSel(x.id)} className={`mb-2 cursor-pointer rounded border bg-card p-2 ${sel === x.id ? "ring-2 ring-primary" : ""}`}>
              <div className="font-medium">{x.code}</div><div className="text-xs text-muted-foreground">{x.vessel} · ETA {x.eta}</div><div className="text-xs">{t("Documents")} {done}/5</div>
              <div className="mt-1 flex gap-1">
                <Button size="sm" variant="ghost" className="h-6 px-2" permission="ship" disabled={i === 0} onClick={(e) => { e.stopPropagation(); const stage = SHIP_STAGES[i - 1]; if (stage) s.moveShipment(x.id, stage); }}>←</Button>
                <Button size="sm" variant="ghost" className="h-6 px-2" permission="ship" disabled={i === SHIP_STAGES.length - 1} onClick={(e) => { e.stopPropagation(); const stage = SHIP_STAGES[i + 1]; if (stage) s.moveShipment(x.id, stage); }}>→</Button>
              </div></div>); })}
        </div>))}</div>
      {sh && (() => { const tot = s.shipmentLotTotal(sh); const eligible = s.lots.filter((l) => l.dealId === sh.dealId && canJoinShipment(l.status)); return (
        <Panel title={`${t("Shipment")} ${sh.code}`} className="mt-4"><div className="grid gap-4 p-3 md:grid-cols-3">
          <div><h4 className="mb-1 text-xs font-semibold">{t("Documents")}</h4>{DOC_KEYS.map((k) => <label key={k} className="flex items-center gap-2"><input type="checkbox" disabled={!ops} checked={sh.docs[k]} onChange={() => s.toggleDoc(sh.id, k)} />{k === "PHYTO" ? "Phyto" : k === "CO" ? "C/O" : k === "BL" ? "B/L" : k}</label>)}<div className="mt-2"><DocumentReader sh={sh} lotTotal={tot} /></div></div>
          <div className="space-y-2"><h4 className="text-xs font-semibold">{t("Lots")}: {sh.lotIds.map((id) => s.lots.find((l) => l.id === id)?.code).join(", ") || "—"}</h4>
            {eligible.map((l) => <Button key={l.id} size="sm" variant="outline" permission="ship" className="mr-1" onClick={() => notify(s.addLotToShipment(sh.id, l.id), `${l.code} → ${sh.code}`)}>{t("Add lot")} {l.code} ({l.status})</Button>)}
            {eligible.length === 0 && <p className="text-xs text-muted-foreground">No Passed/Downgraded lots available</p>}</div>
          <div className="space-y-2"><label className="text-xs">{t("B/L qty")} (MT)<Input type="number" step="0.01" disabled={!ops} value={sh.blQtyMT} onChange={(e) => s.updateShipment(sh.id, { blQtyMT: +e.target.value })} /></label>
            <p className="num text-xs">{t("Lot total")}: {tot} MT · {t("Variance")}: {tot ? (blVariance(sh.blQtyMT, tot) * 100).toFixed(2) : "—"}%</p>
            {sh.invoiced ? <p className="text-success">{t("Invoiced")}</p> : <Button size="sm" permission="invoice" variant={canInvoice(sh.blQtyMT, tot) ? "default" : "destructive"} onClick={() => notify(s.invoice(sh.id), `${sh.code} ${t("Invoiced")}`)}>{t("Invoice")}</Button>}</div>
        </div></Panel>); })()}
    </div>
  );
}
