import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLUNAS_IMAGEM_CSV, PRESTADORES_IMAGEM_CSV, linhaImagemCsv, regiaoImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";
import { REGIOES_IMAGEM_CSV } from "./imagemCsvRegioes";

const base: MovimentoImagemCsv = { ideAssist: 1, bscmp: 202605, cdcrdexe: 7843, dscrdexe: "HOSP BENEF PORTUGUESA DE S J RIO PRETO", catipgui: "Internacao", nrgui: 633733719, cdamb: 40901475, dsamb: "DOPPLER COLORIDO ARTERIAL DE MEMBRO INFERIOR - UNILATERAL", qtexe: 2, vrevt: 1337.94 };

describe("Imagem CSV por guia", () => {
  it("mantém os nove campos do arquivo na ordem pedida e acrescenta guia e cidade", () => {
    expect(COLUNAS_IMAGEM_CSV.filter(c => c !== "CIDADE" && c !== "NRGUI")).toEqual(["COMP", "REGIAO", "CDCRDEXE", "DSCRD", "LOCAL", "CDAMB", "DSAMB", "QTD", "VALOR"]);
    expect(COLUNAS_IMAGEM_CSV).toContain("NRGUI");
    expect(COLUNAS_IMAGEM_CSV).toContain("CIDADE");
  });
  it("copia as regiões dos prestadores exatamente do arquivo enviado", () => {
    const csv = readFileSync("src/data/imagem-csv-prestadores.csv", "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(";"));
    expect(csv).toHaveLength(131);
    expect(Object.entries(REGIOES_IMAGEM_CSV).sort()).toEqual(csv.map(([c, r]) => [c, r]).sort());
    expect(PRESTADORES_IMAGEM_CSV).toHaveLength(131);
    expect(regiaoImagemCsv(900016)).toBe("Regiao");
    expect(regiaoImagemCsv("toString")).toBe("Não informado");
    expect(regiaoImagemCsv(null)).toBe("Não informado");
  });
  it("monta uma linha por evento da guia com região do arquivo e cidade do cadastro", () => {
    const { id, valores } = linhaImagemCsv(base);
    expect(id).toBe(1);
    expect(valores).toHaveLength(COLUNAS_IMAGEM_CSV.length);
    expect(valores[0]).toBe("05/2026");
    expect(valores[1]).toBe(REGIOES_IMAGEM_CSV["7843"]);
    expect(valores.slice(2, 4)).toEqual(["7843", "HOSP BENEF PORTUGUESA DE S J RIO PRETO"]);
    expect(valores.slice(5)).toEqual(["Internacao", "633733719", "40901475", "DOPPLER COLORIDO ARTERIAL DE MEMBRO INFERIOR - UNILATERAL", "2", "1.337,94"]);
  });
  it("preserva zero e negativos e não inventa valores ausentes", () => {
    expect(linhaImagemCsv({ ...base, vrevt: -246.77, qtexe: 0 }).valores.slice(-2)).toEqual(["0", "-246,77"]);
    expect(linhaImagemCsv({ ...base, vrevt: 0 }).valores.at(-1)).toBe("0,00");
    expect(linhaImagemCsv({ ...base, vrevt: null, qtexe: "None", nrgui: null, catipgui: " " }).valores.slice(5)).toEqual(["Não informado", "Não informado", "40901475", base.dsamb, "Não informado", "Não informado"]);
  });
});
