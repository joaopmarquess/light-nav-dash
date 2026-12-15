import { hostinger } from "./hostingerClient";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import { periodoImagem } from "./procedimentosImagem";
import { CAMPOS_IMAGEM_CSV, FONTE_IMAGEM_CSV, ORDEM_IMAGEM_CSV, TAMANHO_PAGINA_IMAGEM_CSV, linhaImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";

/** One page of guide lines for the file's procedures; asks one extra row to expose Next without counting. */
export async function carregarPaginaImagemCsv(de: string, ate: string, pagina: number, signal: AbortSignal, tamanho = TAMANHO_PAGINA_IMAGEM_CSV) {
  const { inicio, fim } = periodoImagem(de, ate);
  const movimentos: MovimentoImagemCsv[] = [];
  const offset = pagina * tamanho;
  while (movimentos.length < tamanho + 1) {
    signal.throwIfAborted();
    let consulta = hostinger.from(FONTE_IMAGEM_CSV).select(CAMPOS_IMAGEM_CSV)
      .gte("dt_competencia", inicio).lte("dt_competencia", fim).in("cd_procedimento", [...PROCEDIMENTOS_IMAGEM]);
    for (const campo of ORDEM_IMAGEM_CSV) consulta = consulta.order(campo);
    const { data, error } = await consulta.range(offset + movimentos.length, offset + tamanho).abortSignal(signal);
    if (error) throw error;
    const lote = (data ?? []) as unknown as MovimentoImagemCsv[];
    if (!lote.length) break;
    movimentos.push(...lote);
  }
  return { linhas: movimentos.slice(0, tamanho).map(linhaImagemCsv), proxima: movimentos.length > tamanho };
}
