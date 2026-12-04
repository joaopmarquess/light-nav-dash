import { describe, expect, it } from "vitest";
import { aggregateQuarter, mergeQuarters, operatorResults } from "./benchC";
import { montarBenchBalanco, resumoBenchBalanco } from "./benchBalanco";

const header = "REG_ANS;CD_CONTA_CONTABIL;DESCRICAO;VL_SALDO_FINAL\n";
describe("Balanço do Bench ANS", () => {
  it("preserva posições trimestrais, sem somar períodos nem sintéticas", () => {
    const q1 = aggregateQuarter(`${header}366561;12;Ativo Circulante;9999\n366561;121111011;Caixa;100\n366561;121111011;Caixa;20\n366561;121111012;Redutora;-10\n366561;211111011;Obrigação;110\n335100;121111011;Outra OPS;999`, 1);
    const q2 = aggregateQuarter(`${header}366561;121111011;Caixa;200\n366561;211111011;Obrigação;200`, 2);
    const tree = montarBenchBalanco([q1, q2], "366561");
    expect(tree[0].saldos).toEqual({ 1: 110, 2: 200 });
    expect(tree[0].filhos[0].nome).toBe("Ativo Circulante");
    expect(resumoBenchBalanco(tree, 2)).toEqual({ ativo: 200, passivoPL: 200, diferenca: 0 });
  });
  it("não inventa zero para posição ausente", () => {
    expect(resumoBenchBalanco(montarBenchBalanco([], "366561"), 1)).toEqual({ ativo: null, passivoPL: null, diferenca: null });
  });
  it("não mistura posições patrimoniais com movimentos e resultado da DRE", () => {
    const q1 = aggregateQuarter(`${header}366561;121111011;Caixa;999\n366561;311111011;Receita;100\n366561;411111011;Despesa;20`, 1);
    const q2 = aggregateQuarter(`${header}366561;121111011;Caixa;2000\n366561;311111011;Receita;350\n366561;411111011;Despesa;70`, 2);
    expect(mergeQuarters([q1, q2], "366561").r).toEqual([[311111011, 1, 100], [411111011, 1, 20], [311111011, 2, 250], [411111011, 2, 50]]);
    expect(operatorResults([q1, q2], ["366561"], [])[0].resultado).toBe(280);
  });
});
import { linhasCompararBalanco } from "./benchBalanco";
describe("linhasCompararBalanco", () => {
  it("usa só o nível filho quando existe, para o grupo somar uma vez", () => {
    const raizes = [{ codigo: "1", nome: "Ativo", saldos: { 2: 30 }, filhos: [
      { codigo: "12", nome: "Circulante", saldos: { 2: 30 }, filhos: [{ codigo: "121", nome: "Disp", saldos: { 2: 10 }, filhos: [] }, { codigo: "122", nome: "Apl", saldos: { 2: 20 }, filhos: [] }] },
      { codigo: "13", nome: "Não circ.", saldos: { 2: 5 }, filhos: [] },
    ] }];
    expect(linhasCompararBalanco(raizes, 2)).toEqual([
      { g1: "12 Circulante", g2: "121 Disp", valor: 10 }, { g1: "12 Circulante", g2: "122 Apl", valor: 20 }, { g1: "13 Não circ.", g2: null, valor: 5 },
    ]);
  });
});
