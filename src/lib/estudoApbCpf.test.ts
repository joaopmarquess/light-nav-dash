import { describe, expect, it } from "vitest";
import { beneficiariosAtivosEstudoApb, consolidarCpfsEstudoApb, cpfsCarteiraEstudoApb, mensalidadesEstudoApb, resumoCarteiraEstudoApb, resumoSinistralidadeApb, type CarteiraEstudoApb, type MovimentoSinistralidadeApb } from "./estudoApb";

const r: CarteiraEstudoApb = { nr_cpf: "012.345.678-90", cd_matricula: 1, cd_mat_alternativa: "249000045000", dt_momento: "2027-01-01", dt_vigencia_beneficiario: "2026-01-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: "1990-01-01", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR", vl_tmm: 100 };
const mov: MovimentoSinistralidadeApb = { cd_matricula: 1, vl_rec_cpp: 100, vl_rec_copart: 20, vl_rec_outros: 0, vl_desp_consulta: 30, vl_desp_urgencia: 0, vl_desp_internacao: 0, vl_desp_terapia: 0, vl_desp_exame: 0, vl_desp_outros: 0 };

describe("Estudo APB por CPF único e últimas datas", () => {
  it("conta duas matrículas do mesmo CPF como uma vida no resumo e na lista", () => {
    const rows = [r, { ...r, nr_cpf: 1234567890, cd_matricula: 2, dt_vigencia_beneficiario: "2026-09-01" }];
    expect(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas).toBe(1);
    expect(beneficiariosAtivosEstudoApb(rows, [], "2026-09-30")).toHaveLength(1);
    expect(beneficiariosAtivosEstudoApb(rows, [], "2026-09-30")[0].matricula).toBe(2);
  });
  it("usa a última vigência, mesmo posterior a Até, sem recorrer à vigência anterior", () => {
    const rows = [r, { ...r, cd_matricula: 2, dt_vigencia_beneficiario: "2026-10-01" }];
    expect(consolidarCpfsEstudoApb(rows, [])[0].dt_vigencia_beneficiario).toBe("2026-10-01");
    expect(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas).toBe(0);
  });
  it("usa o último cancelamento antes de avaliar atividade, sem deixar registro antigo ativo", () => {
    const rows = [r, { ...r, cd_matricula: 2, dt_desligamento: "2026-09-29" }];
    expect(consolidarCpfsEstudoApb(rows, [])[0].dt_desligamento).toBe("2026-09-29");
    expect(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas).toBe(0);
  });
  it("usa a última reativação, não uma reativação antiga anterior ao último cancelamento", () => {
    const rows = [{ ...r, dt_desligamento: "2026-09-10", dt_reativacao: "2026-08-01" }, { ...r, cd_matricula: 2, dt_desligamento: "2026-07-01", dt_reativacao: "2026-09-20" }];
    expect(consolidarCpfsEstudoApb(rows, [])[0].dt_reativacao).toBe("2026-09-20");
    expect(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas).toBe(1);
  });
  it("consolida cada data independentemente e mantém o cancelamento no último dia como ativo", () => {
    const rows = [r, { ...r, cd_matricula: 2, dt_vigencia_beneficiario: "2026-09-01" }, { ...r, cd_matricula: 3, dt_desligamento: "2026-09-30", dt_reativacao: "2026-09-15" }];
    for (const ordem of [rows, [...rows].reverse()]) {
      expect(consolidarCpfsEstudoApb(ordem, [])[0]).toMatchObject({ dt_vigencia_beneficiario: "2026-09-01", dt_desligamento: "2026-09-30", dt_reativacao: "2026-09-15" });
      expect(resumoCarteiraEstudoApb(ordem, [], "2026-09-30").total.vidas).toBe(1);
    }
  });
  it("conta CPF uma vez em cada categoria financeira e soma todos os valores das matrículas", () => {
    const cpfs = { 1: "01234567890", 2: "01234567890" };
    const movimentos = [mov, { ...mov, cd_matricula: 2 }];
    const resumo = resumoSinistralidadeApb(movimentos, { 1: "2490", 2: "2490" }, cpfs);
    expect(resumo.total).toMatchObject({ vidasMensalidades: 1, vidasCopart: 1, vidasDespesas: 1, recMensalidades: 200, recCopart: 40, receitas: 240, despesas: 60 });
    expect(mensalidadesEstudoApb(movimentos, cpfs)).toEqual({ valores: { "01234567890": 200 }, positivas: ["01234567890"] });
  });
  it("usa CPF do cadastro e não substitui CPF ausente por matrícula", () => {
    const rows = [{ ...r, nr_cpf: null }];
    expect(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas).toBe(0);
    expect(cpfsCarteiraEstudoApb(rows, [{ cd_matricula: 1, nr_cpf: "012.345.678-90", dt_nascimento: null, tp_relacionamento: null }])).toEqual({ 1: "01234567890" });
  });
  it("CPF zero não apaga CPF preenchido em outra linha da carteira ou cadastro", () => {
    const vazio = { cd_matricula: 1, nr_cpf: "0", dt_nascimento: null, tp_relacionamento: null };
    expect(cpfsCarteiraEstudoApb([r, { ...r, nr_cpf: "0" }], [vazio])).toEqual({ 1: "01234567890" });
    expect(cpfsCarteiraEstudoApb([], [{ ...vazio, nr_cpf: "01234567890" }, vazio])).toEqual({ 1: "01234567890" });
  });
});