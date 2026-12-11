import { describe, it, expect } from "vitest";
import { custosPerCapita, percentil, mesesPeriodo, exposicaoPeriodo } from "./custoAjustado";
describe("custo per capita ajustado", () => {
  it("percentil linear como numpy", () => {
    expect(percentil([0, 10, 20, 30, 40], 95)).toBeCloseTo(38);
  });
  it("corta cada beneficiário no teto e divide pelas vidas-mês, contando expostos sem despesa", () => {
    const r = custosPerCapita([{ matricula: "a", total: 50000 }, { matricula: "b", total: 1000 }], { vidasMes: 30, expostos: ["a", "b", "c"] });
    expect(r.bruto).toBeCloseTo(51000 / 30);
    const t30 = r.tetos.find(t => t.nome === "teto R$ 30 mil")!;
    expect(t30.perCapita).toBeCloseTo(31000 / 30);
    expect(t30.excedente).toBeCloseTo(20000 / 30);
  });
  it("meses atravessam o ano", () => {
    expect(mesesPeriodo(202511, 202602)).toEqual([202511, 202512, 202601, 202602]);
  });
  it("vidas-mês somam ativos em cada fim de mês", () => {
    const b = { tp_linha: "E", tp_plano: "SAUDE", dt_desligamento: null, dt_reativacao: null, tp_relacionamento: "TITULAR" } as any;
    const e = exposicaoPeriodo([{ ...b, cd_matricula: 1, cd_mat_alternativa: "300800000101", dt_vigencia_beneficiario: "2025-01-01" }, { ...b, cd_matricula: 2, cd_mat_alternativa: "300800000201", dt_vigencia_beneficiario: "2026-01-15" }], "3008", 202512, 202601);
    expect(e.vidasMes).toBe(3);
    expect(e.expostos.length).toBe(2);
  });
});
