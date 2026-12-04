import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("./dreHostinger", () => ({ fetchAll: vi.fn(), loadMesesDemonstracoes: vi.fn() }));
import { fetchAll, loadMesesDemonstracoes } from "./dreHostinger";
import { carregarAnaliticasBalanco, carregarPosicaoBalanco } from "./balancoPatrimonialCarga";
import type { PlanoBalanco } from "./balancoPatrimonial";
describe("Carga do Balanço", () => {
  beforeEach(() => vi.clearAllMocks());
  it("consulta o saldo final na competência obrigatória em somente um nível 9D", async () => {
    const q: Record<string, any> = {};
    for (const m of ["select", "eq", "gte", "lt", "order"]) q[m] = vi.fn(() => q);
    vi.mocked(fetchAll).mockImplementation(async (_t, build) => { build(q); return [{ cd_conta_contabil: 121119011, nr_ano: 2026, nr_mes: 10, vl_saldo_final: 100 }]; });
    const plano = ["12", "13", "21", "23", "25"].map(c => ({ _9d: c === "12" ? 121119011 : Number(c + "1119011"), conta: "Conta", n2: c + "|Grupo", n3: null, n4: null, n5: null, n6: null, n7: null, n8: null, n9: null } satisfies PlanoBalanco));
    const r = await carregarPosicaoBalanco(plano, "2026-10");
    expect(fetchAll).toHaveBeenCalledWith("demonstracoes_contabeis_oracle_mv", expect.any(Function));
    expect(q.eq).toHaveBeenCalledWith("nr_ano", 2026); expect(q.eq).toHaveBeenCalledWith("nr_mes", 10);
    expect(q.gte).toHaveBeenCalledWith("cd_conta_contabil", 100000000); expect(q.lt).toHaveBeenCalledWith("cd_conta_contabil", 300000000);
    expect(q.select.mock.calls[0][0]).toContain("vl_saldo_final"); expect(r[0].saldo).toBe(100);
  });
  it("não consulta sem competência válida", async () => {
    await expect(carregarPosicaoBalanco([], "")).rejects.toThrow("competência válida");
    expect(fetchAll).not.toHaveBeenCalled();
  });
  it("busca o detalhe 13D do próximo nível separadamente, sem alterar o total do pai", async () => {
    const q: Record<string, any> = {};
    for (const m of ["select", "eq", "gte", "lte", "order"]) q[m] = vi.fn(() => q);
    vi.mocked(fetchAll).mockImplementation(async (t, build) => { build(q); return t === "plano_contas_contabeis" ? [{ cd_conta_contabil: 1211190110002, ds_conta_contabil: "CAIXA", tp_conta: "A" }] : [{ cd_conta_contabil: 1211190110002, vl_saldo_final: 2414.09 }]; });
    const r = await carregarAnaliticasBalanco("121119011", "2026-10");
    expect(q.gte).toHaveBeenCalledWith("cd_conta_contabil", 1211190110000); expect(q.lte).toHaveBeenCalledWith("cd_conta_contabil", 1211190119999);
    expect(r).toEqual([{ codigo: "1211190110002", nome: "CAIXA", saldo: 2414.09, filhos: [] }]);
    expect(loadMesesDemonstracoes).not.toHaveBeenCalled();
  });
});