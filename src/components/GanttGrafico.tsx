import { useEffect, useRef, useState } from "react";
import { dataGantt, graficoGantt, type AcaoGantt } from "@/lib/gantt";

export default function GanttGrafico({ acoes }: { acoes: AcaoGantt[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [quantidadeMarcas, setQuantidadeMarcas] = useState(7);
  const temGrafico = !!graficoGantt(acoes);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setQuantidadeMarcas(Math.max(2, Math.min(12, Math.floor((element.clientWidth - Math.min(260, element.clientWidth * 0.35)) / 90)))));
    observer.observe(element);
    return () => observer.disconnect();
  }, [temGrafico]);
  const grafico = graficoGantt(acoes, quantidadeMarcas);
  if (!grafico) return <p className="py-8 text-center text-sm text-muted-foreground">Nenhum marco com período definido.</p>;
  const tons = ["bg-primary", "bg-[hsl(var(--chart-2))]", "bg-[hsl(var(--chart-4))]", "bg-[hsl(var(--chart-fin))]"];
  return <section aria-label="Gráfico Gantt" className="mt-6">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Cronograma por marco</h2><span className="text-sm tabular-nums text-muted-foreground">{dataGantt(grafico.inicio)} a {dataGantt(grafico.fim)}</span></div>
    <div ref={container} className="w-full min-w-0 rounded-md border border-border">
      <div className="w-full min-w-0 [&_.grid]:grid-cols-[min(260px,35%)_minmax(0,1fr)]">
        <div className="grid border-b border-border bg-secondary text-xs text-secondary-foreground"><span className="px-3 py-4 font-semibold">Marco / Grupo / Ação</span><div className="relative mx-3 h-12">{grafico.marcas.map(m => <span key={m.data} title={m.data} className={`absolute top-4 whitespace-nowrap ${m.esquerda > 80 ? "-translate-x-full" : ""}`} style={{ left: `${m.esquerda}%` }}>{m.data.slice(0, 5)}</span>)}</div></div>
        {grafico.marcos.map((marco, i) => <section key={marco.nome} aria-label={`Marco ${marco.nome}`}>
          <div className="grid grid-cols-[260px_1fr] items-center border-b border-border bg-secondary">
            <div className="min-w-0 px-3 py-2"><h3 className="break-words text-sm font-semibold">{marco.nome}</h3><span className="text-xs text-muted-foreground">{dataGantt(marco.inicio)} a {dataGantt(marco.fim)}</span></div>
            <div className="relative mx-3 h-10"><div role="img" aria-label={`Marco ${marco.nome}: ${dataGantt(marco.inicio)} a ${dataGantt(marco.fim)}`} className={`absolute top-3 h-4 rounded-sm ${tons[i % tons.length]}`} style={{ left: `${marco.esquerda}%`, width: `${marco.largura}%` }} /></div>
          </div>
        {marco.grupos.map(g => <section key={g.nome} aria-label={`Grupo ${g.nome}`}>
          <div className="grid grid-cols-[260px_1fr] items-center border-b border-border bg-muted/50">
            <div className="min-w-0 py-2 pl-6 pr-3"><h4 className="break-words text-sm font-semibold">{g.nome}</h4><span className="text-xs text-muted-foreground">{dataGantt(g.inicio)} a {dataGantt(g.fim)}</span></div>
            <div className="relative mx-3 h-10"><div role="img" aria-label={`Grupo ${g.nome}: ${dataGantt(g.inicio)} a ${dataGantt(g.fim)}`} className={`absolute top-4 h-2 rounded-sm ${tons[i % tons.length]}`} style={{ left: `${g.esquerda}%`, width: `${g.largura}%` }} /></div>
          </div>
          {g.acoes.map(a => <div key={a.id} className="grid grid-cols-[260px_1fr] items-center border-b border-border last:border-b-0">
            <div className="min-w-0 py-2 pl-9 pr-3"><p className="break-words text-sm">{a.acao}</p><span className="break-words text-xs text-muted-foreground">{a.responsavel} · {String(a.prazo).padStart(2, "0")} dias</span></div>
            <div className="relative mx-3 h-12">
              {grafico.marcas.map(m => <div key={m.data} className="absolute inset-y-0 border-l border-border" style={{ left: `${m.esquerda}%` }} />)}
              <div role="img" aria-label={`${a.acao}: ${dataGantt(a.inicio)} a ${dataGantt(a.fim)}`} title={`${a.acao} · ${a.responsavel}\n${dataGantt(a.inicio)} a ${dataGantt(a.fim)}`} className={`absolute top-3 h-6 min-w-px rounded-sm ${tons[i % tons.length]}`} style={{ left: `${a.esquerda}%`, width: `${a.largura}%` }} />
            </div>
          </div>)}
        </section>)}
        </section>)}
      </div>
    </div>
  </section>;
}