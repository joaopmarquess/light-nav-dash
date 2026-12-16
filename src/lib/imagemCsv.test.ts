import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gridSomaImagem, FONTES_IMAGEM_SOMA, ORDEM_FONTES_IMAGEM_COMPARA, CAMPOS_IMAGEM_CSV, COLUNAS_IMAGEM_CSV, FONTE_IMAGEM_CSV, ORDEM_IMAGEM_CSV, linhaImagemCsv, regiaoImagemCsv, type MovimentoImagemCsv } from "./imagemCsv";
import { PRESTADORES_ARQUIVO_IMAGEM_CSV } from "./imagemCsvRegioes";

const csv = (arquivo: string) => readFileSync(arquivo, "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(";"));
const base: MovimentoImagemCsv = { ide_assist: 987654321, bscmp: 202609, cdcrdexe: 7843, dscrdexe: "HOSP BENEF PORTUGUESA DE S J RIO PRETO", catipgui: "Exame", nrgui: 636375079, cdamb: 40901475, dsamb: "DOPPLER COLORIDO ARTERIAL DE MEMBRO INFERIOR - UNILATERAL", qtexe: 2, vrevt: 1337.94 };

describe("Imagem CSV por evento da base importada", () => {
  it("lê a base importada no Lovable Cloud, sem campos de beneficiário, na ordem do índice", () => {
    expect(FONTE_IMAGEM_CSV).toBe("assistencial_imagem");
    expect(CAMPOS_IMAGEM_CSV).not.toMatch(/nmcli|cpf|cdregusr/i);
    expect(ORDEM_IMAGEM_CSV).toEqual(["bscmp", "ide_assist"]);
    expect(COLUNAS_IMAGEM_CSV).toEqual(["COMP", "REGIAO", "CDCRDEXE", "DSCRD", "CIDADE", "LOCAL", "NRGUI", "CDAMB", "DSAMB", "QTD", "VALOR"]);
  });
  it("mantém a lista de regiões por prestador igual à fonte guardada", () => {
    const prestadores = csv("src/data/imagem-csv-prestadores.csv");
    expect(prestadores).toHaveLength(131);
    expect(Object.entries(PRESTADORES_ARQUIVO_IMAGEM_CSV).map(([c, [r, n]]) => [c, r, n]).sort()).toEqual(prestadores.sort());
  });
  it("monta a linha com código, nome e tipo da própria base, região da lista e cidade do cadastro", () => {
    expect(linhaImagemCsv(base)).toEqual(["09/2026", "Rio Preto", "7843", "HOSP BENEF PORTUGUESA DE S J RIO PRETO", "SAO JOSE DO RIO PRETO", "Exame", "636375079", "40901475", base.dsamb, "2", "1.337,94"]);
    expect(linhaImagemCsv({ ...base, cdcrdexe: 118 })[1]).toBe("Regiao");
  });
  it("não inventa região ou cidade para prestador fora das listas e preserva zero e negativos", () => {
    expect(regiaoImagemCsv(99999999)).toBe("Não informado");
    expect(regiaoImagemCsv("toString")).toBe("Não informado");
    expect(regiaoImagemCsv(null)).toBe("Não informado");
    const fora = linhaImagemCsv({ ...base, cdcrdexe: 99999999, dscrdexe: "PRESTADOR NOVO", vrevt: -246.77, qtexe: 0 });
    expect(fora.slice(1, 5)).toEqual(["Não informado", "99999999", "PRESTADOR NOVO", "Não informado"]);
    expect(fora.slice(-2)).toEqual(["0", "-246,77"]);
    expect(linhaImagemCsv({ ...base, vrevt: 0 }).at(-1)).toBe("0,00");
    expect(linhaImagemCsv({ ...base, vrevt: null, qtexe: "None", nrgui: null, cdcrdexe: null, bscmp: null }))
      .toEqual(["Não informado", "Não informado", "Não informado", base.dscrdexe, "Não informado", "Exame", "Não informado", "40901475", base.dsamb, "Não informado", "Não informado"]);
  });
  it("os três menus de imagem compartilham o grid nome do executor × soma, com total em centavos e negativos preservados", () => {
    expect(Object.values(FONTES_IMAGEM_SOMA).map(f => f.rotulo)).toEqual(["Exames Imagem MV", "Exames Imagem SB", "Exames Imagem Hipo"]);
    expect(ORDEM_FONTES_IMAGEM_COMPARA).toEqual(["mv", "sb", "hipo"]);
    expect(FONTES_IMAGEM_SOMA.sb.colunas).toEqual(["DSCRDEXE", "SOMA VREVT"]);
    expect(FONTES_IMAGEM_SOMA.hipo.colunas).toEqual(["DSCRD", "SOMA VALOR"]);
    expect(FONTES_IMAGEM_SOMA.mv.colunas).toEqual(["NM_PRESTADOR", "SOMA VL_TOTAL_PAGO"]);
    const grid = gridSomaImagem([{ nome: "MAMA IMAGEM", soma: "1234.10" }, { nome: "CLINICA GOLD IMAGEM", soma: 0.2 }, { nome: null, soma: -0.1 }, { nome: "X", soma: null }]);
    expect(grid.linhas).toEqual([["MAMA IMAGEM", "1.234,10"], ["CLINICA GOLD IMAGEM", "0,20"], ["Não informado", "-0,10"], ["X", "0,00"]]);
    expect(grid.total).toBe("1.234,20");
    expect(gridSomaImagem([])).toEqual({ linhas: [], total: "0,00" });
  });
});
