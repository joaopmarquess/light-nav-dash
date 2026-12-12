import { useState } from "react";
import type { HomeShortcut } from "@/lib/axisNavigation";

type Grupo = { menu: string; items: HomeShortcut[] };
const pos = (i: number, n: number, r: number, off = -90) => {
  const a = ((off + (360 / n) * i) * Math.PI) / 180;
  return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` };
};

const HomeMandala = ({ grupos, abrir }: { grupos: Grupo[]; abrir: (s: HomeShortcut) => void }) => {
  const [sel, setSel] = useState<string | null>(null);
  const g = grupos.find(x => x.menu === sel);
  const n = grupos.length || 1;
  const idx = grupos.findIndex(x => x.menu === sel);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[760px]">
      {[46, 30, 14].map(r => (
        <div key={r} className="absolute rounded-full border border-dashed border-border" style={{ left: `${50 - r}%`, top: `${50 - r}%`, width: `${r * 2}%`, height: `${r * 2}%` }} />
      ))}
      {grupos.map((_, i) => { const p = pos(i, n, 30); return (
        <svg key={i} className="pointer-events-none absolute inset-0 h-full w-full"><line x1="50%" y1="50%" x2={p.left} y2={p.top} className="stroke-border" /></svg>); })}
      <button onClick={() => setSel(null)} className="absolute z-10 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg" style={{ left: "50%", top: "50%" }}>
        <span className="text-xl font-semibold tracking-wide">AXIS</span>
        <span className="text-xs opacity-80">{g ? g.menu : "escolha um menu"}</span>
      </button>
      {grupos.map((gr, i) => { const Icon = gr.items[0]?.icon; const on = gr.menu === sel; return (
        <button key={gr.menu} onClick={() => setSel(on ? null : gr.menu)} title={gr.menu} style={pos(i, n, 30)}
          className={`absolute z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border text-[11px] font-medium shadow-sm transition-transform hover:scale-110 ${on ? "border-primary bg-primary/10 text-primary scale-110" : "border-border bg-card text-foreground"}`}>
          {Icon && <Icon className="h-5 w-5" />}<span className="max-w-[4.5rem] truncate">{gr.menu}</span>
        </button>); })}
      {g && g.items.map((s, i) => { const Icon = s.icon; const m = g.items.length;
        const span = Math.min(300, m * 28); const off = -90 + (360 / n) * idx - span / 2 + span / Math.max(m, 1) / 2;
        const a = ((off + (span / m) * i) * Math.PI) / 180;
        return (
          <button key={s.label} onClick={() => abrir(s)} title={s.label} style={{ left: `${50 + 46 * Math.cos(a)}%`, top: `${50 + 46 * Math.sin(a)}%`, animationDelay: `${i * 25}ms` }}
            className="absolute z-20 flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg bg-card/95 p-1.5 text-center text-[11px] text-foreground shadow-sm animate-in fade-in zoom-in-50 hover:text-primary">
            <Icon className="h-4 w-4 text-muted-foreground" /><span className="line-clamp-2 leading-tight">{s.label}</span>
          </button>); })}
    </div>
  );
};
export default HomeMandala;
