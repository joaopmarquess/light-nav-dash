import { describe, it, expect } from "vitest";
import { calcularCompara } from "@/lib/inadimplenciaCompara";
import type { Titulo } from "@/lib/inadimplencia";

const t = (comp: string, valor: number, recs: [string, number][], q = "Q"): Titulo =>
  ({ cd_itcon_rec: Math.random().toString(), dt_competencia: comp, valor, tp_quitacao: q, recebimentos: recs.map(([data, valor]) => ({ data, valor })) } as unknown as Titulo);

describe("calcularCompara", () => {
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
});
