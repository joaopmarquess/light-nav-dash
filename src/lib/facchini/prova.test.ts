import { describe, expect, it } from "vitest";
import { provaFacchini } from "./prova";
import { margemPlanilha } from "./engine";

describe("prova Facchini com Excel fornecido", () => {
  it("reconcilia todos os indicadores com precisão até os centavos", () => {
    const p = provaFacchini();
    expect(p.linhas).toHaveLength(15);
    expect(p.linhas.filter(l => !l.confere)).toEqual([]);
    expect(p.resultado.producao.vidas).toBe(5412);
    expect(p.resultado.producao.total).toBeCloseTo(1354814.54, 2);
  });
  it("patrocínio aprovado cobre todos os dependentes mesmo com 0%", () => {
    const p = provaFacchini();
    expect(p.premissas.patrocinioDependente).toBe(0);
    expect(p.resultado.patrocinio.empresa).toBeCloseTo(830442.27, 2);
    expect(p.resultado.patrocinio.beneficiarios).toBeCloseTo(524372.27, 2);
  });
  it("usa fator integral e preço cheio da faixa 34–38", () => {
    const p = provaFacchini();
    expect(p.margem.fatorProduto).toBeCloseTo(0.3298139768728004, 12);
    expect(p.margem.ticketCheia).toBe(592.18);
    expect(p.margem.minimo).toBeCloseTo(371.92, 2);
    expect(p.margem.maximo).toBeCloseTo(395.16, 2);
    expect(p.margem.descontoEfetivo).toBeCloseTo(57.726488422885936, 10);
  });
  it("não inventa idade média quando ela não foi informada", () => {
    expect(margemPlanilha(250, [111.52], [338.13])).toBeNull();
    expect(margemPlanilha(250, [111.52], [338.13], NaN)).toBeNull();
  });
  it("preserva os preços e coparticipações da planilha sem aplicar a coluna alternativa", () => {
    const p = provaFacchini();
    expect(p.referencia.precos).toEqual([111.52,130.14,151.87,167.35,195.29,223.22,273.43,340.97,452.47,668.97]);
    expect(p.referencia.coparticipacoes).toHaveLength(26);
    expect(p.referencia.coparticipacoes.find(c => c.evento === "Consulta")?.valor).toBe(25.45);
    expect(p.referencia.coparticipacoes.find(c => c.evento === "Internação")?.valor).toBe(179.24);
  });
  it("indicação líquida de 76,50% não muda a projeção de coparticipação do Excel", () => {
    const p = provaFacchini();
    expect(p.resultado.sinistralidadeLiquida).toBeCloseTo(0.765, 12);
    expect(p.resultado.colunas.ano2.coparticipacao).toBeCloseTo(2438666.172, 8);
    expect(p.resultado.colunas.ano2.saldo).toBeCloseTo(4064443.62, 2);
  });
});