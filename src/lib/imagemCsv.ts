import { cidadePrestadorImagem } from "./procedimentosImagem";
import { PRESTADORES_ARQUIVO_IMAGEM_CSV } from "./imagemCsvRegioes";

/** One image-procedure event imported from the user-supplied assistencial.xlsx (View_eAssistencial) into Lovable Cloud. */
export type MovimentoImagemCsv = {
  ide_assist: number | string; bscmp: number | string | null;
  cdcrdexe: number | string | null; dscrdexe: string | null; catipgui: string | null;
  nrgui: number | string | null; cdamb: number | string | null; dsamb: string | null;
  qtexe: number | string | null; vrevt: number | string | null;
};
export const FONTE_IMAGEM_CSV = "assistencial_imagem";
export const CAMPOS_IMAGEM_CSV = "ide_assist,bscmp,cdcrdexe,dscrdexe,catipgui,nrgui,cdamb,dsamb,qtexe,vrevt";
/** Competence then the unique event id, matching the table index, so pages never skip or repeat a line. */
export const ORDEM_IMAGEM_CSV = ["bscmp", "ide_assist"] as const;
export const COLUNAS_IMAGEM_CSV = ["COMP", "REGIAO", "CDCRDEXE", "DSCRD", "CIDADE", "LOCAL", "NRGUI", "CDAMB", "DSAMB", "QTD", "VALOR"] as const;
export const TAMANHO_PAGINA_IMAGEM_CSV = 100;
const NUMERICAS = new Set<number>([COLUNAS_IMAGEM_CSV.indexOf("QTD"), COLUNAS_IMAGEM_CSV.indexOf("VALOR")]);
export const colunaNumericaImagemCsv = (indice: number) => NUMERICAS.has(indice);

const fmtQtd = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });
const fmtValor = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vazio = (v: unknown) => v === null || v === undefined || /^(?:\s*|none|null|nan)$/i.test(String(v));
const texto = (v: unknown) => vazio(v) ? "Não informado" : String(v).trim();
function numero(v: number | string | null, fmt: Intl.NumberFormat) {
  if (vazio(v)) return "Não informado";
  const n = Number(v);
  return Number.isFinite(n) ? fmt.format(n) : "Não informado";
}
const tem = (mapa: object, chave: string) => Object.prototype.hasOwnProperty.call(mapa, chave);
/** REGIAO has no field in the imported base: it comes from the saved per-provider list; never inferred for other providers. */
export function regiaoImagemCsv(cdcrdexe: number | string | null): string {
  const chave = vazio(cdcrdexe) ? "" : String(cdcrdexe).trim();
  return tem(PRESTADORES_ARQUIVO_IMAGEM_CSV, chave) ? PRESTADORES_ARQUIVO_IMAGEM_CSV[chave][0] : "Não informado";
}
/** Values in COLUNAS_IMAGEM_CSV order; zero and negative amounts are kept as they are in the source. */
export function linhaImagemCsv(r: MovimentoImagemCsv): string[] {
  const comp = vazio(r.bscmp) ? "" : String(r.bscmp);
  return [
    /^\d{6}$/.test(comp) ? `${comp.slice(4)}/${comp.slice(0, 4)}` : "Não informado",
    regiaoImagemCsv(r.cdcrdexe), texto(r.cdcrdexe), texto(r.dscrdexe),
    vazio(r.cdcrdexe) ? "Não informado" : cidadePrestadorImagem(String(r.cdcrdexe).trim()),
    texto(r.catipgui), texto(r.nrgui), texto(r.cdamb), texto(r.dsamb),
    numero(r.qtexe, fmtQtd), numero(r.vrevt, fmtValor),
  ];
}

/** Grid asked on 16/12/2026 for the three image menus: executor name and the summed value for the applied period, aggregated in the database. */
export type FonteImagemSoma = "mv" | "sb" | "hipo";
export type SomaImagem = { nome: string | null; soma: number | string | null };
/** Menu label and the source field names shown as headers; the three menus share one screen. */
export const FONTES_IMAGEM_SOMA: Readonly<Record<FonteImagemSoma, { rotulo: string; colunas: readonly [string, string] }>> = {
  mv: { rotulo: "Exames Imagem MV", colunas: ["NM_PRESTADOR", "SOMA VL_TOTAL_PAGO"] },
  sb: { rotulo: "Exames Imagem SB", colunas: ["DSCRDEXE", "SOMA VREVT"] },
  hipo: { rotulo: "Exames Imagem Hipo", colunas: ["DSCRD", "SOMA VALOR"] },
};
/** Active comparison sources; the retired Hipo data remains preserved but is not queried by the screen. */
export const ORDEM_FONTES_IMAGEM_COMPARA: readonly FonteImagemSoma[] = ["mv", "sb"];
export const MSG_IMAGEM_MV_SEM_FUNCAO = "Não foi possível somar Exames Imagem MV: a função imagem_mv_por_prestador ainda não foi instalada na base Hostinger.";
/** Formats the database sums in the order received (largest first) and totals them in whole cents. */
export function gridSomaImagem(somas: SomaImagem[]) {
  let centavos = 0;
  const linhas = somas.map(s => {
    const n = Number(s.soma ?? 0), valor = Number.isFinite(n) ? n : 0;
    centavos += Math.round(valor * 100);
    return [texto(s.nome), fmtValor.format(valor)] as [string, string];
  });
  return { linhas, total: fmtValor.format(centavos / 100) };
}
