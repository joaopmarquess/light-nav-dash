import { useMemo, useState } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { ChevronRight, ChevronDown, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AvisoErroDados } from './AvisoErroDados';
import { carregarAgrupamentoImagem } from '@/lib/imagemCsvCarga';
import { FONTES_IMAGEM_SOMA, type FonteImagemSoma } from '@/lib/imagemCsv';
import { limitarCargaImagem, linhasVisiveisImagem, NOTA_AGRUPAMENTO_IMAGEM, VISOES_IMAGEM_SB, type VisaoImagemSb } from '@/lib/imagemAgrupamento';
const moeda = new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2});
const quantidade = (v: number | null) => v === null ? 'Indisponível' : v.toLocaleString('pt-BR');
export default function ImagemAgrupamento({fonte,de,ate,onFechar}:{fonte:FonteImagemSoma;de:string;ate:string;onFechar:()=>void}) {
 const [abertos,setAbertos] = useState<Set<string>>(new Set());
 const [visao,setVisao] = useState<VisaoImagemSb>('cidade');
 const carregarNaFila = useMemo(()=>limitarCargaImagem(3),[]);
 const rotulo = FONTES_IMAGEM_SOMA[fonte].rotulo;
 const nivel2 = fonte !== 'hipo' ? VISOES_IMAGEM_SB.find(v=>v.id===visao)!.nivel : 'Cidade do beneficiário';
 const query = useQuery({queryKey:['imagem-agrupamento-v8',fonte,de,ate,visao],staleTime:300_000,retry:false,queryFn:({signal})=>carregarAgrupamentoImagem(fonte,de,ate,signal,undefined,visao)});
 const cargaPorExecutor = fonte !== 'hipo';
 const executores = cargaPorExecutor ? (query.data?.executores ?? []) : [];
 const detalhes = useQueries({queries:executores.map(no=>({queryKey:['imagem-executor',fonte,de,ate,visao,no.nome],staleTime:300_000,retry:false,queryFn:({signal}:{signal:AbortSignal})=>carregarNaFila(()=>carregarAgrupamentoImagem(fonte,de,ate,signal,no.nome,visao),signal)}))});
 const porId = new Map(executores.map((no,i)=>[no.id,detalhes[i]]));
 const nos = (query.data?.executores ?? []).map(no=>porId.get(no.id)?.data?.executores[0] ?? no);
 const abertosCarregados = new Set([...abertos].filter(id=>!cargaPorExecutor || !porId.has(id) || porId.get(id)?.isSuccess));
 const linhas = linhasVisiveisImagem(nos,abertosCarregados);
 function alternar(id:string) { setAbertos(anterior=>{const novo = new Set(anterior);if(novo.has(id))novo.delete(id);else novo.add(id);return novo;}); }
 return <Dialog open onOpenChange={aberto=>{if(!aberto)onFechar();}}><DialogContent className="flex h-[85vh] max-w-[95vw] flex-col gap-2 p-4">
  <DialogTitle>{rotulo} · Agrupamento</DialogTitle>
  <DialogDescription className="text-xs">{de.split('-').reverse().join('/')} a {ate.split('-').reverse().join('/')} · Executor → {nivel2} → Procedimento.{' '}{NOTA_AGRUPAMENTO_IMAGEM[fonte]}</DialogDescription>
  {fonte !== 'hipo' && <div className="facchini-field flex w-fit flex-col"><span id="imagem-visao-rotulo" className="facchini-field-label">Nível 2</span><div role="group" aria-labelledby="imagem-visao-rotulo" className="flex w-fit">{VISOES_IMAGEM_SB.map(v=><button key={v.id} type="button" aria-pressed={visao===v.id} onClick={()=>setVisao(v.id)} className="h-8 px-3 text-xs">{v.rotulo}</button>)}</div></div>}
  {query.isError && <AvisoErroDados erro={query.error} onTentar={()=>void query.refetch()}/>}
  {detalhes.some(d=>d.isFetching) && <span role="status" className="text-xs text-muted-foreground">Carregando níveis… {detalhes.filter(d=>d.isSuccess).length} de {detalhes.length} executores</span>}
  {detalhes.filter(d=>d.isError).map((d,i)=><AvisoErroDados key={i} erro={d.error} onTentar={()=>void d.refetch()}/>)}
  <div className="min-h-0 flex-1 overflow-auto" aria-label={`Agrupamento de ${rotulo}`} tabIndex={0}>
   <table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-muted"><tr><th className="border-b border-border p-2 text-left">Rótulos de Linha</th><th className="border-b border-border p-2 text-right whitespace-nowrap">Soma do valor</th><th className="border-b border-border p-2 text-right whitespace-nowrap" title="Contagem distinta de beneficiários em cada nível; procedimentos repetidos não aumentam vidas e os subtotais não se somam.">Vidas distintas</th></tr></thead>
   <tbody>{query.isFetching ? <tr><td colSpan={3} className="p-4"><span role="status" className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin"/>Carregando agrupamento…</span></td></tr> : query.isError ? null : !linhas.length ? <tr><td colSpan={3} className="p-4 text-muted-foreground">Nenhum registro no período.</td></tr> : linhas.map(({no,nivel})=><tr key={no.id} className={`border-b border-border hover:bg-muted/30 ${nivel<2?'font-semibold':''}`}><td className="py-1.5 pr-2" style={{paddingLeft:8+nivel*24}}>{no.filhos.length ? <button type="button" className="flex items-center gap-1 text-left" aria-expanded={abertos.has(no.id)} onClick={()=>alternar(no.id)}>{abertos.has(no.id)?<ChevronDown className="h-3 w-3 shrink-0"/>:<ChevronRight className="h-3 w-3 shrink-0"/>}{no.nome}</button>:<span className="pl-4">{no.nome}</span>}</td><td className="p-2 text-right tabular-nums whitespace-nowrap">{moeda.format(no.valor)}</td><td className="p-2 text-right tabular-nums whitespace-nowrap">{quantidade(no.beneficiarios)}</td></tr>)}</tbody>
   {query.isSuccess && !query.isFetching && <tfoot className="sticky bottom-0 bg-muted font-semibold"><tr><td className="border-t border-border p-2">Total</td><td className="border-t border-border p-2 text-right tabular-nums">{moeda.format(query.data.total)}</td><td className="border-t border-border p-2 text-right tabular-nums">{quantidade(query.data.beneficiarios)}</td></tr></tfoot>}
   </table>
  </div>
 </DialogContent></Dialog>;
}
