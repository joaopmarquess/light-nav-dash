import { describe, expect, it } from "vitest";
import { beneficiariosAtivosEstudoApb, filtrarBeneficiariosEstudoApb, mensalidadesEstudoApb, resumoCarteiraEstudoApb, type CarteiraEstudoApb, type MovimentoSinistralidadeApb } from "./estudoApb";

const row: CarteiraEstudoApb = { tp_linha: "E", tp_plano: "SAUDE", nr_cpf: "00000000001", cd_matricula: 1, cd_mat_alternativa: "249000045000", dt_momento: "2026-10-01", dt_vigencia_beneficiario: "2018-02-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: null, tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR", vl_tmm: 999 };
const movimento: MovimentoSinistralidadeApb = { cd_matricula: 1, vl_rec_cpp: 0, vl_rec_copart: 0, vl_rec_outros: 0, vl_desp_consulta: 0, vl_desp_urgencia: 0, vl_desp_internacao: 0, vl_desp_terapia: 0, vl_desp_exame: 0, vl_desp_outros: 0 };
describe("Lista de beneficiários do Estudo APB", () => {
  it("reconcilia lista e resumo sem dt_momento e sem repetir matrícula alternativa", () => {
    const rows = [row, row, { ...row, nr_cpf: "00000000002", cd_matricula: 2, cd_mat_alternativa: "249000045001", dt_desligamento: "2026-09-29" }];
    const lista = beneficiariosAtivosEstudoApb(rows, [{ cd_matricula: 1, nm_beneficiario: "José", dt_nascimento: null, tp_relacionamento: null }], "2026-09-30");
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ nome: "José", matriculaAntiga: "249000045000", cancelamento: null });
    expect(lista.length).toBe(resumoCarteiraEstudoApb(rows, [], "2026-09-30").total.vidas);
  });
  it("mensalidade é a soma da Sinistralidade, não vl_tmm da carteira", () => {
    expect(mensalidadesEstudoApb([movimento, { ...movimento, vl_rec_cpp: 40 }, { ...movimento, vl_rec_cpp: 60 }], { 1: "249000045000" }).valores["249000045000"]).toBe(100);
  });
  it("filtra sem mensalidade positiva usando a mesma presença positiva da Sinistralidade", () => {
    const lista = beneficiariosAtivosEstudoApb([row, { ...row, nr_cpf: "00000000002", cd_matricula: 2, cd_mat_alternativa: "249000045001" }], [], "2026-09-30");
    const mensalidades = mensalidadesEstudoApb([movimento, { ...movimento, cd_matricula: 2, vl_rec_cpp: 10 }, { ...movimento, cd_matricula: 2, vl_rec_cpp: -10 }], { 1: "249000045000", 2: "249000045001" });
    expect(filtrarBeneficiariosEstudoApb(lista, mensalidades.positivas, "todos", "", true).map(r => r.matricula)).toEqual([1]);
  });
  it("filtra por plano, nome sem acentos e matrícula antiga", () => {
    const lista = beneficiariosAtivosEstudoApb([row], [{ cd_matricula: 1, nm_beneficiario: "José", dt_nascimento: null, tp_relacionamento: null }], "2026-09-30");
    expect(filtrarBeneficiariosEstudoApb(lista, [], "2490", "jose", false)).toHaveLength(1);
    expect(filtrarBeneficiariosEstudoApb(lista, [], "2890", "", false)).toHaveLength(0);
    expect(filtrarBeneficiariosEstudoApb(lista, [], "todos", "249000045000", false)).toHaveLength(1);
  });
});