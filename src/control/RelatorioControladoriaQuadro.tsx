import type { ReportBlock } from './relatorio/controladoriaDados';

export default function RelatorioControladoriaQuadro({ bloco }: { bloco: ReportBlock }) {
  const faixas = ['border-l-primary', 'border-l-[hsl(var(--chart-2))]', 'border-l-[hsl(var(--chart-op))]', 'border-l-[hsl(var(--chart-4))]'];
  const indice = ['orcamento-resultado', 'carteira', 'faturamento', 'assistencial', 'outras-operacoes', 'comercializacao', 'provisoes', 'administrativas', 'analises'].indexOf(bloco.id);
  return <section className={`min-w-0 space-y-4 rounded-lg border border-border border-l-4 ${faixas[Math.max(0, indice) % faixas.length]} bg-card p-5 text-card-foreground shadow-sm`}>
    <h3 className="font-semibold">{bloco.title}</h3>
    {bloco.introduction && <p className="text-sm">{bloco.introduction}</p>}
    <p className="text-xs text-muted-foreground">Origem do dado: {bloco.origem ?? bloco.sourceFunction}</p>
    {bloco.status !== 'available' && <p className="text-sm">Dado não disponível.</p>}
    {bloco.notice && <p className="text-sm text-muted-foreground">{bloco.notice}</p>}
    {bloco.cards.length > 0 && <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{bloco.cards.map(c => <div key={c.label} className="min-w-0 border-l-2 border-primary/30 bg-muted/30 px-3 py-2"><dt className="text-xs text-muted-foreground">{c.label}</dt><dd className="text-sm font-semibold">{c.value}</dd></div>)}</dl>}
    {bloco.table && <div className="overflow-x-auto rounded-md border border-border"><table className="w-full text-xs"><thead className="bg-muted"><tr>{bloco.table.headers.map((h,i) => <th key={i} className="border-b p-2 text-left">{h}</th>)}</tr></thead><tbody>{bloco.table.rows.map((r,i) => <tr key={i} className="even:bg-muted/50">{r.map((v,j) => <td key={j} className="border-b p-2 whitespace-pre-wrap">{v}</td>)}</tr>)}</tbody></table></div>}
    {bloco.chart && <div className="space-y-1"><h4 className="text-sm font-medium">{bloco.chart.title}</h4><svg viewBox="0 0 600 150" role="img" aria-label={bloco.chart.title} className="max-h-48 w-full text-primary">
      {bloco.chart.series.map((s,i) => { const vals=bloco.chart!.series.flatMap(s=>s.values), min=Math.min(...vals), max=Math.max(...vals), range=max-min || 1;
        return <polyline key={s.label} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={i ? '5 4' : undefined} points={s.values.map((v,k)=>`${20+k*560/Math.max(1,s.values.length-1)},${130-(v-min)*110/range}`).join(' ')} />; })}
    </svg><p className="text-xs text-muted-foreground">{bloco.chart.labels[0]} — {bloco.chart.labels.at(-1)} · {bloco.chart.series.map((s,i)=>`${s.label}${i ? ' (tracejado)' : ' (contínuo)'}`).join(' · ')}</p></div>}
    {bloco.paragraphs.map((p,i) => <p key={i} className="whitespace-pre-wrap text-sm leading-relaxed">{p}</p>)}
    {bloco.children?.map(b => <RelatorioControladoriaQuadro key={b.id} bloco={b} />)}
  </section>;
}
