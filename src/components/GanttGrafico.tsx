import { dataGantt, graficoGantt, type AcaoGantt } from "@/lib/gantt";

export default function GanttGrafico({ acoes }: { acoes: AcaoGantt[] }) {
  const grafico = graficoGantt(acoes);
  if (!grafico) return <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma ação com período definido.</p>;
  const tons = ["bg-primary", "bg-[hsl(var(--chart-2))]", "bg-[hsl(var(--chart-4))]", "bg-[hsl(var(--chart-fin))]"];
  return <section aria-label="Gráfico Gantt" className="mt-6">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Cronograma por grupo</h2><span className="text-sm tabular-nums text-muted-foreground">{dataGantt(grafico.inicio)} a {dataGantt(grafico.fim)}</span></div>
    <div className="overflow-x-auto rounded-md border border-border">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-[260px_1fr] border-b border-border bg-secondary text-xs text-secondary-foreground"><span className="px-3 py-4 font-semibold">Grupo / Ação</span><div className="relative mr-3 h-12">{grafico.marcas.map(m => <span key={m.data} className="absolute top-4 whitespace-nowrap" style={{ left: `${m.esquerda}%` }}>{m.data}</span>)}</div></div>
        {grafico.grupos.map((g, i) => <section key={g.nome} aria-label={`Grupo ${g.nome}`}>
          <div className="grid grid-cols-[260px_1fr] items-center border-b border-border bg-muted/50">
            <div className="min-w-0 px-3 py-2"><h3 className="break-words text-sm font-semibold">{g.nome}</h3><span className="text-xs text-muted-foreground">{dataGantt(g.inicio)} a {dataGantt(g.fim)}</span></div>
            <div className="relative mx-3 h-10"><div className={`absolute top-4 h-2 rounded-sm ${tons[i % tons.length]}`} style={{ left: `${g.esquerda}%`, width: `${g.largura}%` }} /></div>
          </div>
          {g.acoes.map(a => <div key={a.id} className="grid grid-cols-[260px_1fr] items-center border-b border-border last:border-b-0">
            <div className="min-w-0 px-3 py-2"><p className="break-words text-sm">{a.acao}</p><span className="break-words text-xs text-muted-foreground">{a.responsavel} · {String(a.prazo).padStart(2, "0")} dias</span></div>
            <div className="relative mx-3 h-12">
              {grafico.marcas.map(m => <div key={m.data} className="absolute inset-y-0 border-l border-border" style={{ left: `${m.esquerda}%` }} />)}
              <div role="img" aria-label={`${a.acao}: ${dataGantt(a.inicio)} a ${dataGantt(a.fim)}`} title={`${a.acao} · ${a.responsavel}\n${dataGantt(a.inicio)} a ${dataGantt(a.fim)}`} className={`absolute top-3 h-6 min-w-px rounded-sm ${tons[i % tons.length]}`} style={{ left: `${a.esquerda}%`, width: `${a.largura}%` }} />
            </div>
          </div>)}
        </section>)}
      </div>
    </div>
  </section>;
}