import { supabase } from "@/integrations/supabase/client";
import { hostinger } from "./hostingerClient";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import { periodoImagem } from "./procedimentosImagem";
import { arvoreImagem, nomearCidadesIbge, type AgregadoImagem, type VisaoImagemSb } from "./imagemAgrupamento";
import { CAMPOS_IMAGEM_CSV, FONTE_IMAGEM_CSV, ORDEM_IMAGEM_CSV, TAMANHO_PAGINA_IMAGEM_CSV, MSG_IMAGEM_MV_SEM_FUNCAO, gridSomaImagem, linhaImagemCsv, type FonteImagemSoma, type MovimentoImagemCsv, type SomaImagem } from "./imagemCsv";

/** One page of imported image events for the period; asks one extra row to expose Next without counting. */
export async function carregarPaginaImagemCsv(de: string, ate: string, pagina: number, signal: AbortSignal, tamanho = TAMANHO_PAGINA_IMAGEM_CSV) {
  const { inicio, fim } = periodoImagem(de, ate);
  const movimentos: MovimentoImagemCsv[] = [];
  const offset = pagina * tamanho;
  while (movimentos.length < tamanho + 1) {
    signal.throwIfAborted();
    let consulta = supabase.from(FONTE_IMAGEM_CSV).select(CAMPOS_IMAGEM_CSV).gte("bscmp", inicio).lte("bscmp", fim);
    for (const campo of ORDEM_IMAGEM_CSV) consulta = consulta.order(campo);
    const { data, error } = await consulta.range(offset + movimentos.length, offset + tamanho).abortSignal(signal);
    if (error) throw error;
    const lote = (data ?? []) as unknown as MovimentoImagemCsv[];
    if (!lote.length) break;
    movimentos.push(...lote);
  }
  return { linhas: movimentos.slice(0, tamanho).map(linhaImagemCsv), proxima: movimentos.length > tamanho };
}

/** Executor name × summed value for the whole period, always grouped in the database of each source (never from loaded pages). */
export async function carregarSomaImagem(fonte: FonteImagemSoma, de: string, ate: string, signal: AbortSignal) {
  const { inicio, fim } = periodoImagem(de, ate);
  const p = { p_de: inicio, p_ate: fim };
  if (fonte === "mv") {
    const { data, error } = await hostinger.rpc("imagem_mv_por_prestador", { ...p, p_codigos: [...PROCEDIMENTOS_IMAGEM] }).abortSignal(signal);
    if (error) throw error.code === "PGRST202" ? new Error(MSG_IMAGEM_MV_SEM_FUNCAO) : error;
    return gridSomaImagem((data ?? []) as SomaImagem[]);
  }
  if (fonte === "hipo") {
    const { data, error } = await supabase.rpc("imagem_hipo_por_prestador", p).abortSignal(signal);
    if (error) throw error;
    return gridSomaImagem((data ?? []) as SomaImagem[]);
  }
  const { data, error } = await supabase.rpc("imagem_csv_por_prestador", p).abortSignal(signal);
  if (error) throw error;
  return gridSomaImagem(((data ?? []) as { dscrdexe: string | null; soma_vrevt: number | string | null }[]).map(r => ({ nome: r.dscrdexe, soma: r.soma_vrevt })));
}

/** One JSON aggregate over all matching events avoids the Data API's row cap. */
export async function carregarAgrupamentoImagem(fonte: FonteImagemSoma, de: string, ate: string, signal: AbortSignal, executor?: string, visao: VisaoImagemSb = "cidade") {
  const { inicio, fim } = periodoImagem(de, ate);
  if (fonte === "sb") {
    const { data, error } = await supabase.rpc("imagem_sb_por_executor", { p_de: inicio, p_ate: fim, p_visao: visao, p_executor: executor ?? null }).abortSignal(signal);
    if (error) throw error;
    return arvoreImagem((data ?? []) as unknown as AgregadoImagem[]);
  }
  if (fonte === "mv") {
    const solicitante = visao === "solicitante";
    const funcao = solicitante ? "imagem_mv_agrupamento_solicitante" : "imagem_mv_agrupamento_v3";
    const { data, error } = await hostinger.rpc(funcao, { p_de: inicio, p_ate: fim, p_codigos: [...PROCEDIMENTOS_IMAGEM], p_executor: executor ?? null }).abortSignal(signal);
    if (error) throw error.code === "PGRST202" ? new Error(solicitante
      ? "A visão Solicitante da MV aguarda a instalação da função imagem_mv_agrupamento_solicitante na Hostinger. A visão Cidade e os totais do grid principal continuam disponíveis."
      : "O agrupamento de Exames Imagem MV aguarda a instalação da função imagem_mv_agrupamento_v3 na Hostinger, que busca a cidade do beneficiário no cadastro de beneficiários. Os totais do grid principal continuam disponíveis.") : error;
    if (solicitante) return arvoreImagem((data ?? []) as AgregadoImagem[]);
    const nomes = (await import("@/data/ibgeMunicipiosCodigo.json")).default as Record<string, string>;
    return arvoreImagem(nomearCidadesIbge((data ?? []) as AgregadoImagem[], nomes));
  }
  const { data, error } = await supabase.rpc("imagem_agrupamento", { p_fonte: fonte, p_de: inicio, p_ate: fim }).abortSignal(signal);
  if (error) throw error;
  return arvoreImagem((data ?? []) as unknown as AgregadoImagem[]);
}
