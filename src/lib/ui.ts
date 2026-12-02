import { toast } from "sonner";
export const TH = "px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground whitespace-nowrap";
export const TD = "px-3 py-1.5 whitespace-nowrap";
export function notify(err: string | null, ok: string) {
  if (err) toast.error(err);
  else toast.success(ok);
  return !err;
}
export const meta = (title: string, description: string) => ({
  meta: [
    { title: `${title} · TechCoop Trade OS` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · TechCoop Trade OS` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
