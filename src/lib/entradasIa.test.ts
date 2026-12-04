import { describe, expect, it } from "vitest";
import { executarConsultaEntradas } from "./entradasIa";

const ctx = { grupos: { "1": "LOJA" }, descricoes: new Map<string, string>(), campoData: "dt_vigencia_beneficiario" };
const rows = [
  { cd_mat_alternativa: 1800000001, cd_vendedor: 1, nm_vendedor: "ANA", ds_plano: "P1", dt_vigencia_beneficiario: "2026-01-10" },
  { cd_mat_alternativa: 1800000001, cd_vendedor: 1, nm_vendedor: "ANA", ds_plano: "P1", dt_vigencia_beneficiario: "2026-02-10" },
  { cd_mat_alternativa: 1900000002, cd_vendedor: 2, nm_vendedor: "BIA", ds_plano: "P2", dt_vigencia_beneficiario: "2026-02-15" },
];

describe("consulta da IA de Entradas", () => {
  it("conta matrículas distintas, como o grid", () => {
    expect(executarConsultaEntradas(rows, { filtros: null, agruparPor: null, limiteGrupos: null, listarEntradas: null }, ctx).matriculas).toBe(2);
  });
  it("filtra pelo plano de 4 dígitos da matrícula e por data", () => {
    const r = executarConsultaEntradas(rows, { filtros: { dataDe: "2026-02-01", dataAte: null, vendedor: null, grupo: null, planoCodigo: "18", produto: null, empresa: null, cidade: null, uf: null, nome: null }, agruparPor: null, limiteGrupos: null, listarEntradas: null }, ctx);
    expect(r.linhas).toBe(1);
  });
});
