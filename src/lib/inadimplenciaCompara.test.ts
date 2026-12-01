import { describe, it, expect } from "vitest";
import { aberturaCompara, calcularCompara, dataFinalMesCompara } from "@/lib/inadimplenciaCompara";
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

  it("abre 4) e 5) em mês do parâmetro × meses anteriores, somando cada item", () => {
    const ts = [
      t("202604", 100, [["2026-04-10", 90]]),
      t("202603", 50, [["2026-03-20", 30], ["2026-04-05", 10]]),
      t("202602", 40, [["2026-02-10", 40]]),
      t("202604", 999, [], "C"),
      t("202604", 20, [["2026-05-02", 20]]),
    ];
    const a = aberturaCompara(ts, "2026-04-30");
    const r = calcularCompara(ts, "2026-04-30");
    expect(a.recebido.map((x) => x.valor)).toEqual([90, 10]);
    expect(a.saldo.map((x) => x.valor)).toEqual([30, 10]);
    expect(a.recebido[0].valor + a.recebido[1].valor).toBe(r.recebido);
    expect(a.saldo[0].valor + a.saldo[1].valor).toBe(r.saldo);
  });
});
