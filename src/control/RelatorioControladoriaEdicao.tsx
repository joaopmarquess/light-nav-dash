import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AvisoErroDados } from '@/components/AvisoErroDados';
import { useAuth } from '@/hooks/useAuth';
import { loadMesesDemonstracoes } from './dreHostinger';
import { NOMES_MESES, type DreVisao } from './dreTrimestres';
import { carregarCapitulos } from './relatorio/controladoriaCapitulosCarga';
import { carregarConsideracoes, salvarConsideracao, statusConsideracao, PERGUNTAS, type ConfiguracaoRelatorio, type Consideracao } from './relatorio/controladoriaEdicao';
import { periodosRelatorio } from './relatorio/controladoriaTrimestral';
import type { ReportBlock } from './relatorio/controladoriaDados';

function Quadro({ bloco }: { bloco: ReportBlock }) {
  return <section className="space-y-3">
    <h3 className="font-semibold">{bloco.title}</h3>
    {bloco.introduction && <p className="text-sm">{bloco.introduction}</p>}
    <p className="text-xs text-muted-foreground">Origem do dado: {bloco.origem ?? bloco.sourceFunction}</p>
    {bloco.status !== 'available' && <p className="text-sm">Dado não disponível.</p>}
    {bloco.notice && <p className="text-sm text-muted-foreground">{bloco.notice}</p>}
    {bloco.cards.length > 0 && <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{bloco.cards.map(c => <div key={c.label}><dt className="text-xs text-muted-foreground">{c.label}</dt><dd className="text-sm font-semibold">{c.value}</dd></div>)}</dl>}
    {bloco.table && <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr>{bloco.table.headers.map((h,i) => <th key={i} className="border-b p-2 text-left">{h}</th>)}</tr></thead><tbody>{bloco.table.rows.map((r,i) => <tr key={i}>{r.map((v,j) => <td key={j} className="border-b p-2 whitespace-pre-wrap">{v}</td>)}</tr>)}</tbody></table></div>}
    {bloco.chart && <div className="space-y-1"><h4 className="text-sm font-medium">{bloco.chart.title}</h4><svg viewBox="0 0 600 150" role="img" aria-label={bloco.chart.title} className="max-h-48 w-full text-primary">
      {bloco.chart.series.map((s,i) => { const vals=bloco.chart!.series.flatMap(s=>s.values), min=Math.min(...vals), max=Math.max(...vals), range=max-min || 1;
        return <polyline key={s.label} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={i ? '5 4' : undefined} points={s.values.map((v,k)=>`${20+k*560/Math.max(1,s.values.length-1)},${130-(v-min)*110/range}`).join(' ')} />; })}
    </svg><p className="text-xs text-muted-foreground">{bloco.chart.labels[0]} — {bloco.chart.labels.at(-1)} · {bloco.chart.series.map((s,i)=>`${s.label}${i ? ' (tracejado)' : ' (contínuo)'}`).join(' · ')}</p></div>}
    {bloco.children?.map(b => <Quadro key={b.id} bloco={b} />)}
  </section>;
}
export default function RelatorioControladoriaEdicao() {
  const { user, nome } = useAuth();
  const cache=useQueryClient();
  const [tipo,setTipo]=useState<DreVisao>('Mensal');
  const [referencia,setReferencia]=useState('');
  const [aplicado,setAplicado]=useState<ConfiguracaoRelatorio | null>(null);
  const [capitulo,setCapitulo]=useState('orcamento-resultado');
  const [rascunhos,setRascunhos]=useState<Record<string,{texto:string;versao:string|null}>>({});
  const [aviso,setAviso]=useState('');
  const meses=useQuery({ queryKey:['controladoria-edicao-meses',2026,user?.id], queryFn:()=>loadMesesDemonstracoes(2026), enabled:!!user });
  const opcoes=periodosRelatorio(tipo,2026,meses.data ?? []).periodos.map(p=>({valor:String(tipo==='Mensal' ? p.meses[0] : Math.ceil(p.meses[0]/3)), rotulo:p.rotulo}));
  const ref=opcoes.some(o=>o.valor===referencia) ? referencia : opcoes.at(-1)?.valor ?? '';
  const chave=['controladoria-consideracoes',user?.id,aplicado?.ano,aplicado?.tipo,aplicado?.referencia];
  const textos=useQuery({ queryKey:chave, queryFn:()=>carregarConsideracoes(aplicado!,user!.id), enabled:!!aplicado && !!user });
  const dados=useQuery({ queryKey:['controladoria-edicao-dados',user?.id,aplicado], queryFn:()=>carregarCapitulos(aplicado!.tipo,aplicado!.ano,aplicado!.referencia), enabled:!!aplicado && !!user, staleTime:Infinity });
  const salvo=textos.data?.find(t=>t.capitulo===capitulo);
  const texto=rascunhos[capitulo]?.texto ?? salvo?.texto ?? '';
  const sujo=Object.entries(rascunhos).some(([id,t])=>t.texto!==(textos.data?.find(s=>s.capitulo===id)?.texto ?? ''));
  useEffect(()=>{ const sair=(e:BeforeUnloadEvent)=>{if(sujo){ e.preventDefault(); e.returnValue=''; }}; window.addEventListener('beforeunload',sair); return()=>window.removeEventListener('beforeunload',sair); },[sujo]);
  const salvar=useMutation({ mutationFn:(revisar:boolean)=>salvarConsideracao(aplicado!,capitulo,texto,revisar,rascunhos[capitulo] ? rascunhos[capitulo].versao : salvo?.updated_at ?? null), onSuccess:(s)=>{
    cache.setQueryData<Consideracao[]>(chave,old=>[...(old ?? []).filter(t=>t.capitulo!==s.capitulo),s]);
    setRascunhos(r=>{const next={...r};delete next[s.capitulo];return next;});
    setAviso(s.revisado_em ? 'Considerações salvas e marcadas como revisadas.' : 'Rascunho salvo.');
  },onError:()=>setAviso('Não foi possível salvar; seu texto foi mantido.')} );
  const carregar=()=>{
    const c:ConfiguracaoRelatorio={ano:2026,tipo,referencia:Number(ref)};
    if(aplicado?.tipo===c.tipo && aplicado.referencia===c.referencia){ void dados.refetch(); return; }
    if(sujo && !window.confirm('Há considerações não salvas. Deseja descartá-las e carregar outro período?')) return;
    setRascunhos({});setAviso('');setAplicado(c);setCapitulo('orcamento-resultado');salvar.reset();
  };
  const bloco=dados.data?.blocks.find(b=>b.id===capitulo);
  const ocupado=dados.isFetching || salvar.isPending;
  return <section aria-label="Edição do novo relatório" className="space-y-4 border-t pt-4">
    <h2 className="text-lg font-semibold">Novo modelo · Edição gerencial</h2>
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-36"><label htmlFor="rel-exercicio" className="mb-1 block text-xs text-muted-foreground">Exercício</label><Select value="2026" disabled><SelectTrigger id="rel-exercicio"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="2026">2026</SelectItem></SelectContent></Select></div>
      <div className="w-40"><label htmlFor="rel-tipo" className="mb-1 block text-xs text-muted-foreground">Tipo de relatório</label><Select value={tipo} disabled={ocupado} onValueChange={v=>{setTipo(v as DreVisao);setReferencia('');}}><SelectTrigger id="rel-tipo"><SelectValue /></SelectTrigger><SelectContent>{['Mensal','Trimestral'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
      <div className="w-48"><label htmlFor="rel-referencia" className="mb-1 block text-xs text-muted-foreground">{tipo==='Mensal' ? 'Competência mensal' : 'Trimestre'}</label><Select value={ref} disabled={ocupado || !opcoes.length} onValueChange={setReferencia}><SelectTrigger id="rel-referencia"><SelectValue placeholder="Sem período fechado" /></SelectTrigger><SelectContent>{opcoes.map(o=><SelectItem key={o.valor} value={o.valor}>{o.rotulo}</SelectItem>)}</SelectContent></Select></div>
      <Button disabled={!ref || !user || ocupado} onClick={carregar}>{dados.isFetching ? 'Carregando relatório…' : 'Carregar Relatório'}</Button>
    </div>
    <p className="text-xs text-muted-foreground">Exercício com fontes confirmadas: 2026. Apenas meses realizados e trimestres fechados nas Demonstrações. Considerações começam em branco e são individuais. Os PDFs acima continuam no formato anterior, sem os textos desta edição.</p>
    {meses.isError && <AvisoErroDados erro={meses.error} onTentar={()=>void meses.refetch()} />}
    {meses.isSuccess && !opcoes.length && <p className="text-sm">Ainda não há período fechado disponível.</p>}
    {dados.isError && <AvisoErroDados erro={dados.error} onTentar={()=>void dados.refetch()} />}
    {aplicado && dados.data && <>
      <p className="text-sm">Período aplicado: {dados.data.period.de.split('-').reverse().join('/')} a {dados.data.period.ate.split('-').reverse().join('/')} · Dados atualizados em {new Date(dados.data.generatedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (Brasília).</p>
      <p className="text-xs text-muted-foreground">{dados.data.blocks.filter(b=>b.status==='available').length} de 9 capítulos com informações disponíveis; lacunas e defasagens são identificadas junto à origem.</p>
      <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Capítulos do relatório" className="flex flex-col gap-1">{dados.data.blocks.map(b=>{const s=textos.data?.find(t=>t.capitulo===b.id);return <Button key={b.id} variant={capitulo===b.id ? 'secondary' : 'ghost'} disabled={salvar.isPending} onClick={()=>{setCapitulo(b.id);setAviso('');salvar.reset();}} className="h-auto justify-start whitespace-normal py-2 text-left"><span>{b.title}<small className="block text-xs font-normal text-muted-foreground">{statusConsideracao(rascunhos[b.id]?.texto ?? s?.texto ?? '',s)}</small></span></Button>;})}</nav>
        <div className="min-w-0 space-y-5">{bloco && <Quadro bloco={bloco} />}
          {textos.isError && <AvisoErroDados erro={textos.error} onTentar={()=>void textos.refetch()} />}
          <div className="space-y-3 border-t pt-4"><h3 className="text-sm font-semibold">Perguntas orientadoras</h3><ul className="space-y-1 text-sm text-muted-foreground">{PERGUNTAS[capitulo]?.map(p=><li key={p}>{p}</li>)}</ul>
            <label htmlFor="rel-consideracoes" className="block text-xs text-muted-foreground">Considerações da Controladoria</label>
            <Textarea id="rel-consideracoes" value={texto} maxLength={20000} rows={6} disabled={!textos.isSuccess || salvar.isPending} onChange={e=>{setRascunhos(r=>({...r,[capitulo]:{texto:e.target.value,versao:r[capitulo] ? r[capitulo].versao : salvo?.updated_at ?? null}}));setAviso('');salvar.reset();}} />
            <p className="text-xs text-muted-foreground">Responsável: {nome ?? 'Usuário conectado'} · {statusConsideracao(texto,salvo)}{texto!==(salvo?.texto ?? '') ? ' · Alterações não salvas' : ''}{salvo ? ` · Salvo em ${new Date(salvo.updated_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}` : ''}</p>
            <div className="flex flex-wrap gap-2"><Button disabled={!textos.isSuccess || salvar.isPending} onClick={()=>salvar.mutate(false)}>Salvar Rascunho</Button><Button variant="outline" disabled={!textos.isSuccess || salvar.isPending || !texto.trim()} onClick={()=>salvar.mutate(true)}>Marcar como Revisado</Button></div>
            {aviso && <p role="status" className="text-sm">{aviso}</p>}
            {salvar.isError && <><AvisoErroDados erro={salvar.error} /><Button variant="outline" disabled={textos.isFetching} onClick={async()=>{
              if (!window.confirm('Recarregar os textos salvos descarta o rascunho deste capítulo. Deseja continuar?')) return;
              const resultado=await textos.refetch();
              if(resultado.isSuccess){setRascunhos(r=>{const next={...r};delete next[capitulo];return next;});salvar.reset();setAviso('Texto salvo recuperado.');}
            }}>Recarregar texto salvo</Button></>}
          </div>
        </div>
      </div>
    </>}
  </section>;
}
