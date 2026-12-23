import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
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
import Quadro from './RelatorioControladoriaQuadro';
import RelatorioControladoriaIntegral from './RelatorioControladoriaIntegral';
import PdfPreview from '@/components/PdfPreview';
import { prepararRelatorioFinal, type RelatorioFinal } from './relatorio/controladoriaFinal';
import { comporPdfRelatorioFinal } from './relatorio/controladoriaPdfFinal';

export default function RelatorioControladoriaEdicao() {
  const { user, nome } = useAuth();
  const cache=useQueryClient();
  const rolagem=useRef<HTMLElement>(null);
  const [mostrarTopo,setMostrarTopo]=useState(false);
  const [tipo,setTipo]=useState<DreVisao>('Mensal');
  const [referencia,setReferencia]=useState('');
  const [aplicado,setAplicado]=useState<ConfiguracaoRelatorio | null>(null);
  const [capitulo,setCapitulo]=useState('orcamento-resultado');
  const [rascunhos,setRascunhos]=useState<Record<string,{texto:string;versao:string|null}>>({});
  const [aviso,setAviso]=useState('');
  const [integral,setIntegral]=useState(false);
  const [pdfFinal,setPdfFinal]=useState<RelatorioFinal | null>(null);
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
    setRascunhos({});setAviso('');setAplicado(c);setIntegral(false);setCapitulo('orcamento-resultado');salvar.reset();
  };
  const bloco=dados.data?.blocks.find(b=>b.id===capitulo);
  const ocupado=dados.isFetching || salvar.isPending;
  return <div className="relative h-full min-h-0">
  <section ref={rolagem} onScroll={e=>setMostrarTopo(e.currentTarget.scrollTop > 200)} aria-label="Edição do novo relatório" className="h-full min-h-0 w-full space-y-4 overflow-y-auto overscroll-contain pr-2 pb-8">
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-36"><label htmlFor="rel-exercicio" className="mb-1 block text-xs text-muted-foreground">Exercício</label><Select value="2026" disabled><SelectTrigger id="rel-exercicio"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="2026">2026</SelectItem></SelectContent></Select></div>
      <div className="w-40"><label htmlFor="rel-tipo" className="mb-1 block text-xs text-muted-foreground">Tipo de relatório</label><Select value={tipo} disabled={ocupado} onValueChange={v=>{setTipo(v as DreVisao);setReferencia('');}}><SelectTrigger id="rel-tipo"><SelectValue /></SelectTrigger><SelectContent>{['Mensal','Trimestral'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
      <div className="w-48"><label htmlFor="rel-referencia" className="mb-1 block text-xs text-muted-foreground">{tipo==='Mensal' ? 'Competência mensal' : 'Trimestre'}</label><Select value={ref} disabled={ocupado || !opcoes.length} onValueChange={setReferencia}><SelectTrigger id="rel-referencia"><SelectValue placeholder="Sem período fechado" /></SelectTrigger><SelectContent>{opcoes.map(o=><SelectItem key={o.valor} value={o.valor}>{o.rotulo}</SelectItem>)}</SelectContent></Select></div>
      <Button disabled={!ref || !user || ocupado} onClick={carregar}>{dados.isFetching ? 'Carregando relatório…' : 'Carregar Relatório'}</Button>
    </div>
    {meses.isError && <AvisoErroDados erro={meses.error} onTentar={()=>void meses.refetch()} />}
    {meses.isSuccess && !opcoes.length && <p className="text-sm">Ainda não há período fechado disponível.</p>}
    {dados.isError && <AvisoErroDados erro={dados.error} onTentar={()=>void dados.refetch()} />}
    {aplicado && dados.data && <>
      <p className="text-sm">Período aplicado: {dados.data.period.de.split('-').reverse().join('/')} a {dados.data.period.ate.split('-').reverse().join('/')} · Dados atualizados em {new Date(dados.data.generatedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (Brasília).</p>
      <div role="group" aria-label="Modo de leitura do novo relatório" className="flex flex-wrap gap-2">
        <Button variant={!integral ? 'secondary' : 'outline'} aria-pressed={!integral} onClick={()=>setIntegral(false)}>Editar capítulos</Button>
        <Button variant={integral ? 'secondary' : 'outline'} aria-pressed={integral} onClick={()=>setIntegral(true)}>Visualização integral</Button>
        {integral && <Button disabled={ocupado || !textos.isSuccess || textos.isFetching} onClick={()=>setPdfFinal(prepararRelatorioFinal(dados.data!,textos.data ?? [],rascunhos,nome ?? 'Usuário conectado'))}>Gerar PDF final</Button>}
      </div>
      {integral && <p className="text-xs text-muted-foreground">O PDF final usa o conteúdo aplicado e as considerações exibidas, inclusive rascunhos identificados como não salvos. Gerar o PDF não salva nem revisa textos.</p>}
      {integral ? <>
        {textos.isError && <AvisoErroDados erro={textos.error} onTentar={()=>void textos.refetch()} />}
        <RelatorioControladoriaIntegral relatorio={dados.data} tipo={aplicado.tipo} responsavel={nome ?? 'Usuário conectado'} consideracoes={textos.data ?? []} rascunhos={rascunhos} textosDisponiveis={textos.isSuccess} onEditar={id=>{setCapitulo(id);setIntegral(false);setAviso('');salvar.reset();}} />
      </> : <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Capítulos do relatório" className="flex flex-col gap-1">{dados.data.blocks.map((b,i)=>{const faixa=['border-l-primary','border-l-[hsl(var(--chart-2))]','border-l-[hsl(var(--chart-op))]','border-l-[hsl(var(--chart-4))]'][i%4];const s=textos.data?.find(t=>t.capitulo===b.id);return <Button key={b.id} variant={capitulo===b.id ? 'secondary' : 'ghost'} disabled={salvar.isPending} onClick={()=>{setCapitulo(b.id);setAviso('');salvar.reset();}} className={`h-auto justify-start whitespace-normal rounded-md border border-border border-l-4 ${faixa} py-2 text-left`}><span>{b.title}<small className="block text-xs font-normal text-muted-foreground">{statusConsideracao(rascunhos[b.id]?.texto ?? s?.texto ?? '',s)}</small></span></Button>;})}</nav>
        <div className="min-w-0 space-y-5">{bloco && <Quadro bloco={bloco} />}
          {textos.isError && <AvisoErroDados erro={textos.error} onTentar={()=>void textos.refetch()} />}
          <div className="space-y-3 rounded-lg border border-border border-l-4 border-l-primary/50 bg-card p-5 shadow-sm"><h3 className="text-sm font-semibold">Perguntas orientadoras</h3><ul className="space-y-1 text-sm text-muted-foreground">{PERGUNTAS[capitulo]?.map(p=><li key={p}>{p}</li>)}</ul>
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
      </div>}
    </>}
    {pdfFinal && <PdfPreview build={async()=>(await comporPdfRelatorioFinal(pdfFinal)).doc} fileName={`Relatorio_Controladoria_Final_${pdfFinal.period.de}_${pdfFinal.period.ate}.pdf`} onClose={()=>setPdfFinal(null)} />}
  </section>
  {mostrarTopo && <Button type="button" size="icon" variant="ghost" aria-label="Voltar ao topo do relatório" title="Voltar ao topo" className="absolute bottom-4 left-1/2 z-20 h-14 w-14 -translate-x-1/2 rounded-full border-2 border-primary bg-transparent text-primary shadow-none hover:bg-transparent hover:text-primary/80" onClick={()=>rolagem.current?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})}><ArrowUp className="!h-8 !w-8" aria-hidden="true" /></Button>}
  </div>;
}
