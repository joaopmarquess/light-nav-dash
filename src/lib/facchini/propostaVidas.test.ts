import { describe, expect, it } from "vitest";
import { CARTEIRA_PADRAO_PROPOSTA, vidasPropostaPorCarteira, valorCoparticipacaoProposta } from "./propostaVidas";

const soma = (linhas: { tit: number; dep: number }[]) => ({
  tit: linhas.reduce((s, x) => s + x.tit, 0),
  dep: linhas.reduce((s, x) => s + x.dep, 0),
  total: linhas.reduce((s, x) => s + x.tit + x.dep, 0),
});

describe("variável da coparticipação", () => {
  it("padrão 0% mantém o valor original", () => {
    expect(valorCoparticipacaoProposta(111.52)).toBe(111.52);
  });
  it("aplica Valor × (100% − variável%) com centavos", () => {
    expect(valorCoparticipacaoProposta(111.52, 10)).toBe(100.37);
    expect(valorCoparticipacaoProposta(111.52, 100)).toBe(0);
  });
});

describe("vidasPropostaPorCarteira", () => {
  it("usa HB como carteira padrão com 1.249 vidas", () => {
    expect(CARTEIRA_PADRAO_PROPOSTA).toBe("HB - Rio Preto e Região");
    expect(soma(vidasPropostaPorCarteira("HB - Rio Preto e Região"))).toEqual({ tit: 788, dep: 461, total: 1249 });
  });

  it("reconcilia Sansaúde, SESM Plano e o consolidado de 5.412 vidas", () => {
    expect(soma(vidasPropostaPorCarteira("Sansaúde - Votuporanga e Região"))).toEqual({ tit: 2132, dep: 865, total: 2997 });
    expect(soma(vidasPropostaPorCarteira("Sem Plano - Rio Preto e Região"))).toEqual({ tit: 574, dep: 0, total: 574 });
    expect(soma(vidasPropostaPorCarteira("Sem Plano - Votuporanga e Região"))).toEqual({ tit: 592, dep: 0, total: 592 });
    expect(soma(vidasPropostaPorCarteira("todas"))).toEqual({ tit: 4086, dep: 1326, total: 5412 });
  });
});
import { vidasPropostaPorRegiao } from "./propostaVidas";
describe("vidasPropostaPorRegiao", () => {
  const s = (f: "Com Plano" | "Sem Plano") => vidasPropostaPorRegiao(f).reduce((a, x) => ({ v: a.v + x.votTit + x.votDep, r: a.r + x.rpTit + x.rpDep, vd: a.vd + x.votDep }), { v: 0, r: 0, vd: 0 });
  it("Com Plano: Sansaúde em Votuporanga e HB em Rio Preto", () => expect(s("Com Plano")).toEqual({ v: 2997, r: 1249, vd: 865 }));
  it("Sem Plano: 592 em Votuporanga e 574 em Rio Preto", () => expect(s("Sem Plano")).toEqual({ v: 592, r: 574, vd: 0 }));
});

import { vidasPublicoAlvo } from "./propostaVidas";
it("Público Alvo: Rio Preto com plano 1.249 e sem plano 574", () => {
  const t = vidasPublicoAlvo().reduce((a, x) => ({ c: a.c + x.votTit + x.votDep, s: a.s + x.rpTit + x.rpDep }), { c: 0, s: 0 });
  expect(t).toEqual({ c: 1249, s: 574 });
});

import { tabelaDependentePorPrimeira, TABELA_REF_DEPENDENTE_FACIL30 } from "./propostaVidas";
it("tabela dependente: 111,52 reproduz a referência e 120 aplica as variações", () => {
  expect(tabelaDependentePorPrimeira(111.52)).toEqual([...TABELA_REF_DEPENDENTE_FACIL30]);
  const t = tabelaDependentePorPrimeira(120);
  expect(t[0]).toBe(120);
  expect(t[1]).toBe(Math.round(120 * (130.14 / 111.52) * 100) / 100);
});

import { calculosProposta } from "./propostaVidas";
it("cálculos da proposta mensal e anual", () => {
  const l = [{ faixa: "00 a 18", votTit: 1, votDep: 2, rpTit: 1, rpDep: 0 }];
  const m = calculosProposta(l, [100], 200, 0.1, 0.85);
  expect(m.fatDep).toBe(200); expect(m.fatTit).toBe(400); expect(m.fatTotal).toBe(600);
  expect(m.despesas).toBeCloseTo(510); expect(m.recuperacao).toBeCloseTo(51); expect(m.saldo).toBeCloseTo(141);
  expect(m.sinistralidadeLiquida).toBeCloseTo(510 / 651);
  expect(calculosProposta(l, [100], 200, 0.1, 0.85, true).fatTotal).toBe(7200);
});

import { ticketsProposta as tkP } from "./propostaVidas";
describe("ticketsProposta", () => {
  it("TkM = ticket × (1 + copart/receita) e TkA = despesas/vidas, mensal mesmo em anual", () => {
    const c = { fatDep: 0, fatTit: 12000, fatTotal: 12000, recuperacao: 1020, despesas: 10200, saldo: 0, sinistralidadeLiquida: null };
    const m = tkP(c, 100, false);
    expect(m.tkm).toBeCloseTo(120 * (1 + 1020 / 13020), 6);
    expect(m.tka).toBeCloseTo(102, 6);
    const a = tkP({ ...c, fatTotal: 144000, recuperacao: 12240, despesas: 122400 }, 100, true);
    expect(a.tka).toBeCloseTo(102, 6);
  });
});
