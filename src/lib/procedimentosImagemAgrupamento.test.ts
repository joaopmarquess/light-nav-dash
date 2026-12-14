import { describe, expect, it } from "vitest";
import { acumuladorAgrupamentoImagem, NIVEIS_AGRUPAMENTO_IMAGEM } from "./procedimentosImagemAgrupamento";

function linha(id: number, cidades: string[], valorEvento: number | null) {
  const valores = Array(16).fill("");
  [7, 6, 10, 4].forEach((pos, i) => valores[pos] = cidades[i]);
  return { id, valores, valorEvento, semCadastro: false };
}
describe("Agrupamento dos procedimentos de imagem", () => {
  it("soma as quatro dimensões solicitadas e ordena irmãos pelo valor decrescente", () => {
    expect(NIVEIS_AGRUPAMENTO_IMAGEM).toEqual(["Cidade do Executor", "Nome do Executor", "Cidade do Solicitante", "Cidade do Beneficiário"]);
    const a = acumuladorAgrupamentoImagem();
    a.adicionar([
      linha(1, ["Jales", "Executor A", "Cidade S1", "Cidade B1"], 10),
      linha(2, ["Jales", "Executor A", "Cidade S1", "Cidade B2"], 30),
      linha(3, ["Jales", "Executor A", "Cidade S2", "Cidade B1"], 60),
      linha(4, ["Jales", "Executor B", "Cidade S1", "Cidade B1"], 120),
      linha(5, ["Rio Preto", "Executor C", "Cidade S1", "Cidade B1"], 250),
    ]);
    const r = a.resultado();
    expect(r.total).toBe(470); expect(r.eventos).toBe(5);
    expect(r.grupos.map(g => [g.nome, g.valor])).toEqual([["Rio Preto", 250], ["Jales", 220]]);
    const jales = r.grupos[1];
    expect(jales.filhos.map(g => [g.nome, g.valor])).toEqual([["Executor B", 120], ["Executor A", 100]]);
    const executorA = jales.filhos[1];
    expect(executorA.filhos.map(g => [g.nome, g.valor])).toEqual([["Cidade S2", 60], ["Cidade S1", 40]]);
    expect(executorA.filhos[1].filhos.map(g => [g.nome, g.valor, g.nivel])).toEqual([["Cidade B2", 30, 4], ["Cidade B1", 10, 4]]);
    function reconciliar(grupos: typeof r.grupos) { for (const g of grupos) { if (g.filhos.length) { expect(g.filhos.reduce((s, f) => s + f.valor, 0)).toBe(g.valor); reconciliar(g.filhos); } } }
    reconciliar(r.grupos);
  });
  it("inclui todas as páginas, preserva negativos e identifica ausência sem inventar valor", () => {
    const a = acumuladorAgrupamentoImagem(), caminho = ["Não informado", "Executor", "Solicitante", "Beneficiário"];
    a.adicionar(Array.from({ length: 100 }, (_, i) => linha(i, caminho, 0.1)));
    a.adicionar([linha(101, caminho, 0.2), linha(102, caminho, -3), linha(103, caminho, null), linha(104, caminho, 0)]);
    const r = a.resultado();
    expect(r.total).toBe(7.2); expect(r.eventos).toBe(104); expect(r.semValor).toBe(1);
    expect(r.grupos[0].filhos[0].filhos[0].filhos[0].valor).toBe(7.2);
  });
  it("não mistura ramos que têm o mesmo nome nem multiplica eventos repetidos distintos", () => {
    const a = acumuladorAgrupamentoImagem();
    a.adicionar([linha(1, ["A", "Executor", "S", "B"], 5), linha(2, ["A", "Executor", "S", "B"], 5), linha(3, ["B", "Executor", "S", "B"], 7)]);
    const r = a.resultado(); expect(r.total).toBe(17);
    expect(r.grupos.map(g => g.valor)).toEqual([10, 7]);
    expect(r.grupos[0].filhos[0].chave).not.toBe(r.grupos[1].filhos[0].chave);
  });
  it("contabiliza valores ausentes e mantém os grupos zerados e negativos", () => {
    const a = acumuladorAgrupamentoImagem();
    a.adicionar([linha(1, ["Sem valor", "E", "S", "B"], null), linha(2, ["Zero", "E", "S", "B"], 0), linha(3, ["Negativo", "E", "S", "B"], -5)]);
    const r = a.resultado();
    expect(r.total).toBe(-5); expect(r.semValor).toBe(1);
    expect(r.grupos.map(g => [g.nome, g.valor, g.semValor])).toEqual([["Sem valor", 0, 1], ["Zero", 0, 0], ["Negativo", -5, 0]]);
  });
});