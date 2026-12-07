import { useEffect, useState } from "react";
import { ArrowLeft, FilePlus2, History, Loader2, Search, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import PropostaApb from "./PropostaApb";
import EstudoApbAnalitico from "./EstudoApbAnalitico";
import EstudoApbBeneficiarios from "./EstudoApbBeneficiarios";
import EstudoApbNovaProposta from "./EstudoApbNovaProposta";
import { carregarCarteiraEstudoApb, carregarSinistralidadeEstudoApb } from "@/lib/estudoApbCarga";
import { AvisoErroDados } from "./AvisoErroDados";
import { carregarUltimaCompetenciaValida } from "@/lib/sinistralidadeValida";
import { periodoEstudoApb, periodoSelecionadoEstudoApb, PERIODO_PADRAO_ESTUDO_APB } from "@/lib/estudoApb";

export default function EstudoApb({ podeAbrirAntigo = false, iniciarAntigo = false }: { podeAbrirAntigo?: boolean; iniciarAntigo?: boolean }) {
  const [antigo, setAntigo] = useState(iniciarAntigo && podeAbrirAntigo);
  const [listaAberta, setListaAberta] = useState(false);
  const [propostaAberta, setPropostaAberta] = useState(false);
  const [antigoAberto, setAntigoAberto] = useState(iniciarAntigo && podeAbrirAntigo);
  const [base, setBase] = useState<{ sinistralidade: Awaited<ReturnType<typeof carregarSinistralidadeEstudoApb>>; referencia: string; carteira: Awaited<ReturnType<typeof carregarCarteiraEstudoApb>> } | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [tentativa, setTentativa] = useState(0);
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [limite, setLimite] = useState("");
  const [aplicado, setAplicado] = useState<ReturnType<typeof periodoEstudoApb> | null>(null);
  const [carregando, setCarregando] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setErro(null);
    (async () => {
      const ultima = await carregarUltimaCompetenciaValida();
      if (!ultima) throw new Error("Nenhuma competência válida encontrada na Sinistralidade.");
      const periodo = PERIODO_PADRAO_ESTUDO_APB;
      if (controller.signal.aborted) return;
      const inputMes = (v: number) => `${String(v).slice(0, 4)}-${String(v).slice(4)}`;
      setDe(inputMes(periodo.de)); setAte(inputMes(periodo.ate)); setLimite(inputMes(ultima.ano * 100 + ultima.mes)); setAplicado(periodo);
    })().catch(e => { if (!controller.signal.aborted) { setErro(e); setCarregando(false); } });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!aplicado) return;
    const controller = new AbortController();
    setErro(null); setCarregando(true);
    (async () => {
      const periodo = aplicado;
      const carteira = await carregarCarteiraEstudoApb(periodo.ate, controller.signal);
      const sinistralidade = await carregarSinistralidadeEstudoApb(periodo.de, periodo.ate, carteira.planosPorMatricula, controller.signal, carteira.matriculasPorId);
      if (!controller.signal.aborted) setBase({ sinistralidade, referencia: periodo.label, carteira });
    })().catch(e => { if (!controller.signal.aborted) setErro(e); }).finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
  }, [tentativa, aplicado]);
  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    try { setAplicado(periodoSelecionadoEstudoApb(de, ate, limite)); }
    catch (e) { setErro(e); }
  };
  return <div className="flex h-full min-h-0 flex-col gap-2">
    {antigo ? <div className="flex shrink-0 items-center gap-3 border-b border-border pb-2"><Button size="sm" variant="ghost" onClick={() => setAntigo(false)}><ArrowLeft className="mr-2 h-4 w-4" />Voltar ao Estudo APB</Button><span className="text-sm text-muted-foreground">Estudo Antigo · CSV</span></div> : null}
    <div className={antigo ? "hidden" : "flex min-h-0 flex-1 flex-col gap-2"}>
    <form onSubmit={buscar} className="flex shrink-0 flex-wrap items-end gap-3 border-b border-border pb-2">
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">De<input aria-label="De" type="month" required value={de} max={limite || undefined} onChange={e => setDe(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground" /></label>
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">Até<input aria-label="Até" type="month" required value={ate} max={limite || undefined} onChange={e => setAte(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground" /></label>
      <Button type="submit" size="sm" disabled={carregando || !limite}>{carregando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}Buscar</Button>
      <Button type="button" size="sm" variant={listaAberta ? "secondary" : "ghost"} disabled={!base || carregando} onClick={() => { setPropostaAberta(false); setListaAberta(v => !v); }}><Users className="mr-2 h-4 w-4" />Beneficiários</Button>
      <Tooltip><TooltipTrigger asChild><Button type="button" size="sm" variant={propostaAberta ? "secondary" : "ghost"} aria-label="Nova proposta" disabled={!base || carregando} onClick={() => { setListaAberta(false); setPropostaAberta(v => !v); }}><FilePlus2 className="h-4 w-4" aria-hidden="true" /></Button></TooltipTrigger><TooltipContent>Nova proposta</TooltipContent></Tooltip>
      {podeAbrirAntigo && <Tooltip><TooltipTrigger asChild><Button type="button" size="sm" variant="ghost" className="ml-auto" aria-label="Antigo" onClick={() => { setAntigoAberto(true); setAntigo(true); }}><History className="mr-2 h-4 w-4" aria-hidden="true" />Antigo</Button></TooltipTrigger><TooltipContent>Estudo Antigo com base no CSV</TooltipContent></Tooltip>}
    </form>
    <AvisoErroDados erro={erro} onTentar={() => setTentativa(t => t + 1)} />
    {base ? <><div className={listaAberta || propostaAberta ? "hidden" : "min-h-0 flex-1"}><EstudoApbAnalitico carteira={base.carteira} sinistralidade={base.sinistralidade} referencia={base.referencia} /></div><div className={listaAberta ? "min-h-0 flex-1" : "hidden"}><EstudoApbBeneficiarios beneficiarios={base.carteira.beneficiarios} mensalidades={base.sinistralidade.mensalidades} refCarteira={base.carteira.ref} referencia={base.referencia} onVoltar={() => setListaAberta(false)} /></div><div className={propostaAberta ? "min-h-0 flex-1" : "hidden"}><EstudoApbNovaProposta resultado={base.carteira.novaProposta} atual={base.carteira.propostaAtual} refCarteira={base.carteira.ref} onVoltar={() => setPropostaAberta(false)} /></div></> : carregando ? <div role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando Estudo APB…</div> : null}
    </div>
    {antigoAberto && <div className={antigo ? "min-h-0 flex-1" : "hidden"}><PropostaApb /></div>}
  </div>;
}