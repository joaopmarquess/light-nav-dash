// Carga do Relatório de Controladoria no modelo de nove seções: só lê as fontes que as telas de origem já usam.
import { supabase } from "@/integrations/supabase/client";
import { hostinger } from "@/lib/hostingerClient";
import { loadDreHostinger, loadMesesDemonstracoes } from "@/control/dreHostinger";
import type { DreVisao } from "@/control/dreTrimestres";
import { aplicarRealizadoMv, type OrcRow } from "@/control/orcamentoDre";
import { mergeOrcamento } from "@/control/orcamentoLocal";
import { projetarPorVariacaoMedia } from "@/control/projecaoOrcamento";
import type { DreHRow } from "@/control/dreHostinger";
import type { ControladoriaReport } from "./controladoriaDados";
import { carregarUltimaCompetenciaValida } from "@/lib/sinistralidadeValida";
import { montarCapitulos, SEM_CONTRATACAO, ultimos12Meses, type DadosCarteira, type DadosSinistralidade } from "./controladoriaCapitulos";
import { periodosRelatorio } from "./controladoriaTrimestral";
import { periodosEdicao } from "./controladoriaEdicao";
import { somarTotaisMovimentacao } from "./movimentacaoCarga";
import { resumoMovimentacao } from "./movimentacaoResumo";

async function rpc(nome: string, args: Record<string, unknown>): Promise<Record<string, unknown>[]> {
  const { data, error } = await hostinger.rpc(nome, args);
  if (error) throw new Error(error.message);
  return data === null ? [] : Array.isArray(data) ? data : [data];
}

/** Executa as tarefas em lotes pequenos, para não abrir dezenas de consultas simultâneas na base externa. */
async function emLotes<T>(tarefas: (() => Promise<T>)[], tamanho = 4): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < tarefas.length; i += tamanho) out.push(...await Promise.all(tarefas.slice(i, i + tamanho).map((t) => t())));
  return out;
}

/** Carteira dos 12 meses até `fim`: mesmos totais de Movimentação e vidas (carteira_trial_geo) no último dia de cada mês. */
async function carregarCarteira(fim: string): Promise<DadosCarteira> {
  const meses = ultimos12Meses(fim);
  const antes = new Date(`${meses[0].de}T00:00:00Z`); antes.setUTCDate(antes.getUTCDate() - 1);
  const datas = [antes.toISOString().slice(0, 10), ...meses.map((m) => m.ate)];
  const [vidas, totais, siglas] = await Promise.all([
    emLotes(datas.map((d) => async () => (await rpc("carteira_trial_geo", { p_data: d })).reduce((t, r) => t + Number(r.ativos ?? 0), 0))),
    emLotes(meses.map((m) => async () => {
      const linhas = await rpc("carteira_movimentacao_totais", { p_de: m.de, p_ate: m.ate });
      if (!linhas.length) throw new Error("Totais de movimentação não retornados.");
      return linhas[0];
    })),
    rpc("carteira_trial_siglas", { p_data: fim, p_q: null, p_empresa: null, p_cidade: null }),
  ]);
  return {
    fechamentos: datas.map((data, i) => ({ data, vidas: vidas[i] })),
    fluxos: meses.map((m, i) => {
      const t = somarTotaisMovimentacao([totais[i]]), r = resumoMovimentacao(t.e, t.s, t.r, t.tp, t.tm);
      return { mes: m.mes, vendas: t.e, cancelamentos: t.s, reativacoes: t.r, transferenciasLiquidas: r.transferenciasLiquidas, crescimento: r.crescimento };
    }),
    contratacao: siglas.map((r) => ({ sigla: String(r.sigla), vidas: Number(r.vidas ?? 0) })),
  };
}

/**
 * Sinistralidade dos 12 meses até a menor entre a competência do relatório e a última válida (despesas acima de R$ 20 milhões),
 * por contratação (evolucao_produtos_financeiro), com as vidas da Carteira por contratação no último dia de cada mês.
 */
export async function carregarSinistralidade(fim: string): Promise<DadosSinistralidade | null> {
  const u = await carregarUltimaCompetenciaValida();
  if (!u) return null;
  const ultimaValida = `${u.ano}-${String(u.mes).padStart(2, "0")}`;
  const alvo = ultimaValida < fim.slice(0, 7) ? ultimaValida : fim.slice(0, 7);
  const [a, m] = alvo.split("-").map(Number);
  const meses = ultimos12Meses(new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10));
  const aaaamm = (mes: string) => Number(mes.replace("-", ""));
  const [fin, vidas] = await Promise.all([
    rpc("evolucao_produtos_financeiro", { p_de: aaaamm(meses[0].mes), p_ate: aaaamm(meses[11].mes) }),
    emLotes(meses.map((x) => () => rpc("carteira_trial_siglas", { p_data: x.ate, p_q: null, p_empresa: null, p_cidade: null }).catch(() => null))),
  ]);
  const sigla = (v: unknown) => String(v ?? "").trim().toUpperCase() || SEM_CONTRATACAO;
  return {
    ultimaValida,
    meses: meses.map((x, i) => {
      const porSigla: Record<string, { rec: number; desp: number }> = {};
      for (const r of fin) {
        if (`${r.nr_ano}-${String(r.nr_mes).padStart(2, "0")}` !== x.mes) continue;
        const s = (porSigla[sigla(r.sigla)] ??= { rec: 0, desp: 0 });
        s.rec += Number(r.rec_total) || 0; s.desp += Number(r.desp_total) || 0;
      }
      const linhas = vidas[i];
      return { mes: x.mes, porSigla, vidas: linhas?.length ? Object.fromEntries(linhas.map((r) => [sigla(r.sigla), Number(r.vidas ?? 0)])) : null };
    }).filter((x) => Object.keys(x.porSigla).length > 0),
  };
}

/** Orçamento como em Control › Orçamento 2026: banco + complemento local, realizado do balancete e projeção dos meses abertos. */
async function carregarOrcamento(ano: number, mv: DreHRow[], ultimoFechado: number): Promise<OrcRow[] | null> {
  if (ano !== 2026) return null;
  const { data, error } = await supabase.from("orcamento_2026").select("*").order("item").order("nr_mes");
  if (error) throw error;
  const linhas = mergeOrcamento((data ?? []).map((r) => ({ item: r.item || "", mes: Number(r.nr_mes) || 0, previsto: Number(r.previsto) || 0, realizado: Number(r.realizado) || 0, projetado: Number((r as { projetado?: number }).projetado) || 0 })));
  return projetarPorVariacaoMedia(aplicarRealizadoMv(linhas, mv), ultimoFechado);
}

export async function carregarCapitulos(visao: DreVisao, ano: number, referencia?: number): Promise<ControladoriaReport> {
  const meses = await loadMesesDemonstracoes(ano);
  const periodos = referencia === undefined ? periodosRelatorio(visao, ano, meses) : periodosEdicao({ ano, tipo: visao, referencia }, meses);
  if (!periodos.periodos.length) throw new Error(`Ainda não há ${visao === "Mensal" ? "mês realizado" : "trimestre fechado"} em ${ano}.`);
  const fim = periodos.periodos[periodos.periodos.length - 1].fim;
  const [rows, carteira, sinistralidade] = await Promise.all([loadDreHostinger(ano, meses), carregarCarteira(fim).catch(() => null), carregarSinistralidade(fim).catch(() => null)]);
  const orcamento = await carregarOrcamento(ano, rows, meses.length ? Math.max(...meses) : 0).catch(() => null);
  return montarCapitulos({ ano, periodos, rows, orcamento, carteira, sinistralidade });
}
