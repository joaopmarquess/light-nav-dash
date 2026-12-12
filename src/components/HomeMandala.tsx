import { useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HomeShortcut } from "@/lib/axisNavigation";

type Grupo = { menu: string; items: HomeShortcut[] };
const pos = (i: number, n: number, r: number, off = -90) => {
  const a = ((off + (360 / n) * i) * Math.PI) / 180;
  return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` };
};

const HomeMandala = ({ grupos, recentes, abrir }: { grupos: Grupo[]; recentes: HomeShortcut[]; abrir: (s: HomeShortcut) => void }) => {
  const segmentos = [...grupos, { menu: "Recentes", items: recentes }];
  const [sel, setSel] = useState<string | null>(null);
  const g = segmentos.find(x => x.menu === sel);
  const n = segmentos.length;
  const idx = segmentos.findIndex(x => x.menu === sel);
  return (
    <div aria-label="Mandala de atalhos" className="home-mandala relative mx-auto aspect-square">
      {[42, 23, 12].map(r => (
        <div key={r} className="absolute rounded-full border border-dashed border-border" style={{ left: `${50 - r}%`, top: `${50 - r}%`, width: `${r * 2}%`, height: `${r * 2}%` }} />
      ))}
      {segmentos.map((gr, i) => { const p = pos(i, n, 23); return (
        <svg key={gr.menu} data-menu={gr.menu} className="mandala-spoke pointer-events-none absolute inset-0 h-full w-full"><line x1="50%" y1="50%" x2={p.left} y2={p.top} /></svg>); })}
      <Button variant="ghost" onClick={() => setSel(null)} className="mandala-center absolute z-10 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full whitespace-normal p-2" style={{ left: "50%", top: "50%" }}>
        <span className="text-xl font-semibold tracking-wide">AXIS</span>
        <span className="text-xs opacity-80">{g?.menu === "Recentes" && !g.items.length ? "Nenhuma tela recente" : g ? g.menu : "escolha um menu"}</span>
      </Button>
      {segmentos.map((gr, i) => { const Icon = gr.menu === "Recentes" ? Clock : gr.items[0]?.icon; const on = gr.menu === sel; return (
        <Button variant="ghost" key={gr.menu} data-menu={gr.menu} data-selected={on} aria-expanded={on} onClick={() => setSel(on ? null : gr.menu)} title={gr.menu} style={pos(i, n, 23)}
          className={`mandala-segment absolute z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border p-1 text-[11px] font-medium transition-transform hover:scale-110 ${on ? "scale-110" : ""}`}>
          {Icon && <Icon className="h-5 w-5" />}<span className="max-w-[4.5rem] truncate">{gr.menu}</span>
        </Button>); })}
      {g && g.items.map((s, i) => { const Icon = s.icon; const m = g.items.length;
        const span = Math.min(360, m * 45); const off = -90 + (360 / n) * idx - span / 2 + span / Math.max(m, 1) / 2;
        const a = ((off + (span / m) * i) * Math.PI) / 180;
        return (
          <Button variant="ghost" key={s.label} data-menu={g.menu} data-tone={i % 4} onClick={() => abrir(s)} title={s.label} style={{ left: `${50 + 42 * Math.cos(a)}%`, top: `${50 + 42 * Math.sin(a)}%`, animationDelay: `${i * 25}ms` }}
            className="mandala-subsegment absolute z-20 flex h-16 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 whitespace-normal rounded-lg border p-1.5 text-center text-[11px] animate-in fade-in zoom-in-50 motion-reduce:animate-none">
            <Icon className="h-4 w-4" /><span className="line-clamp-2 leading-tight">{s.label}</span>
          </Button>); })}
    </div>
  );
};
export default HomeMandala;
