import { hostinger } from "./hostingerClient";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import { periodoImagem } from "./procedimentosImagem";
import { CAMPOS_IMAGEM_CSV, PRESTADORES_IMAGEM_CSV, TAMANHO_PAGINA_IMAGEM_CSV, linhaImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";

/** One page of guide lines for the file's procedures and providers; asks one extra row to expose Next without counting. */
export async function carregarPaginaImagemCsv(de: string, ate: string, pagina: number, signal: AbortSignal, tamanho = TAMANHO_PAGINA_IMAGEM_CSV) {
  const { inicio, fim } = periodoImagem(de, ate);
  const movimentos: MovimentoImagemCsv[] = [];
  const offset = pagina * tamanho;
  while (movimentos.length < tamanho + 1) {
    signal.throwIfAborted();
    const { data, error } = await hostinger.from("assistencial").select(CAMPOS_IMAGEM_CSV)
      .gte("bscmp", inicio).lte("bscmp", fim).in("cdamb", [...PROCEDIMENTOS_IMAGEM]).in("cdcrdexe", [...PRESTADORES_IMAGEM_CSV])
      .order("ideAssist").range(offset + movimentos.length, offset + tamanho).abortSignal(signal);
    if (error) throw error;
    const lote = (data ?? []) as unknown as MovimentoImagemCsv[];
    if (!lote.length) break;
    movimentos.push(...lote);
  }
  return { linhas: movimentos.slice(0, tamanho).map(linhaImagemCsv), proxima: movimentos.length > tamanho };
}
