import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLUNAS_IMAGEM_CSV, FONTE_IMAGEM_CSV, codigoArquivoImagemCsv, linhaImagemCsv, localImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";
import { PRESTADORES_ARQUIVO_IMAGEM_CSV } from "./imagemCsvRegioes";
import { DE_PARA_PRESTADOR_IMAGEM_CSV } from "./imagemCsvDePara";

const csv = (arquivo: string) => readFileSync(arquivo, "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(";"));
const base: MovimentoImagemCsv = { dt_competencia: 202609, nr_guia: 636375079, cd_prestador: 924, nm_prestador: "ASSOCIACAO PORTUGUESA DE BENEFICENCIA DE SAO JOSE DO RIO PRETO", ds_tipo_atendimento: "SP/SADT - SOLICITAÇÃO", tp_carater_atendimento: "E", cd_procedimento: 40901475, ds_procedimento: "DOPPLER COLORIDO ARTERIAL DE MEMBRO INFERIOR - UNILATERAL", qt_pago: 2, vl_total_pago: 1337.94 };

describe("Imagem CSV por guia", () => {
  it("lê a view com dados recentes e mantém os nove campos do arquivo mais guia e cidade", () => {
    expect(FONTE_IMAGEM_CSV).toBe("view_eassistencial");
    expect(COLUNAS_IMAGEM_CSV.filter(c => c !== "CIDADE" && c !== "NRGUI")).toEqual(["COMP", "REGIAO", "CDCRDEXE", "DSCRD", "LOCAL", "CDAMB", "DSAMB", "QTD", "VALOR"]);
    expect(COLUNAS_IMAGEM_CSV).toContain("NRGUI");
    expect(COLUNAS_IMAGEM_CSV).toContain("CIDADE");
  });
  it("copia prestadores do arquivo e a ligação de códigos exatamente das fontes guardadas", () => {
    const prestadores = csv("src/data/imagem-csv-prestadores.csv");
    expect(prestadores).toHaveLength(131);
    expect(Object.entries(PRESTADORES_ARQUIVO_IMAGEM_CSV).map(([c, [r, n]]) => [c, r, n]).sort()).toEqual(prestadores.sort());
    const ligacao = csv("src/data/imagem-csv-depara-prestadores.csv");
    expect(ligacao).toHaveLength(218);
    expect(Object.entries(DE_PARA_PRESTADOR_IMAGEM_CSV).sort()).toEqual(ligacao.sort());
  });
  it("liga o prestador pelo código vindo das guias e só depois pelo nome exato", () => {
    expect(codigoArquivoImagemCsv(924, "QUALQUER NOME")).toBe("7843");
    expect(codigoArquivoImagemCsv(99999999, "  mama   imagem ")).toBe("7611");
    expect(codigoArquivoImagemCsv(99999999, "Clinica Salve - Vascular")).toBe("900021");
    expect(codigoArquivoImagemCsv(99999999, "MAMA IMAGEM LTDA")).toBeNull();
    expect(codigoArquivoImagemCsv("toString", null)).toBeNull();
  });
  it("classifica o LOCAL como no arquivo", () => {
    expect(localImagemCsv("SOLICITACAO DE INTERNACAO", "U")).toBe("Internacao");
    expect(localImagemCsv("SP/SADT", "U")).toBe("Emergencia");
    expect(localImagemCsv("SP/SADT", "E")).toBe("Eletivo");
    expect(localImagemCsv("SP/SADT - SOLICITAÇÃO", "U")).toBe("Eletivo");
    expect(localImagemCsv("CONSULTA", "E")).toBe("Não informado");
    expect(localImagemCsv(null, "U")).toBe("Não informado");
  });
  it("monta a linha da guia com região e nome do arquivo e cidade do cadastro", () => {
    const valores = linhaImagemCsv(base);
    expect(valores).toHaveLength(COLUNAS_IMAGEM_CSV.length);
    expect(valores).toEqual(["09/2026", "Rio Preto", "7843", "HOSP BENEF PORTUGUESA DE S J RIO PRETO", "SAO JOSE DO RIO PRETO", "Eletivo", "636375079", "40901475", base.ds_procedimento, "2", "1.337,94"]);
  });
  it("não inventa região ou cidade para prestador sem ligação e preserva zero e negativos", () => {
    const semLigacao = linhaImagemCsv({ ...base, cd_prestador: 99999999, nm_prestador: "PRESTADOR NOVO", vl_total_pago: -246.77, qt_pago: 0 });
    expect(semLigacao.slice(1, 5)).toEqual(["Não informado", "Não informado", "PRESTADOR NOVO", "Não informado"]);
    expect(semLigacao.slice(-2)).toEqual(["0", "-246,77"]);
    expect(linhaImagemCsv({ ...base, vl_total_pago: 0 }).at(-1)).toBe("0,00");
    expect(linhaImagemCsv({ ...base, vl_total_pago: null, qt_pago: "None", nr_guia: null }).slice(-2)).toEqual(["Não informado", "Não informado"]);
    expect(linhaImagemCsv({ ...base, nr_guia: null })[6]).toBe("Não informado");
  });
});
