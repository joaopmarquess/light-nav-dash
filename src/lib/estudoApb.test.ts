import { describe, expect, it } from "vitest";
import { linhasEstudoApb, periodoEstudoApb } from "./estudoApb";
import { DEFAULTS_APB } from "./propostaApbDefaults";
import { escalarVidas, gridsN5, parseApb, tabelaDependente, tabelaLinear, projecaoFaixas } from "./propostaApb";
import csv from "@/data/propostaApb/vidasPrecos20261029";

describe("Estudo APB", () => {
  it("seleciona somente os três planos APB e preserva os valores reais", () => {
    const row = { plano: "2290", faixa: "0 a 18 anos", vidas: 20, rec_cpp: 100, rec_copart: 25, rec_total: 130, desp_total: 90 };
    expect(linhasEstudoApb([row, { ...row, plano: "3019" }])).toEqual([{ plano: "2290", faixa: "00 a 18", vidas: 20, recCpp: 100, recCopart: 25, recTotal: 130, despTotal: 90 }]);
  });
  it("usa doze meses encerrados na competência válida", () => {
    expect(periodoEstudoApb(2026, 10)).toEqual({ de: 202511, ate: 202610, label: "11/2025 a 10/2026" });
  });
  for (const n of [3, 4] as const) it(`preserva o cenário ${n === 3 ? "Racional" : "Estratégico"} da Proposta APB`, () => {
    const v = DEFAULTS_APB[n];
    const g = gridsN5(escalarVidas(parseApb(csv).linhas), tabelaLinear(v.linEnf), tabelaDependente(v.depBase));
    expect(g.todos.total.total).toBe(1428);
    const p = projecaoFaixas([g.todos.total.mensalidade], v.sinPct / 100, v.copartPct / 100).faixas[0];
    expect(p.recCopart).toBeCloseTo(g.todos.total.mensalidade * 12 * 0.25, 5);
    expect(p.despTotal).toBeCloseTo(p.recTotal * (n === 3 ? 0.99 : 0.9), 5);
  });
});