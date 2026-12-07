import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import PropostaApb from "./PropostaApb";
import { AvisoErroDados } from "./AvisoErroDados";
import { hostinger } from "@/lib/hostingerClient";
import { carregarUltimaCompetenciaValida } from "@/lib/sinistralidadeValida";
import { linhasEstudoApb, periodoEstudoApb, PLANOS_ESTUDO_APB, type LinhaEstudoRpc } from "@/lib/estudoApb";
import type { LinhaEmp } from "@/lib/sinistralidadeEmpresas";

export default function EstudoApb() {
  const [base, setBase] = useState<{ linhas: LinhaEmp[]; referencia: string } | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setErro(null);
    (async () => {
      const ultima = await carregarUltimaCompetenciaValida();
      if (!ultima) throw new Error("Nenhuma competência válida encontrada na Sinistralidade.");
      const periodo = periodoEstudoApb(ultima.ano, ultima.mes);
      const { data, error } = await hostinger.rpc("sinistralidade_mv_empresas", { p_de: periodo.de, p_ate: periodo.ate, p_empresa: null, p_planos: PLANOS_ESTUDO_APB }).abortSignal(controller.signal);
      if (error) throw error;
      const linhas = linhasEstudoApb((data ?? []) as LinhaEstudoRpc[]);
      if (!linhas.length) throw new Error("Não foram encontrados movimentos dos planos APB no período válido.");
      if (!controller.signal.aborted) setBase({ linhas, referencia: periodo.label });
    })().catch(e => { if (!controller.signal.aborted) setErro(e); });
    return () => controller.abort();
  }, [tentativa]);
  if (erro) return <div><h2 className="mb-3 text-xl font-semibold">Estudo APB</h2><AvisoErroDados erro={erro} onTentar={() => setTentativa(t => t + 1)} /></div>;
  if (!base) return <div role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando Estudo APB…</div>;
  return <PropostaApb estudo baseExterna={base.linhas} referencia={base.referencia} />;
}