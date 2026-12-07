import { useEffect, useState } from "react";
import { ArrowLeft, History, Loader2, Search } from "lucide-react";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import PropostaApb from "./PropostaApb";
import EstudoApbAnalitico from "./EstudoApbAnalitico";
import { carregarCarteiraEstudoApb } from "@/lib/estudoApbCarga";
import { AvisoErroDados } from "./AvisoErroDados";
import { hostinger } from "@/lib/hostingerClient";
import { carregarUltimaCompetenciaValida } from "@/lib/sinistralidadeValida";
import { linhasEstudoApb, periodoEstudoApb, periodoSelecionadoEstudoApb, PLANOS_ESTUDO_APB, type LinhaEstudoRpc } from "@/lib/estudoApb";
import type { LinhaEmp } from "@/lib/sinistralidadeEmpresas";

export default function EstudoApb({ podeAbrirAntigo = false, iniciarAntigo = false }: { podeAbrirAntigo?: boolean; iniciarAntigo?: boolean }) {
  const [antigo, setAntigo] = useState(iniciarAntigo && podeAbrirAntigo);
  const [antigoAberto, setAntigoAberto] = useState(iniciarAntigo && podeAbrirAntigo);
  const [base, setBase] = useState<{ linhas: LinhaEmp[]; referencia: string; carteira: Awaited<ReturnType<typeof carregarCarteiraEstudoApb>>; meses: number } | null>(null);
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
      const periodo = periodoEstudoApb(ultima.ano, ultima.mes);
      if (controller.signal.aborted) return;
      const inputMes = (v: number) => `${String(v).slice(0, 4)}-${String(v).slice(4)}`;
      setDe(inputMes(periodo.de)); setAte(inputMes(periodo.ate)); setLimite(inputMes(periodo.ate)); setAplicado(periodo);
    })().catch(e => { if (!controller.signal.aborted) { setErro(e); setCarregando(false); } });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!aplicado) return;
    const controller = new AbortController();
    setErro(null); setCarregando(true);
    (async () => {
      const periodo = aplicado;
      const [financeiro, carteira] = await Promise.all([
        hostinger.rpc("sinistralidade_mv_empresas", { p_de: periodo.de, p_ate: periodo.ate, p_empresa: null, p_planos: PLANOS_ESTUDO_APB }).abortSignal(controller.signal),
        carregarCarteiraEstudoApb(periodo.ate, controller.signal),
      ]);
      const { data, error } = financeiro;
      if (error) throw error;
      const linhas = linhasEstudoApb((data ?? []) as LinhaEstudoRpc[]);
      if (!linhas.length) throw new Error("Não foram encontrados movimentos dos planos APB no período válido.");
      const meses = (Math.floor(periodo.ate / 100) - Math.floor(periodo.de / 100)) * 12 + periodo.ate % 100 - periodo.de % 100 + 1;
      if (!controller.signal.aborted) setBase({ linhas, referencia: periodo.label, carteira, meses });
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
      {podeAbrirAntigo && <Tooltip><TooltipTrigger asChild><Button type="button" size="sm" variant="ghost" className="ml-auto" aria-label="Antigo" onClick={() => { setAntigoAberto(true); setAntigo(true); }}><History className="mr-2 h-4 w-4" aria-hidden="true" />Antigo</Button></TooltipTrigger><TooltipContent>Estudo Antigo com base no CSV</TooltipContent></Tooltip>}
    </form>
    <AvisoErroDados erro={erro} onTentar={() => setTentativa(t => t + 1)} />
    {base ? <div className="min-h-0 flex-1"><EstudoApbAnalitico carteira={base.carteira} financeiras={base.linhas} referencia={base.referencia} meses={base.meses} /></div> : carregando ? <div role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando Estudo APB…</div> : null}
    </div>
    {antigoAberto && <div className={antigo ? "min-h-0 flex-1" : "hidden"}><PropostaApb /></div>}
  </div>;
}