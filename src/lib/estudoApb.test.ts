import { describe, expect, it } from "vitest";
import { linhasEstudoApb, periodoEstudoApb, periodoSelecionadoEstudoApb, PERIODO_PADRAO_ESTUDO_APB, resumoCarteiraEstudoApb, resumoSinistralidadeApb, dataPosicaoEstudoApb, type MovimentoSinistralidadeApb, type CarteiraEstudoApb } from "./estudoApb";
import { DEFAULTS_APB } from "./propostaApbDefaults";
import { escalarVidas, gridsN5, parseApb, tabelaDependente, tabelaLinear, projecaoFaixas } from "./propostaApb";
import csv from "@/data/propostaApb/vidasPrecos20261029";

describe("Estudo APB", () => {
  const movimento: MovimentoSinistralidadeApb = { cd_matricula: 1, vl_rec_cpp: 100, vl_rec_copart: 20, vl_rec_outros: 5, vl_desp_consulta: 10, vl_desp_urgencia: 20, vl_desp_internacao: 30, vl_desp_terapia: 40, vl_desp_exame: 50, vl_desp_outros: 60 };
  it("conta vidas distintas separadamente por mensalidade, copart e despesas no período", () => {
    const r = resumoSinistralidadeApb([movimento, movimento, { ...movimento, cd_matricula: 2, vl_rec_cpp: 0, vl_rec_copart: 0 }], { 1: "2290", 2: "2490" }, { 1: "00000000001", 2: "00000000002" });
    expect(r.total.vidasMensalidades).toBe(1);
    expect(r.total.vidasCopart).toBe(1);
    expect(r.total.vidasDespesas).toBe(2);
    expect(r.planos[1].vidasMensalidades).toBe(0);
  });
  it("soma receitas inclusive outras, as seis despesas, saldo e taxa pela razão dos totais", () => {
    const r = resumoSinistralidadeApb([movimento, { ...movimento, cd_matricula: 2, vl_rec_cpp: 200 }], { 1: "2290", 2: "2490" }, { 1: "00000000001", 2: "00000000002" });
    expect(r.total.recMensalidades).toBe(300);
    expect(r.total.recCopart).toBe(40);
    expect(r.total.receitas).toBe(350);
    expect(r.total.despesas).toBe(420);
    expect(r.total.saldo).toBe(-70);
    expect(r.total.sinistralidade).toBe(120);
    expect(r.planos[2].sinistralidade).toBeNull();
  });
  it("abre com De e Até em setembro de 2026", () => {
    expect(PERIODO_PADRAO_ESTUDO_APB).toEqual({ de: 202609, ate: 202609, label: "09/2026 a 09/2026" });
  });
  it("cards e resumo contam uma matrícula ativa em Até, sem somar movimentos ou planos externos", () => {
    const r: CarteiraEstudoApb = { tp_linha: "E", tp_plano: "SAUDE", nr_cpf: "00000000001", cd_matricula: 1, cd_mat_alternativa: "229000000100", dt_momento: "2026-01-01", dt_vigencia_beneficiario: "2020-01-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: "2000-01-01", tp_acomodacao: "PRATA", tp_relacionamento: "DEPENDENTE", vl_tmm: 100 };
    const resumo = resumoCarteiraEstudoApb([r, { ...r, dt_momento: "2026-02-01", vl_tmm: 200 }, { ...r, dt_momento: "2026-10-01", vl_tmm: 999 }, { ...r, nr_cpf: "00000000002", cd_matricula: 2, cd_mat_alternativa: "229000000200", dt_desligamento: "2026-09-01" }, { ...r, nr_cpf: "00000000003", cd_matricula: 3, cd_mat_alternativa: "301900000100" }], [{ cd_matricula: 1, dt_nascimento: "1990-01-01", tp_relacionamento: "TITULAR" }], "2026-09-30");
    expect(resumo.total.vidas).toBe(1);
    expect(resumo.total.titulares).toBe(1);
    expect(resumo.total.mensalidade).toBe(999);
    expect(resumo.total.idadeMedia).toBe(36);
    expect(resumo.planos[0].mensalidade).toBe(999);
    expect(resumo.planos.reduce((s, p) => s + p.vidas, 0)).toBe(resumo.total.vidas);
  });
  it("posição da carteira é o último dia de Até", () => {
    expect(dataPosicaoEstudoApb(202609)).toBe("2026-09-30");
    expect(dataPosicaoEstudoApb(202402)).toBe("2024-02-29");
  });
  const beneficiario: CarteiraEstudoApb = { tp_linha: "E", tp_plano: "SAUDE", nr_cpf: "00000000010", cd_matricula: 10, cd_mat_alternativa: "249000000100", dt_momento: "2026-10-16", dt_vigencia_beneficiario: "2026-09-01", dt_desligamento: null, dt_reativacao: null, dt_nascimento: "1990-01-01", tp_acomodacao: "PRATA", tp_relacionamento: "TITULAR", vl_tmm: 100 };
  it("ignora dt_momento posterior a 30/09/2026 e não repete a matrícula", () => {
    const resumo = resumoCarteiraEstudoApb([beneficiario, { ...beneficiario, dt_momento: "2027-01-01" }], [], "2026-09-30");
    expect(resumo.planos[1].vidas).toBe(1);
    expect(resumo.total.vidas).toBe(1);
  });
  it("exclui canceladas em 30/09/2026 e antes desse dia, como Área Geográfica", () => {
    const resumo = resumoCarteiraEstudoApb([{ ...beneficiario, dt_desligamento: "2026-09-30T00:00:00" }, { ...beneficiario, nr_cpf: "00000000011", cd_matricula: 11, cd_mat_alternativa: "249000000200", dt_desligamento: "2026-09-29" }], [], "2026-09-30");
    expect(resumo.planos[1].vidas).toBe(0);
    expect(resumo.total.vidas).toBe(0);
  });
  it("inclui vigência no último dia de Até e exclui vigência posterior", () => {
    const resumo = resumoCarteiraEstudoApb([{ ...beneficiario, dt_vigencia_beneficiario: "2026-09-30" }, { ...beneficiario, nr_cpf: "00000000011", cd_matricula: 11, cd_mat_alternativa: "249000000200", dt_vigencia_beneficiario: "2026-10-01" }], [], dataPosicaoEstudoApb(202609));
    expect(resumo.total.vidas).toBe(1);
  });
  it("inclui reativação até 30/09/2026, mas não a posterior", () => {
    const resumo = resumoCarteiraEstudoApb([{ ...beneficiario, dt_desligamento: "2026-09-10", dt_reativacao: "2026-09-30" }, { ...beneficiario, nr_cpf: "00000000011", cd_matricula: 11, cd_mat_alternativa: "249000000200", dt_desligamento: "2026-09-10", dt_reativacao: "2026-10-01" }], [], "2026-09-30");
    expect(resumo.total.vidas).toBe(1);
  });
  it("seleciona somente os três planos APB e preserva os valores reais", () => {
    const row = { plano: "2290", faixa: "0 a 18 anos", vidas: 20, rec_cpp: 100, rec_copart: 25, rec_total: 130, desp_total: 90 };
    expect(linhasEstudoApb([row, { ...row, plano: "3019" }])).toEqual([{ plano: "2290", faixa: "00 a 18", vidas: 20, recCpp: 100, recCopart: 25, recTotal: 130, despTotal: 90 }]);
  });
  it("De é Até menos exatamente 11 meses, incluindo 12 competências", () => {
    expect(periodoEstudoApb(2026, 10)).toEqual({ de: 202511, ate: 202610, label: "11/2025 a 10/2026" });
    expect(periodoEstudoApb(2026, 1).de).toBe(202502);
    expect(periodoEstudoApb(2026, 9)).toEqual({ de: 202510, ate: 202609, label: "10/2025 a 09/2026" });
  });
  it("consulta os meses digitados sem alterar o intervalo", () => {
    expect(periodoSelecionadoEstudoApb("2026-01", "2026-04", "2026-09")).toEqual({ de: 202601, ate: 202604, label: "01/2026 a 04/2026" });
  });
  it("rejeita período invertido", () => expect(() => periodoSelecionadoEstudoApb("2026-05", "2026-04", "2026-09")).toThrow("De deve"));
  it("rejeita meses posteriores ao fechamento", () => expect(() => periodoSelecionadoEstudoApb("2026-01", "2026-10", "2026-09")).toThrow("último mês fechado"));
  for (const n of [3, 4] as const) it(`preserva o cenário ${n === 3 ? "Racional" : "Estratégico"} da Proposta APB`, () => {
    const v = DEFAULTS_APB[n];
    const g = gridsN5(escalarVidas(parseApb(csv).linhas), tabelaLinear(v.linEnf), tabelaDependente(v.depBase));
    expect(g.todos.total.total).toBe(1428);
    const p = projecaoFaixas([g.todos.total.mensalidade], v.sinPct / 100, v.copartPct / 100).faixas[0];
    expect(p.recCopart).toBeCloseTo(g.todos.total.mensalidade * 12 * 0.25, 5);
    expect(p.despTotal).toBeCloseTo(p.recTotal * (n === 3 ? 0.99 : 0.9), 5);
  });
});