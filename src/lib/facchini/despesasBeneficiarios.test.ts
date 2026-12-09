import { describe, expect, it } from "vitest";
import { despesasPorBeneficiario, gruposDespesasFacchini, type MovimentoDespesa } from "./despesasBeneficiarios";
const base: MovimentoDespesa = { cd_matricula: 1, dt_competencia: 202510, nm_beneficiario: "Beneficiário", tp_relacionamento: "TITULAR", vl_rec_cpp: 100, vl_rec_copart: 20, vl_rec_outros: 5, vl_desp_internacao: 10, vl_desp_terapia: 20, vl_desp_exame: 30, vl_desp_consulta: 40, vl_desp_urgencia: 50, vl_desp_outros: 60 };
describe("maiores despesas Facchini", () => {
  it("Top 10 contém as dez maiores despesas e Demais preserva o restante", () => {
    const linhas = despesasPorBeneficiario(Array.from({ length: 12 }, (_, i) => ({ cd_matricula: i + 1, dt_competencia: 202609, vl_desp_internacao: i + 1, vl_rec_cpp: 10 })), [], "2026-12-09");
    const [top, demais] = gruposDespesasFacchini(linhas, "todos");
    expect(top.linhas.map(l => l.id)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(demais.linhas.map(l => l.id)).toEqual([2, 1]);
    expect(top.totais).toEqual([75, 0, 0, 0, 0, 0, 75]);
    expect(demais.totais).toEqual([3, 0, 0, 0, 0, 0, 3]);
    expect([top.sinistralidade, demais.sinistralidade]).toEqual([75, 15]);
    expect(top.totais[6] + demais.totais[6]).toBe(78);
  });
  it("refaz Top 10 para o vínculo selecionado e mantém Demais vazio se houver menos de dez", () => {
    const linhas = despesasPorBeneficiario(Array.from({ length: 12 }, (_, i) => ({ cd_matricula: i + 1, dt_competencia: 202609, tp_relacionamento: i % 2 ? "TITULAR" : "DEPENDENTE", vl_desp_internacao: i + 1 })), [], "2026-12-09");
    const [top, demais] = gruposDespesasFacchini(linhas, "titular");
    expect(top.linhas.map(l => l.id)).toEqual([12, 10, 8, 6, 4, 2]);
    expect(top.totais[6]).toBe(42);
    expect(demais.linhas).toEqual([]);
    expect(demais.totais[6]).toBe(0);
    expect(top.sinistralidade).toBeNull();
  });
  it("soma todas as seis categorias e as competências sem duplicar beneficiários", () => {
    const [l] = despesasPorBeneficiario([base, { ...base, dt_competencia: 202609 }], [], "2026-12-09");
    expect([l.internacao, l.terapia, l.exames, l.consultas, l.emergencias, l.outras, l.total]).toEqual([20, 40, 60, 80, 100, 120, 420]);
  });
  it("calcula sinistralidade pela despesa total sobre todas as receitas", () => {
    const [l] = despesasPorBeneficiario([base, { ...base, dt_competencia: 202609, vl_rec_cpp: 200 }], [], "2026-12-09");
    expect(l.receitas).toBe(350);
    expect(l.sinistralidade).toBe(120);
  });
  it("ordena pelas maiores despesas e exclui quem não teve despesas", () => {
    const ls = despesasPorBeneficiario([base, { ...base, cd_matricula: 2, vl_desp_internacao: 500 }, { cd_matricula: 3, dt_competencia: 202609 }], [], "2026-12-09");
    expect(ls.map(l => l.id)).toEqual([2, 1]);
  });
  it("preserva matrícula alternativa e usa vínculo mais recente e idade na data", () => {
    const [l] = despesasPorBeneficiario([{ ...base, dt_competencia: 202609, tp_relacionamento: "DEPENDENTE" }, base], [{ cd_matricula: 1, cd_mat_alternativa: "300800000101", dt_nascimento: "2000-12-10" }], "2026-12-09");
    expect([l.matricula, l.titular, l.idade]).toEqual(["300800000101", false, 25]);
  });
  it("não inventa uma taxa para beneficiário sem receita", () => {
    expect(despesasPorBeneficiario([{ ...base, vl_rec_cpp: 0, vl_rec_copart: 0, vl_rec_outros: 0 }], [], "2026-12-09")[0].sinistralidade).toBeNull();
  });
  it("separa despesas pelo vínculo de cada competência quando ele muda", () => {
    const rows = [base, { ...base, dt_competencia: 202609, tp_relacionamento: "DEPENDENTE" }];
    const titular = despesasPorBeneficiario(rows, [], "2026-12-09", "titular");
    const dependente = despesasPorBeneficiario(rows, [], "2026-12-09", "dependente");
    expect(titular[0].total).toBe(210);
    expect(dependente[0].total).toBe(210);
    expect(titular[0].total + dependente[0].total).toBe(despesasPorBeneficiario(rows, [], "2026-12-09")[0].total);
  });
});
