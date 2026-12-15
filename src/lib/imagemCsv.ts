import { cidadePrestadorImagem } from "./procedimentosImagem";
import { REGIOES_IMAGEM_CSV } from "./imagemCsvRegioes";

/** One assistencial event (one guide line) of a provider and procedure present in the user-supplied imagem.csv. */
export type MovimentoImagemCsv = {
  ideAssist: number; bscmp: number | null;
  cdcrdexe: number | string | null; dscrdexe: string | null; catipgui: string | null;
  nrgui: number | string | null; cdamb: number | string | null; dsamb: string | null;
  qtexe: number | string | null; vrevt: number | string | null;
};
export const CAMPOS_IMAGEM_CSV = "ideAssist,bscmp,cdcrdexe,dscrdexe,catipgui,nrgui,cdamb,dsamb,qtexe,vrevt";
/** The nine imagem.csv fields plus the guide number and the provider city asked for the per-guide view. */
export const COLUNAS_IMAGEM_CSV = ["COMP", "REGIAO", "CDCRDEXE", "DSCRD", "CIDADE", "LOCAL", "NRGUI", "CDAMB", "DSAMB", "QTD", "VALOR"] as const;
export const TAMANHO_PAGINA_IMAGEM_CSV = 100;
const NUMERICAS = new Set<number>([COLUNAS_IMAGEM_CSV.indexOf("QTD"), COLUNAS_IMAGEM_CSV.indexOf("VALOR")]);
export const colunaNumericaImagemCsv = (indice: number) => NUMERICAS.has(indice);
/** Providers of the file, the only ones with a REGIAO; other providers never enter the grid. */
export const PRESTADORES_IMAGEM_CSV: readonly number[] = Object.keys(REGIOES_IMAGEM_CSV).map(Number);

const fmtQtd = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });
const fmtValor = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vazio = (v: unknown) => v === null || v === undefined || /^(?:\s*|none|null|nan)$/i.test(String(v));
const texto = (v: unknown) => vazio(v) ? "Não informado" : String(v).trim();
function numero(v: number | string | null, fmt: Intl.NumberFormat) {
  if (vazio(v)) return "Não informado";
  const n = Number(v);
  return Number.isFinite(n) ? fmt.format(n) : "Não informado";
}
export function regiaoImagemCsv(codigo: number | string | null): string {
  const chave = codigo === null ? "" : String(codigo).trim();
  return Object.prototype.hasOwnProperty.call(REGIOES_IMAGEM_CSV, chave) ? REGIOES_IMAGEM_CSV[chave] : "Não informado";
}
/** Values in COLUNAS_IMAGEM_CSV order; zero and negative amounts are kept as they are in the source. */
export function linhaImagemCsv(r: MovimentoImagemCsv) {
  const comp = vazio(r.bscmp) ? "" : String(r.bscmp);
  return { id: r.ideAssist, valores: [
    /^\d{6}$/.test(comp) ? `${comp.slice(4)}/${comp.slice(0, 4)}` : "Não informado",
    regiaoImagemCsv(r.cdcrdexe), texto(r.cdcrdexe), texto(r.dscrdexe), cidadePrestadorImagem(r.cdcrdexe),
    texto(r.catipgui), texto(r.nrgui), texto(r.cdamb), texto(r.dsamb), numero(r.qtexe, fmtQtd), numero(r.vrevt, fmtValor),
  ] };
}
