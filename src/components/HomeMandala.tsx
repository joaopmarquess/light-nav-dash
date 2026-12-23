import { Fragment, useState } from "react";
import { Clock, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoFull from "@/assets/axis-logo.png.asset.json";
import { labItems, menuItems, type HomeShortcut } from "@/lib/axisNavigation";

type Grupo = { menu: string; items: HomeShortcut[] };
const pos = (i: number, n: number, r: number, off = -90) => {
  const a = ((off + (360 / n) * i) * Math.PI) / 180;
  return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` };
};

const HomeMandala = ({ grupos, recentes, abrir, onHome, somenteLabs = false }: { grupos: Grupo[]; recentes: HomeShortcut[]; abrir: (s: HomeShortcut) => void; onHome: () => void; somenteLabs?: boolean }) => {
  const labsDiretos = somenteLabs ? grupos.find(grupo => grupo.menu === "Labs") : undefined;
  const segmentos = somenteLabs ? grupos.filter(grupo => grupo.menu !== "Labs") : [...grupos, { menu: "Recente", items: recentes }];
  const [sel, setSel] = useState<string | null>(null);
  const g = segmentos.find(x => x.menu === sel);
  const n = segmentos.length;
  const idx = segmentos.findIndex(x => x.menu === sel);
  const iconeMenu = (grupo: Grupo) => grupo.menu === "Recente" ? Clock : grupo.menu === "Labs" ? FlaskConical :
    (somenteLabs ? labItems : menuItems).find(item => item.label.trim() === grupo.menu)?.icon ?? grupo.items[0]?.icon;
  const IconeCentro = g ? iconeMenu(g) : somenteLabs ? FlaskConical : null;
  const grupoAtalhos = g ?? labsDiretos;
  return (
    <div aria-label="Mandala de atalhos" data-active={Boolean(g)} data-labs={somenteLabs} className="home-mandala relative mx-auto aspect-square">
      {[45, 23, 12].map(r => (
        <div key={r} className="absolute rounded-full border border-dashed border-border" style={{ left: `${50 - r}%`, top: `${50 - r}%`, width: `${r * 2}%`, height: `${r * 2}%` }} />
      ))}
      {segmentos.map((gr, i) => { const p = pos(i, n, 23); return (
        <svg key={gr.menu} data-menu={gr.menu} className="mandala-spoke mandala-parent-link pointer-events-none absolute inset-0 h-full w-full"><line x1="50%" y1="50%" x2={p.left} y2={p.top} /></svg>); })}
      <div className="mandala-center absolute z-10 flex h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full whitespace-normal p-2" style={{ left: "50%", top: "50%" }}>
        <button type="button" aria-label="AXIS — abrir Home" onClick={onHome} className="w-[72%] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <img src={logoFull.url} alt="AXIS" className="h-auto w-full object-contain" />
        </button>
        <Button variant="ghost" onClick={() => setSel(null)} className="flex h-auto items-center justify-center gap-1 whitespace-normal p-1 text-xs opacity-80">
          {IconeCentro && <IconeCentro aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
          {g?.menu === "Recente" && !g.items.length ? "Nenhuma tela recente" : g ? g.menu : somenteLabs ? "Labs" : "escolha um menu"}
        </Button>
      </div>
      {segmentos.map((gr, i) => { const Icon = iconeMenu(gr); const on = gr.menu === sel; return (
        <Button variant="ghost" key={gr.menu} data-menu={gr.menu} data-selected={on} aria-expanded={on} onClick={() => setSel(on ? null : gr.menu)} title={gr.menu} style={pos(i, n, 23)}
          className={`mandala-segment absolute z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border p-1 text-[11px] font-medium transition-transform hover:scale-110 ${on ? "scale-110" : ""}`}>
          {Icon && <Icon className="h-5 w-5" />}<span className="max-w-[4.5rem] truncate">{gr.menu}</span>
        </Button>); })}
      {grupoAtalhos && grupoAtalhos.items.map((s, i) => { const Icon = s.icon; const m = grupoAtalhos.items.length;
        const span = g ? Math.min(360, m * 45) : 360; const off = g ? -90 + (360 / n) * idx - span / 2 + span / Math.max(m, 1) / 2 : -90;
        const a = ((off + (span / m) * i) * Math.PI) / 180;
        const parent = g ? pos(idx, n, 23) : { left: "50%", top: "50%" };
        const child = { left: `${50 + 45 * Math.cos(a)}%`, top: `${50 + 45 * Math.sin(a)}%` };
        return (
          <Fragment key={s.destination}>
          <svg aria-hidden="true" data-menu={grupoAtalhos.menu} data-shortcut={s.label} className="mandala-spoke mandala-child-link pointer-events-none absolute inset-0 h-full w-full">
            <line x1={parent.left} y1={parent.top} x2={child.left} y2={child.top} />
          </svg>
          <Button variant="ghost" data-menu={grupoAtalhos.menu} data-tone={i % 4} data-direct={somenteLabs && !g} onClick={() => abrir(s)} title={s.label} style={{ ...child, animationDelay: `${i * 25}ms` }}
            className="mandala-subsegment absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 whitespace-normal rounded-full border text-center animate-in fade-in zoom-in-50 motion-reduce:animate-none">
            <Icon className="h-3.5 w-3.5" /><span className="line-clamp-3 leading-tight">{s.label}</span>
          </Button>
          </Fragment>); })}
    </div>
  );
};
export default HomeMandala;
