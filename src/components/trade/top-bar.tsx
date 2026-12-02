import { SidebarTrigger } from "@/components/ui/sidebar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLES, useTrade, type Role } from "@/lib/store";
import { TODAY } from "@/lib/data";
import { cn } from "@/lib/utils";
import { AskData } from "@/components/ai/ask-data";

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: T[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border bg-background p-0.5">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className={cn("rounded-sm px-2 py-0.5 text-xs font-medium", value === o ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          {o.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function TopBar() {
  const { role, setRole, lang, setLang, currency, setCurrency, t } = useTrade();
  return (
    <header className="sticky top-0 z-10 flex h-11 items-center gap-3 border-b bg-background/95 px-3 backdrop-blur">
      <SidebarTrigger />
      <span className="hidden text-xs text-muted-foreground sm:inline">{TODAY} · FX 25,400 VND/USD</span>
      <div className="ml-auto flex items-center gap-2">
        <AskData />
        <Seg label="Language" value={lang} options={["en", "vi"]} onChange={setLang} />
        <Seg label="Currency" value={currency} options={["VND", "USD"]} onChange={setCurrency} />
        <Select value={role} onValueChange={(v) => setRole(v as Role)}>
          <SelectTrigger aria-label={t("Role")} className="h-7 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r} className="text-xs">{t("Role")}: {t(r)}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </header>
  );
}
