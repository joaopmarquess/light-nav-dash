import { supabase } from "@/integrations/supabase/client";
import { periodoImagem } from "./procedimentosImagem";
import { CAMPOS_IMAGEM_CSV, FONTE_IMAGEM_CSV, ORDEM_IMAGEM_CSV, TAMANHO_PAGINA_IMAGEM_CSV, linhaImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";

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
