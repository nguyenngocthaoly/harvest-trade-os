import { useEffect, useId, useState } from "react";

export function Mermaid({ chart }: { chart: string }) {
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let alive = true;
    void import("mermaid").then(async ({ default: m }) => {
      m.initialize({ startOnLoad: false, theme: document.documentElement.classList.contains("dark") ? "dark" : "neutral" });
      const r = await m.render(`m${id}`, chart);
      if (alive) setSvg(r.svg);
    });
    return () => { alive = false; };
  }, [chart, id]);
  return svg ? <div className="overflow-x-auto [&_svg]:mx-auto" dangerouslySetInnerHTML={{ __html: svg }} /> : <pre className="text-xs text-muted-foreground">{chart}</pre>;
}
