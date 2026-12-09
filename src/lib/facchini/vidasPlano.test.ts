import { describe, it, expect, vi } from "vitest";
vi.mock("../hostingerClient", () => ({ hostinger: {} }));
import { vidasPorFaixa } from "./vidasPlano";
const b = { tp_linha: "E", tp_plano: "SAUDE", dt_vigencia_beneficiario: "2020-01-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: "2000-01-01" } as any;
describe("vidasPorFaixa", () => {
  it("separa acomodação e ignora cancelados antes da data", () => {
    const l = vidasPorFaixa([{ ...b, cd_matricula: 1, cd_mat_alternativa: "300800000101", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR" }, { ...b, cd_matricula: 2, cd_mat_alternativa: "300800000201", tp_acomodacao: "OURO" }, { ...b, cd_matricula: 3, cd_mat_alternativa: "300800000301", tp_acomodacao: "PRATA", dt_desligamento: "2026-01-01" }], "3008", "2026-12-09");
    const f = l.find(x => x.faixa === "24 a 28")!;
    expect([f.enf, f.apt, f.tit, f.dep, f.total]).toEqual([1, 1, 1, 1, 2]);
    const rows = [{ ...b, cd_matricula: 1, cd_mat_alternativa: "300800000101", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR" }, { ...b, cd_matricula: 2, cd_mat_alternativa: "300800000201", tp_acomodacao: "OURO" }];
    expect(vidasPorFaixa(rows, "3008", "2026-12-09", "titular").find(x => x.faixa === "24 a 28")!.total).toBe(1);
    expect(vidasPorFaixa(rows, "3008", "2026-12-09", "dependente").find(x => x.faixa === "24 a 28")!.apt).toBe(1);
  });
});
import { indiceFaixaEard } from "./vidasPlano";
import { dataVidasFacchini } from "./periodo";
describe("vidas Hoje/No Período", () => {
  it("conta cancelamento no último dia do período e exclui na data de hoje", () => {
    const rows = [{ ...b, cd_matricula: 1, cd_mat_alternativa: "300800000101", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR", dt_desligamento: "2026-09-30" }];
    const contar = (modo: "hoje" | "periodo") => vidasPorFaixa(rows, "3008", dataVidasFacchini(modo, 202609, "2026-12-09")).reduce((s, l) => s + l.total, 0);
    expect(contar("periodo")).toBe(1);
    expect(contar("hoje")).toBe(0);
  });
});
describe("indiceFaixaEard", () => {
  it("usa a idade inicial da faixa", () => { expect([indiceFaixaEard("0 a 18 anos"), indiceFaixaEard("44 a 48 anos"), indiceFaixaEard("59 anos ou mais"), indiceFaixaEard(null)]).toEqual([0, 6, 9, 10]); });
});
