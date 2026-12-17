import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/hostingerClient", () => ({ hostinger: {} }));

import { arquivoContasMv, faixasSinistralidade } from "./sinistralidadeContabil";
import { sinistralidadeContabilAns } from "./benchC";

describe("Sinistralidade Contábil dos Painéis", () => {
  it("divide as contas 411 pelas contas 311 do balancete no período", () => {
    const file = arquivoContasMv([
      { nr_mes: 1, cd_conta_contabil: 311111061, vl_debito: 0, vl_credito: 1000 },
      { nr_mes: 1, cd_conta_contabil: 311721021, vl_debito: 100, vl_credito: 0 },
      { nr_mes: 1, cd_conta_contabil: 411111011, vl_debito: 850, vl_credito: 40 },
      { nr_mes: 2, cd_conta_contabil: 311111061, vl_debito: 0, vl_credito: 1100 },
      { nr_mes: 2, cd_conta_contabil: 411111011, vl_debito: 990, vl_credito: 0 },
    ]);
    expect(sinistralidadeContabilAns(file, [[1, 2]])[0]).toBeCloseTo((1800 / 2000) * 100, 10);
  });

  it("usa as contas de 13 dígitos do balancete nos anos do Histórico", () => {
    expect(faixasSinistralidade(9)).toEqual([[311000000, 311999999], [411000000, 411999999]]);
    expect(faixasSinistralidade(13)).toEqual([[3110000000000, 3119999999999], [4110000000000, 4119999999999]]);
    const file = arquivoContasMv([
      { nr_mes: 3, cd_conta_contabil: 3111190110001, vl_debito: 0, vl_credito: 2000 },
      { nr_mes: 12, cd_conta_contabil: 4111190110001, vl_debito: 1500, vl_credito: 0 },
    ]);
    expect(sinistralidadeContabilAns(file, [[3, 12]])[0]).toBeCloseTo(75, 10);
  });
});
