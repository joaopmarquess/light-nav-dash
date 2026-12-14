import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { BASE_IMAGEM_INICIAL, cidadePrestadorImagem, valorEventoImagem, linhasImagem, periodoImagem, type MovimentoImagem } from "./procedimentosImagem";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import cidadesPrestadores from "@/data/prestadoresImagemCidades.json";

const movimento: MovimentoImagem = { ideAssist: 1, bscmp: 202510, cdregusr: 1800626000, nmcli: "Nome do movimento", dsmunben: "Cidade do movimento", cdcrdexe: 316, dscrdexe: "Executor", cdcrdsol: 68533, dscrdsol: "Solicitante", nrgui: 123, dtexe: "2025-10-03T12:00:00", cdamb: 40901475, dsamb: "DOPPLER COLORIDO ARTERIAL DE MEMBRO INFERIOR - UNILATERAL", vrevt: 1234.56 };
const cadastro = { CDREGUSR: 1800626000, NOME_BENEFICIARIO: "Nome cadastral", NASCIMENTO: "1978-02-26", CIDADE_OFICIAL: "Cidade cadastral" };
describe("Procedimentos de imagem", () => {
  it("exibe o vrevt de cada evento sem agregar nem transformar ausência em zero", () => {
    const valores = [1234.56, "89.70", 0, -25.5, null, "", "None"];
    const rows = linhasImagem(valores.map((vrevt, i) => ({ ...movimento, ideAssist: i + 1, vrevt })), [], "2025-10", "2026-09");
    expect(rows.map(r => r.valores[15])).toEqual(["R$\u00a01.234,56", "R$\u00a089,70", "R$\u00a00,00", "-R$\u00a025,50", "Não informado", "Não informado", "Não informado"]);
    expect(valorEventoImagem(Infinity)).toBe("Não informado");
  });
  it("usa o período solicitado e valida a ordem das bases", () => {
    expect(BASE_IMAGEM_INICIAL).toEqual({ de: "2025-10", ate: "2026-09" });
    expect(periodoImagem("2025-10", "2026-09")).toEqual({ inicio: 202510, fim: 202609 });
    expect(() => periodoImagem("2026-09", "2025-10")).toThrow();
    expect(() => periodoImagem("2026-13", "2026-09")).toThrow();
  });
  it("inclui só os códigos do CSV e as bases inclusivas", () => {
    expect(PROCEDIMENTOS_IMAGEM).toHaveLength(229);
    expect(new Set(PROCEDIMENTOS_IMAGEM).size).toBe(229);
    const csv = readFileSync("src/data/procedimentos-imagem.csv", "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1).map(Number);
    expect([...PROCEDIMENTOS_IMAGEM]).toEqual(csv);
    const rows = [movimento, { ...movimento, ideAssist: 2, bscmp: 202609 }, { ...movimento, ideAssist: 3, bscmp: 202509 }, { ...movimento, ideAssist: 4, bscmp: 202610 }, { ...movimento, ideAssist: 5, cdamb: 99999999 }];
    expect(linhasImagem(rows, [], "2025-10", "2026-09").map(r => r.id)).toEqual([1, 2]);
  });
  it("cruza CDREGUSR sem multiplicar procedimentos e mantém executor distinto do solicitante", () => {
    const rows = linhasImagem([movimento, { ...movimento, ideAssist: 2 }], [cadastro, cadastro], "2025-10", "2026-09");
    expect(rows).toHaveLength(2);
    expect(rows[0].valores).toEqual(["10/2025", "1800626000", "Nome cadastral", "26/02/1978", "Cidade cadastral", "316", "Executor", "JALES", "68533", "Solicitante", "SAO JOSE DO RIO PRETO", "123", "03/10/2025", "40901475", movimento.dsamb, "R$\u00a01.234,56"]);
  });
  it("não inventa nascimento nem cidade de prestadores quando falta cadastro", () => {
    const row = linhasImagem([{ ...movimento, cdcrdexe: null, cdcrdsol: 999999999 }], [], "2025-10", "2026-09")[0];
    expect(row.semCadastro).toBe(true);
    expect(row.valores[3]).toBe("Não informado");
    expect(row.valores[7]).toBe("Não informado");
    expect(row.valores[10]).toBe("Não informado");
    expect(cidadePrestadorImagem("toString")).toBe("Não informado");
    expect(cidadePrestadorImagem("")).toBe("Não informado");
  });
  it("recusa escolher arbitrariamente entre cadastros conflitantes", () => {
    const row = linhasImagem([movimento], [cadastro, { ...cadastro, NASCIMENTO: "1980-01-01" }], "2025-10", "2026-09")[0];
    expect(row.semCadastro).toBe(true);
    expect(row.valores[3]).toBe("Não informado");
  });
  it("trata a cidade textual None da fonte como não informada", () => {
    const row = linhasImagem([movimento], [{ ...cadastro, CIDADE_OFICIAL: "None" }], "2025-10", "2026-09")[0];
    expect(row.valores[4]).toBe("Não informado");
  });
  it("preserva todas as cidades do CSV e consolida apenas códigos repetidos idênticos", () => {
    const csv = readFileSync("src/data/prestadores-imagem-cidades.csv", "utf8").trim().split(/\r?\n/).slice(1);
    expect(csv).toHaveLength(4920);
    expect(Object.keys(cidadesPrestadores)).toHaveLength(4366);
    for (const linha of csv) {
      const [codigo, cidade] = linha.split(";");
      expect(cidadePrestadorImagem(codigo)).toBe(cidade);
    }
  });
  it("cruza cada prestador pelo próprio código, sem usar seu nome nem o cadastro do beneficiário", () => {
    const rows = linhasImagem([movimento, { ...movimento, ideAssist: 2, cdcrdexe: "68533", cdcrdsol: "316" }, { ...movimento, ideAssist: 3, cdcrdexe: 999999999, dscrdexe: "FUNDACAO WALDEMAR BARNSLEY PESSOA" }], [], "2025-10", "2026-09");
    expect(rows.map(r => r.id)).toEqual([1, 2, 3]);
    expect(rows.map(r => [r.valores[7], r.valores[10]])).toEqual([["JALES", "SAO JOSE DO RIO PRETO"], ["SAO JOSE DO RIO PRETO", "JALES"], ["Não informado", "SAO JOSE DO RIO PRETO"]]);
  });
});