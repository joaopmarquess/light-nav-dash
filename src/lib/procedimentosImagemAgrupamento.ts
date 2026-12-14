import type { linhasImagem } from "./procedimentosImagem";

export const NIVEIS_AGRUPAMENTO_IMAGEM = ["Cidade do Executor", "Nome do Executor", "Cidade do Solicitante", "Cidade do Beneficiário"] as const;
export type GrupoImagem = { chave: string; nome: string; nivel: number; valor: number; eventos: number; semValor: number; filhos: GrupoImagem[] };
type No = { nome: string; centavos: number; eventos: number; semValor: number; filhos: Map<string, No> };
type Linha = ReturnType<typeof linhasImagem>[number];
const indices = [7, 6, 10, 4];
const novo = (nome: string): No => ({ nome, centavos: 0, eventos: 0, semValor: 0, filhos: new Map() });

/** Consume complete pages incrementally: never retain the full demographic grid. */
export function acumuladorAgrupamentoImagem() {
  const raiz = novo("Total");
  function adicionar(linhas: Linha[]) {
    for (const linha of linhas) {
      const centavos = linha.valorEvento === null ? 0 : Math.round(linha.valorEvento * 100);
      let no = raiz;
      for (let nivel = 0; nivel <= indices.length; nivel++) {
        no.centavos += centavos; no.eventos++; no.semValor += linha.valorEvento === null ? 1 : 0;
        if (nivel === indices.length) break;
        const nome = linha.valores[indices[nivel]];
        if (!no.filhos.has(nome)) no.filhos.set(nome, novo(nome));
        no = no.filhos.get(nome)!;
      }
    }
  }
  function grupos(no: No, caminho: string[]): GrupoImagem[] {
    return [...no.filhos.values()].sort((a, b) => b.centavos - a.centavos || a.nome.localeCompare(b.nome, "pt-BR"))
      .map(filho => { const proximo = [...caminho, filho.nome]; return { chave: JSON.stringify(proximo), nome: filho.nome,
        nivel: caminho.length + 1, valor: filho.centavos / 100, eventos: filho.eventos, semValor: filho.semValor,
        filhos: grupos(filho, proximo) }; });
  }
  return { adicionar, resultado: () => ({ grupos: grupos(raiz, []), total: raiz.centavos / 100, eventos: raiz.eventos, semValor: raiz.semValor }) };
}