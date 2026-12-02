import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { MessageSquareText, Sparkles, ThumbsUp, ThumbsDown } from "lucide-react";
import { RoleButton } from "@/components/trade/role-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useTrade } from "@/lib/store";
import { answerQuestion, type Answer } from "@/lib/ai-sim";
import { TODAY } from "@/lib/data";
import { TD, TH } from "@/lib/ui";

const EXAMPLES = ["Biên lợi nhuận hạt điều tháng này?", "Doanh thu cà phê?", "Sản lượng sầu riêng tháng này?"];
const COM_VI: Record<string, string> = { Cashew: "điều", Coffee: "cà phê", Durian: "sầu riêng", Pepper: "hồ tiêu" };
const METRIC_VI = { margin: "Biên lợi nhuận", revenue: "Doanh thu", volume: "Sản lượng" };

export function AskData() {
  const s = useTrade();
  const { t } = s;
  const [q, setQ] = useState(EXAMPLES[0] ?? "");
  const [a, setA] = useState<Answer | null>(null);
  const [answeredQuestion, setAnsweredQuestion] = useState("");
  const fmt = (v: number) => (a?.parsed.metric === "margin" ? `${v.toFixed(1)}%` : a?.parsed.metric === "volume" ? `${v} MT` : s.money(v, true));
  const decide = (d: "Useful" | "Not useful") => { if (!a || !s.can("ai.feedback")) return; s.logAi("Ask Data", d, `"${answeredQuestion}" → ${fmt(a.total)}`); setA(null); };

  return (
    <Dialog>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="h-7 gap-1 text-xs"><MessageSquareText className="size-3.5" />{t("Ask Data")}</Button></DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle className="flex items-center gap-1"><Sparkles className="size-4 text-primary" />{t("Ask Data")}</DialogTitle></DialogHeader>
        <Tabs defaultValue="ask">
          <TabsList><TabsTrigger value="ask">{t("Ask")}</TabsTrigger><TabsTrigger value="audit">{t("AI audit log")} ({s.aiAudit.length})</TabsTrigger></TabsList>
          <TabsContent value="ask" className="space-y-3">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setAnsweredQuestion(q); setA(answerQuestion(q, s.deals, s.purchaseContracts, TODAY, s.lots)); }}>
              <Input aria-label={t("Question")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Biên lợi nhuận hạt điều tháng này?" />
              <Button type="submit" size="sm">{t("Ask")}</Button>
            </form>
            <div className="flex flex-wrap gap-1">{EXAMPLES.map((x) => <button key={x} type="button" className="rounded border px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground" onClick={() => setQ(x)}>{x}</button>)}</div>
            {a && (
              <div className="space-y-2 rounded-md border p-3" data-testid="ask-answer">
                <p className="text-xs text-muted-foreground">{t("AI proposal — review before use")}</p>
                <p className="text-sm">{a.rows.length === 0 ? "Không có dữ liệu phù hợp." : <>{METRIC_VI[a.parsed.metric]} {a.parsed.commodity ? COM_VI[a.parsed.commodity] : "tất cả mặt hàng"}{a.parsed.thisMonth ? " tháng này" : ""}: <b className="num">{fmt(a.total)}</b> ({a.rows.length} hợp đồng)</>}</p>
                {a.rows.length > 0 && (
                  <ChartContainer config={{ value: { label: METRIC_VI[a.parsed.metric], color: "var(--primary)" } }} className="h-40 w-full">
                    <BarChart data={a.rows}><CartesianGrid vertical={false} /><XAxis dataKey="label" fontSize={11} /><YAxis fontSize={11} width={48} tickFormatter={(v: number) => (a.parsed.metric === "revenue" ? `${(v / 1e9).toFixed(1)}B` : String(v))} />
                      <ChartTooltip content={<ChartTooltipContent />} /><Bar dataKey="value" fill="var(--color-value)" radius={3} /></BarChart>
                  </ChartContainer>
                )}
                <details open><summary className="cursor-pointer text-xs font-medium">SQL (read-only)</summary><pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-[11px]">{a.sql}</pre></details>
                <div className="flex gap-1"><RoleButton permission="ai.feedback" size="sm" className="h-7" onClick={() => decide("Useful")}><ThumbsUp className="size-3.5" />{t("Useful")}</RoleButton><RoleButton permission="ai.feedback" size="sm" variant="outline" className="h-7" onClick={() => decide("Not useful")}><ThumbsDown className="size-3.5" />{t("Not useful")}</RoleButton></div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="audit">
            <div className="max-h-80 overflow-auto"><table className="w-full text-xs"><thead className="border-b"><tr>{["Time", "Feature", "Decision", "Role", "Details"].map((h) => <th key={h} className={TH}>{t(h)}</th>)}</tr></thead>
              <tbody>{s.aiAudit.length === 0 ? <tr><td className={TD} colSpan={5}>—</td></tr> : s.aiAudit.map((x) => <tr key={x.id} className="border-b"><td className={TD}>{x.ts}</td><td className={TD}>{x.feature}</td><td className={TD}>{t(x.decision)}</td><td className={TD}>{x.role}</td><td className="px-3 py-1.5">{x.summary}</td></tr>)}</tbody></table></div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
