import { describe, expect, it } from "vitest";
import { centavos, classificar, lerExtrato, type LinhaPdf } from "./extrato";
import { calcular, divArred, pct, taxa } from "./calculo";

const L = (pagina: number, ...celulas: string[]): LinhaPdf => ({ pagina, celulas });
const extrato = (arquivo: string, conta: string, ini: string, fim: string, secoes: { cab: string; aplicado: string; lanc: string[][]; total: string; periodo: string }[]) =>
  lerExtrato(arquivo, [
    L(1, `Conta: ${conta}`, "Tipo: TODOS", `Período de: ${ini} a ${fim}`),
    ...secoes.flatMap((s) => [
      L(1, s.cab, "4", "FUNDO ANS", "Vl. Aplicado :", s.aplicado, "Aplicação :"),
      ...s.lanc.map((x) => L(1, ...x)),
      L(1, "Total da Movimentação:", s.total), L(1, s.periodo), L(1, "Valor do Período:"), L(1, s.periodo), L(1, "Valor Atual da Aplicação:"),
    ]),
    L(1, "Total de Vl. Aplicado no Período:", "0,00"),
  ]);

const a = extrato("a.pdf", "SANTANDER BRASIL", "01/10/2026", "09/10/2026", [{ cab: "7 FUNDO ANS SANTANDER", aplicado: "1.000.000,00", total: "-499.990,00",  periodo: "500.010,00", lanc: [
  ["01/10/2026", "RENDIMENTO ANS SANTANDER", "01102026", "100,00"],
  ["07/10/2026", "RENDIMENTO ANS SANTANDER", "07102026", "50,00"],
  ["07/10/2026", "IR SOBRE APLICAÇÃO FINANCEIRA", "07102026", "-40,00"],
  ["07/10/2026", "RESGATE DE APLICACAO FUNDO ANS", "07102026", "-500.000,00"],
  ["09/10/2026", "RENDIMENTO ANS SANTANDER", "09102026", "-100,00"],
]}, { cab: "123 CDB DI PJ", aplicado: "10,00", total: "0,00", periodo: "10,00", lanc: [] }]);
const b = extrato("b.pdf", "SANTANDER BRASIL", "05/10/2026", "31/10/2026", [{ cab: "7 FUNDO ANS SANTANDER", aplicado: "1.000.100,00", total: "-500.090,00", periodo: "500.010,00", lanc: [
  ["07/10/2026", "RENDIMENTO ANS SANTANDER", "07102026", "50,00"],
  ["07/10/2026", "IR SOBRE APLICAÇÃO FINANCEIRA", "07102026", "-40,00"],
  ["07/10/2026", "RESGATE DE APLICACAO FUNDO ANS", "07102026", "-500.000,00"],
  ["09/10/2026", "RENDIMENTO ANS SANTANDER", "09102026", "-100,00"],
]}]);
const xp = extrato("x.pdf", "SC XP INVESTIMENTOS", "01/10/2026", "31/10/2026", [{ cab: "807 BANCO XP - XP ANS FIRF CP", aplicado: "250.000,00", total: "30,00", periodo: "250.030,00", lanc: [
  ["09/10/2026", "RENDIMENTO ANS XP", "09102026", "40,00"],
  ["10/10/2026", "ESTORNO REND APLIC ANS XP", "10102026", "-10,00"],
]}]);

describe("Fundos ANS", () => {
  it("lê valores brasileiros em centavos inteiros", () => {
    expect(centavos("-35.000.000,00")).toBe(-3500000000);
    expect(centavos("6.251,69")).toBe(625169);
    expect(() => centavos("1,5")).toThrow();
  });
  it("classifica estorno, IR, resgate e rendimento de descrição incomum", () => {
    expect(classificar("ESTORNO REND APLIC ANS XP", -1).tipo).toBe("estorno");
    expect(classificar("IR SOBRE APLICAÇÃO FINANCEIRA", -1).tipo).toBe("ir");
    expect(classificar("RESGATE DE APLICACAO FUNDO ANS", -1).tipo).toBe("resgate");
    expect(classificar("RENDIMENTO CDB BRADESCO", 1)).toEqual({ tipo: "rendimento", conferir: true });
  });
  it("lê seções e totais do relatório", () => {
    expect(a.secoes.map((s) => s.codigo)).toEqual(["7", "123"]);
    expect(a.secoes[0].valorPeriodo).toBe(50001000);
    expect(a.avisos).toEqual([]);
  });
  const r = calcular([a, b, xp]);
  it("conta uma vez os lançamentos sobrepostos e ignora aplicações não ANS", () => {
    expect(r.fundos.find((f) => f.codigo === "7")!.lancamentos).toHaveLength(5);
    expect(r.alertas.some((x) => x.tipo === "ignorado")).toBe(true);
    expect(r.alertas.some((x) => x.tipo === "sobreposicao")).toBe(true);
  });
  it("separa o dia da redistribuição e soma o subtotal sem duplicar", () => {
    expect(r.redistribuicao).toMatchObject({ data: "2026-10-07", resgate: -50000000, ir: -4000, rendimentoDia: 5000 });
    const out = r.historico;
    expect(out.map((h) => h.rendimento)).toEqual([10000, 5000, -10000, 3000, 8000]);
    expect(out[4].saldoInicial).toBe(100000000); // só o fundo ativo no início do mês
    expect(out[4].dias).toBe(3);
    expect(r.conferencia.every((c) => c.status === "Conferido")).toBe(true);
  });
  it("calcula a rentabilidade simples sem ponto flutuante", () => {
    expect(taxa(10000, 100000000)).toBe(100); // 0,0100 %
    expect(pct(taxa(10000, 100000000))).toBe("0,0100%");
    expect(divArred(-5n, 2n)).toBe(-3n);
  });
  it("capital equivalente usa os saldos iniciais diários da referência", () => {
    expect(r.referencia).toBe("807");
    const f7 = r.equivalente!.porFundo.find((x) => x.codigo === "7")!;
    // 09/10: -100,00 sobre 500.110,00 × 250.000,00
    expect(f7.dias).toEqual([{ data: "2026-10-09", rendimento: -10000, saldo: 50011000, saldoRef: 25000000, equivalente: -4999 }]);
    expect(f7.semRef).toBe(2);
  });
});
