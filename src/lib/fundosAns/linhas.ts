import type { LinhaPdf } from "./extrato";
interface ItemTexto { str: string; transform: number[] }
/** Agrupa os textos de uma página do PDF em linhas (mesma altura ±2) com células da esquerda para a direita. */
export function linhasDoConteudo(pagina: number, itens: ItemTexto[]): LinhaPdf[] {
  const grupos: { y: number; cel: [number, string][] }[] = [];
  for (const it of itens) {
    if (!it.str?.trim()) continue;
    const y = it.transform[5]; let g = grupos.find((x) => Math.abs(x.y - y) <= 2);
    if (!g) { g = { y, cel: [] }; grupos.push(g); }
    g.cel.push([it.transform[4], it.str]);
  }
  return grupos.sort((a, b) => b.y - a.y).map((g) => ({ pagina, celulas: g.cel.sort((a, b) => a[0] - b[0]).map((c) => c[1]) }));
}
