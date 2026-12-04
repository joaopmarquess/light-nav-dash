import { describe, expect, it } from "vitest";
import { calcularGov, ivcPeriodo, periodosGov, valoresPeriodo, type SaldoGov } from "./governanca";
const L = (c: number, m: number, v: number): SaldoGov => ({ cd_conta_contabil: c, nr_ano: 2026, nr_mes: m, vl_saldo_final: v });
const linhas = [L(311, 9, 280), L(311, 10, 313), L(69, 9, -2), L(69, 10, 3), L(41, 9, 262), L(41, 10, 287), L(12, 10, 130), L(21, 10, 68), L(23, 10, 3), L(25, 10, 69),
  L(43, 10, 5), L(44, 10, 2), L(46, 10, 20), L(1231, 10, 3), L(1233, 10, 8), L(211111021, 10, 1), L(211111024, 10, 1), L(211111031, 10, 20), L(211111034, 10, 5), L(4111, 10, 266), L(211111013, 10, 7), L(311, 6, 180), L(311, 3, 90), L(41, 6, 160), L(41, 3, 80)];
describe("Governança RN 518", () => {
  it("resultado mensal é a diferença do acumulado; patrimonial é o saldo do mês", () => {
    const v = valoresPeriodo(linhas, { id: "", rotulo: "", ano: 2026, mesInicial: 10, mesFinal: 10 });
    expect(v(311)).toBe(33); expect(v(12)).toBe(130);
  });
  it("trimestre só fechado com os três meses e soma pelo acumulado", () => {
    expect(periodosGov(2026, 10, "Trimestral").map(p => p.id)).toEqual(["2026-T1", "2026-T2", "2026-T3", "2026-acum"]);
    const v = valoresPeriodo(linhas, periodosGov(2026, 10, "Trimestral")[1]);
    expect(v(311)).toBe(90); expect(v(41)).toBe(80);
  });
  it("calcula os 8 indicadores e deixa os pendentes sem valor", () => {
    const [acum] = periodosGov(2026, 10, "Mensal").slice(-1);
    const r = Object.fromEntries(calcularGov(linhas, [acum]).map(x => [x.ind.sigla, x.valores[0]?.valor ?? null]));
    expect(r.LC).toBeCloseTo(130 / 68); expect(r["CT/CP"]).toBeCloseTo(71 / 69); expect(r.DM).toBeCloseTo(287 / 313); expect(r.MLL).toBeCloseTo(3 / 313);
    expect(r.DOP).toBeCloseTo((287 + 5 + 2 + 20) / 313); expect(r.PMCR).toBeCloseTo(11 / 313 * 304); expect(r.PMPE).toBeCloseTo(27 / 266 * 304); expect(r.FIC).toBeCloseTo(7 / 313);
  });
  it("IVC compara o custo per capita com o mesmo período do ano anterior", () => {
    const l = [L(41, 9, 260), L(41, 10, 290), { cd_conta_contabil: 41, nr_ano: 2025, nr_mes: 9, vl_saldo_final: 200 }, { cd_conta_contabil: 41, nr_ano: 2025, nr_mes: 10, vl_saldo_final: 225 }];
    const vidas = new Map([["2026-10", 100], ["2025-10", 125]]);
    const r = ivcPeriodo(l, vidas, { id: "", rotulo: "", ano: 2026, mesInicial: 10, mesFinal: 10 });
    expect(r.valor).toBeCloseTo((30 / 100) / (25 / 125) - 1);
    expect(ivcPeriodo(l, new Map(), { id: "", rotulo: "", ano: 2026, mesInicial: 10, mesFinal: 10 }).valor).toBeNull();
  });
  it("sem saldo anterior não inventa zero", () => {
    expect(valoresPeriodo(linhas, { id: "", rotulo: "", ano: 2026, mesInicial: 5, mesFinal: 5 })(311)).toBeNull();
  });
});
