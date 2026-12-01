import { describe, it, expect } from "vitest";
import { anterioresPorQuitacao, calcularCompara, dataFinalMesCompara } from "@/lib/inadimplenciaCompara";
import type { Titulo } from "@/lib/inadimplencia";

const t = (comp: string, valor: number, recs: [string, number][], q = "Q"): Titulo =>
  ({ cd_itcon_rec: Math.random().toString(), dt_competencia: comp, valor, tp_quitacao: q, recebimentos: recs.map(([data, valor]) => ({ data, valor })) } as unknown as Titulo);

describe("calcularCompara", () => {
  it("compara o mês completo até seu último dia, inclusive em fevereiro bissexto", () => {
    expect(dataFinalMesCompara("2026-04")).toBe("2026-04-30");
    expect(dataFinalMesCompara("2026-02")).toBe("2026-02-28");
    expect(dataFinalMesCompara("2024-02")).toBe("2024-02-29");
    expect(dataFinalMesCompara("2026-12")).toBe("2026-12-31");
    const r = calcularCompara([t("202604", 100, [["2026-04-30", 75], ["2026-05-01", 25]])], dataFinalMesCompara("2026-04"));
    expect(r.recebido).toBe(75);
    expect(r.saldo).toBe(25);
  });

  it("soma emitidos do mês, saldo anterior, recebimento no mês e índice", () => {
    const r = calcularCompara([
      t("202604", 100, [["2026-04-10", 90]]),
      t("202603", 50, [["2026-03-20", 30], ["2026-04-05", 10]]),
      t("202602", 40, [["2026-02-10", 40]]),
      t("202604", 999, [], "C"),
      t("202604", 20, [["2026-05-02", 20]]),
    ], "2026-04-30");
    expect(r).toEqual({ emitidos: 120, anteriores: 20, total: 140, recebido: 100, saldo: 40, indice: 28.57 });
  });

  it("item 2 conta o não pago até o fim do mês anterior, mesmo BAIXADO hoje, e abre pela condição de pagamento por tp_quitacao e soma o mesmo total do item 2", () => {
    const o = (comp: string, valor: number, recs: [string, number][], q: string, orig: string) => ({ ...t(comp, valor, recs, q), tp_quitacao_original: orig }) as Titulo;
    const ts = [
      o("202603", 50, [["2026-03-20", 30]], "L", "A PAGAR"),
      o("202602", 70, [], "DEVOLUCAO_PARCIAL", "DEVOLUCAO_PARCIAL"),
      o("202601", 40, [["2026-04-10", 40]], "Q", "QUITADO"),
      o("202601", 99, [], "C", "BAIXADO"),
      o("202604", 10, [], "L", "A PAGAR"),
    ];
    const abertura = anterioresPorQuitacao(ts, "2026-04-30");
    expect(abertura).toEqual([
      { quitacao: "Emitido até 31/03/2026 e sem data de pagamento", titulos: 2, valor: 169 },
      { quitacao: "Emitido até 31/03/2026 e pago depois", titulos: 1, valor: 40 },
      { quitacao: "Pago em parte até 31/03/2026", titulos: 1, valor: 20 },
    ]);

    expect(abertura.reduce((s, a) => s + a.valor, 0)).toBe(calcularCompara(ts, "2026-04-30").anteriores);
  });
});
