import { describe, expect, it } from "vitest";
import { beneficiariosAtivosEstudoApb, consolidarCarteiraEstudoApb, mensalidadesEstudoApb, resumoCarteiraEstudoApb, resumoSinistralidadeApb, type CarteiraEstudoApb, type MovimentoSinistralidadeApb } from "./estudoApb";

const r: CarteiraEstudoApb = { tp_linha: "E", tp_plano: "SAUDE", nr_cpf: "0", cd_matricula: 1, cd_mat_alternativa: "249000045000", dt_momento: "2027-01-01", dt_vigencia_beneficiario: "2026-01-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: "1990-01-01", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR", vl_tmm: 100 };
const mov: MovimentoSinistralidadeApb = { cd_matricula: 1, vl_rec_cpp: 100, vl_rec_copart: 20, vl_rec_outros: 0, vl_desp_consulta: 30, vl_desp_urgencia: 0, vl_desp_internacao: 0, vl_desp_terapia: 0, vl_desp_exame: 0, vl_desp_outros: 0 };
const resumo = (rows: CarteiraEstudoApb[]) => resumoCarteiraEstudoApb(rows, [], "2026-09-30");

describe("Estudo APB com o critério da Área Geográfica", () => {
  it("conta matrícula alternativa uma vez, sem depender de CPF ou ID MV", () => {
    const rows = [r, { ...r, cd_matricula: 2, dt_vigencia_beneficiario: "2026-09-01" }];
    expect(resumo(rows).total.vidas).toBe(1);
    expect(beneficiariosAtivosEstudoApb(rows, [], "2026-09-30")).toHaveLength(1);
  });
  it("conta matrículas alternativas diferentes mesmo com o mesmo CPF", () => {
    expect(resumo([{ ...r, nr_cpf: "01234567890" }, { ...r, nr_cpf: "01234567890", cd_mat_alternativa: "249000045001", cd_matricula: 2 }]).total.vidas).toBe(2);
  });
  it("usa a última vigência até a posição e ignora a futura", () => {
    const rows = [r, { ...r, dt_vigencia_beneficiario: "2026-10-01" }];
    expect(consolidarCarteiraEstudoApb(rows, "2026-09-30")[0].dt_vigencia_beneficiario).toBe("2026-01-01");
    expect(resumo(rows).total.vidas).toBe(1);
  });
  it("último cancelamento até a posição prevalece sobre registro antigo sem cancelamento", () => {
    const rows = [r, { ...r, dt_desligamento: "2026-09-29" }];
    expect(consolidarCarteiraEstudoApb(rows, "2026-09-30")[0].dt_desligamento).toBe("2026-09-29");
    expect(resumo(rows).total.vidas).toBe(0);
  });
  it("usa a última reativação até a posição, posterior ao último cancelamento", () => {
    const rows = [{ ...r, dt_desligamento: "2026-09-10", dt_reativacao: "2026-08-01" }, { ...r, dt_desligamento: "2026-07-01", dt_reativacao: "2026-09-20" }];
    expect(consolidarCarteiraEstudoApb(rows, "2026-09-30")[0].dt_reativacao).toBe("2026-09-20");
    expect(resumo(rows).total.vidas).toBe(1);
  });
  it("cancelamento em 30/09/2026 sem reativação conta como ativo no resumo e na lista", () => {
    const rows = [{ ...r, dt_desligamento: "2026-09-30" }];
    expect(resumo(rows).total.vidas).toBe(1);
    expect(beneficiariosAtivosEstudoApb(rows, [], "2026-09-30")).toHaveLength(1);
  });
  it("reativação no mesmo dia do cancelamento não reativa a matrícula", () => {
    expect(resumo([{ ...r, dt_desligamento: "2026-09-01", dt_reativacao: "2026-09-01" }]).total.vidas).toBe(0);
    expect(resumo([{ ...r, dt_desligamento: "2026-09-01", dt_reativacao: "2026-09-02" }]).total.vidas).toBe(1);
  });
  it("ignora cancelamentos e reativações futuros sem apagar os anteriores", () => {
    const rows = [{ ...r, dt_desligamento: "2026-09-01", dt_reativacao: "2026-09-02" }, { ...r, dt_desligamento: "2026-10-01", dt_reativacao: "2026-10-02" }];
    expect(consolidarCarteiraEstudoApb(rows, "2026-09-30")[0]).toMatchObject({ dt_desligamento: "2026-09-01", dt_reativacao: "2026-09-02" });
    expect(resumo(rows).total.vidas).toBe(1);
  });
  it("usa somente linhas E de Saúde e a matrícula alternativa até 399999999999", () => {
    for (const invalid of [{ ...r, tp_linha: "S" }, { ...r, tp_plano: "ODONTO" }, { ...r, cd_mat_alternativa: "2490000450000" }]) expect(resumo([invalid]).total.vidas).toBe(0);
    expect(resumo([r]).total.vidas).toBe(1);
  });
  it("conta vidas financeiras pela matrícula alternativa preservando todos os valores dos IDs MV", () => {
    const matriculas = { 1: "249000045000", 2: "249000045000" };
    const rows = [mov, { ...mov, cd_matricula: 2 }];
    expect(resumoSinistralidadeApb(rows, { 1: "2490", 2: "2490" }, matriculas).total).toMatchObject({ vidasMensalidades: 1, vidasCopart: 1, vidasDespesas: 1, recMensalidades: 200, recCopart: 40, receitas: 240, despesas: 60 });
    expect(mensalidadesEstudoApb(rows, matriculas)).toEqual({ valores: { "249000045000": 200 }, positivas: ["249000045000"] });
  });
});