import { describe, expect, it } from "vitest";
import { GRUPOS_BALANCO, analiseBalanco, historicoBalanco, montarBalanco, resumirBalanco, validarPlanoBalanco, variacaoBalanco, type PlanoBalanco, type SaldoBalanco } from "./balancoPatrimonial";
const plano: PlanoBalanco[] = GRUPOS_BALANCO.map(g => ({ _9d: `${g.codigo}1119011`, conta: g.nome, n2: `${g.codigo}|${g.nome}`, n3: `${g.codigo}1|Subgrupo`, n4: null, n5: null, n6: null, n7: "0.0", n8: `${g.codigo}111901|Conta`, n9: `${g.codigo}1119011|Analítica` }));
const saldos = [130348521.43, 10258824.78, 68383145.93, 3450807.46, 68773392.82];
const linhas: SaldoBalanco[] = plano.map((p, i) => ({ cd_conta_contabil: p._9d, vl_saldo_final: saldos[i], nr_ano: 2026, nr_mes: 10 }));
describe("Balanço Patrimonial · posições MV", () => {
  it("valida os cinco grupos reais: 12, 13, 21, 23 e 25, sem confundir 23 com PL", () => {
    expect(GRUPOS_BALANCO.map(g => g.codigo)).toEqual(["12", "13", "21", "23", "25"]);
    expect(() => validarPlanoBalanco(plano.filter(p => !String(p._9d).startsWith("25")))).toThrow("Grupo 25");
  });
  it("soma apenas as posições 9D, ignorando contas sintéticas e contas de resultado", () => {
    const r = montarBalanco(plano, [...linhas, { ...linhas[0], cd_conta_contabil: 12 }, { ...linhas[0], cd_conta_contabil: 121 }, { ...linhas[0], cd_conta_contabil: 311111011 }]);
    expect(r[0].saldo).toBe(130348521.43);
    expect(r[0].filhos[0].saldo).toBe(r[0].saldo);
    expect(r[0].filhos[0].filhos[0].filhos[0].saldo).toBe(r[0].saldo);
  });
  it("preserva sinal e saldo final sem usar movimentos de débito/crédito", () => {
    expect(montarBalanco(plano, [{ ...linhas[0], vl_saldo_final: -1250000 }])[0].saldo).toBe(-1250000);
  });
  it("calcula Ativo 12+13, Exigível 21+23 e Passivo+PL 21+23+25", () => {
    const r = resumirBalanco(montarBalanco(plano, linhas));
    expect(r.ativo).toBe(140607346.21);
    expect(r.exigivel).toBe(71833953.39);
    expect(r.passivoPL).toBe(140607346.21);
    expect(r.diferenca).toBe(0);
  });
  it("exibe a divergência sem incorporar resultado ou ajustar o PL", () => {
    const r = resumirBalanco(montarBalanco(plano, linhas.map((l, i) => i === 4 ? { ...l, vl_saldo_final: 70000000 } : l)));
    expect(r.diferenca).toBe(-1226607.18);
    expect(r.pl).toBe(70000000);
  });
  it("calcula liquidez AC/PC, capital de giro AC-PC, PL/Ativo e exigível/Ativo", () => {
    const r = resumirBalanco(GRUPOS_BALANCO.map((g, i) => ({ codigo: g.codigo, saldo: [120, 80, 60, 40, 100][i] })));
    expect(r.liquidez).toBe(2); expect(r.capitalGiro).toBe(60); expect(r.participacaoPL).toBe(.5); expect(r.endividamento).toBe(.5);
    expect(analiseBalanco(r)).toHaveLength(5);
  });
  it("não inventa saldo zero para grupo ausente nem divide por zero", () => {
    const r = resumirBalanco(montarBalanco(plano, linhas.slice(0, 1)));
    expect(r.pl).toBeNull(); expect(r.ativo).toBeNull(); expect(r.diferenca).toBeNull();
    expect(resumirBalanco([{ codigo: "12", saldo: 120 }, { codigo: "21", saldo: 0 }]).liquidez).toBeNull();
  });
  it("interrompe a agregação com saldo ausente ou conta sem plano", () => {
    expect(() => montarBalanco(plano, [{ ...linhas[0], vl_saldo_final: null }])).toThrow("Saldo final ausente");
    expect(() => montarBalanco(plano, [{ ...linhas[0], cd_conta_contabil: 129999999 }])).toThrow("sem correspondência");
  });
  it("compara competências com variação monetária e percentual, base zero indisponível", () => {
    expect(variacaoBalanco(129804643, 124500000).valor).toBe(5304643);
    expect(variacaoBalanco(120, 100)).toEqual({ valor: 20, percentual: .2 });
    expect(variacaoBalanco(120, 0).percentual).toBeNull();
  });
  it("histórico contém todas as competências e usa somente o nível 2D em cada posição", () => {
    const h = historicoBalanco([...[9, 10].flatMap(m => GRUPOS_BALANCO.map((g, i) => ({ cd_conta_contabil: g.codigo, vl_saldo_final: saldos[i], nr_ano: 2026, nr_mes: m }))), ...linhas]);
    expect(h.map(x => x.competencia)).toEqual(["2026-09", "2026-10"]);
    expect(h[1].ativo).toBe(140607346.21); expect(h[0].ativo).toBe(h[1].ativo);
  });
  it("não mistura posições 2D repetidas sem identificação de empresa", () => {
    const l = { ...linhas[0], cd_conta_contabil: 12 };
    expect(() => historicoBalanco([l, l])).toThrow("Mais de uma posição 2D");
  });
});