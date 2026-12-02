import { useState } from "react";
import { FileScan, Sparkles } from "lucide-react";
import { RoleButton as Button } from "@/components/trade/role-button";
import { Input } from "@/components/ui/input";
import { useTrade } from "@/lib/store";
import { documentQuantityPatch, extractDocument, qtyFlag, type DocProposal } from "@/lib/ai-sim";
import type { Shipment } from "@/lib/data";
import { toast } from "sonner";

export function DocumentReader({ sh, lotTotal }: { sh: Shipment; lotTotal: number }) {
  const s = useTrade();
  const ops = s.can("ship");
  const [file, setFile] = useState("");
  const [orig, setOrig] = useState<DocProposal | null>(null);
  const [p, setP] = useState<DocProposal | null>(null);
  const reset = () => { setOrig(null); setP(null); setFile(""); };
  const flag = p ? qtyFlag(p.qtyMT, lotTotal) : null;
  const edited = !!(p && orig && JSON.stringify(p) !== JSON.stringify(orig));

  const approve = () => {
    if (!p || !ops) return;
    const patch = documentQuantityPatch(p);
    if (p.docType === "BL") s.updateShipment(sh.id, patch);
    if (!sh.docs[p.docType]) s.toggleDoc(sh.id, p.docType);
    s.logAi("Document Reader", edited ? "Edited & approved" : "Approved", `${sh.code} ${p.docType} ${p.docNo}: ${p.qtyMT} MT vs lots ${lotTotal} MT${flag?.mismatch ? " (mismatch)" : ""}`, sh.dealId);
    toast.success(s.t("AI proposal applied")); reset();
  };
  const reject = () => { if (!ops) return; if (p) s.logAi("Document Reader", "Rejected", `${sh.code} ${p.docType} from ${file}`, sh.dealId); reset(); };

  return (
    <div className="space-y-2 rounded-md border border-dashed p-2" data-testid="doc-reader">
      <h4 className="flex items-center gap-1 text-xs font-semibold"><Sparkles className="size-3.5 text-primary" />{s.t("AI Document Reader")}</h4>
      {!p ? (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <FileScan className="size-4" />{s.t("Upload B/L or Packing List")}
          <input type="file" aria-label={s.t("Upload B/L or Packing List")} disabled={!ops} accept=".pdf,.jpg,.png" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const r = extractDocument(f.name, sh); setFile(f.name); setOrig(r); setP(r); e.target.value = ""; }} />
        </label>
      ) : (
        <div className="space-y-1.5 text-xs">
          <p className="text-muted-foreground">{file} · {s.t("AI proposal")} · {Math.round(p.confidence * 100)}%</p>
          <div className="grid grid-cols-2 gap-1.5">
            <label>{s.t("Type")}<select className="block h-7 w-full rounded border bg-background px-1" disabled={!ops} value={p.docType} onChange={(e) => setP({ ...p, docType: e.target.value as DocProposal["docType"] })}><option value="BL">B/L</option><option value="PL">PL</option></select></label>
            <label>{s.t("Doc no.")}<Input disabled={!ops} className="h-7" value={p.docNo} onChange={(e) => setP({ ...p, docNo: e.target.value })} /></label>
            <label>{s.t("Vessel")}<Input disabled={!ops} className="h-7" value={p.vessel} onChange={(e) => setP({ ...p, vessel: e.target.value })} /></label>
            <label>{s.t("Container")}<Input disabled={!ops} className="h-7" value={p.container} onChange={(e) => setP({ ...p, container: e.target.value })} /></label>
            <label className="col-span-2">{s.t("Quantity")} (MT)<Input disabled={!ops} className="h-7" type="number" step="0.01" value={p.qtyMT} onChange={(e) => setP({ ...p, qtyMT: +e.target.value })} /></label>
          </div>
          {flag && (flag.mismatch
            ? <p role="alert" className="rounded bg-destructive/10 px-2 py-1 font-medium text-destructive">⚑ {s.t("Qty mismatch")}: {p.qtyMT} vs {lotTotal} MT ({(flag.variance * 100).toFixed(2)}% &gt; 0.5%) {p.docType === "BL" ? <> — {s.t("invoicing will be blocked")}</> : null}</p>
            : <p className="rounded bg-success/10 px-2 py-1 text-success">✓ {s.t("Qty matches lot total")} ({(flag.variance * 100).toFixed(2)}%)</p>)}
          <div className="flex gap-1">
            <Button permission="ship" size="sm" className="h-7" onClick={approve}>{edited ? s.t("Save edits & approve") : s.t("Approve")}</Button>
            <Button permission="ship" size="sm" variant="outline" className="h-7" onClick={reject}>{s.t("Reject")}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
