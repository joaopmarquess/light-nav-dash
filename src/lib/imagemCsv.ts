import { cidadePrestadorImagem } from "./procedimentosImagem";
import { PRESTADORES_ARQUIVO_IMAGEM_CSV } from "./imagemCsvRegioes";
import { DE_PARA_PRESTADOR_IMAGEM_CSV } from "./imagemCsvDePara";

/** One paid guide line of view_eassistencial for a procedure present in the user-supplied imagem.csv. */
export type MovimentoImagemCsv = {
  dt_competencia: number | string | null; nr_guia: number | string | null;
  cd_prestador: number | string | null; nm_prestador: string | null;
  ds_tipo_atendimento: string | null; tp_carater_atendimento: string | null;
  cd_procedimento: number | string | null; ds_procedimento: string | null;
  qt_pago: number | string | null; vl_total_pago: number | string | null;
};
export const FONTE_IMAGEM_CSV = "view_eassistencial";
export const CAMPOS_IMAGEM_CSV = "dt_competencia,nr_guia,cd_prestador,nm_prestador,ds_tipo_atendimento,tp_carater_atendimento,cd_procedimento,ds_procedimento,qt_pago,vl_total_pago";
/** The view has no row id: ordering by every shown field leaves ties only between identical lines, so pages never skip a distinct line. */
export const ORDEM_IMAGEM_CSV = ["nr_guia", "cd_procedimento", "dt_realizado", "cd_prestador", "vl_total_pago", "qt_pago"] as const;
/** The nine imagem.csv fields plus the guide number and the provider city asked for the per-guide view. */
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
export const nomeNormalizadoImagemCsv = (nome: unknown) => String(nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
const codigoPorNome = new Map<string, string>();
for (const [codigo, [, nome]] of Object.entries(PRESTADORES_ARQUIVO_IMAGEM_CSV)) codigoPorNome.set(nomeNormalizadoImagemCsv(nome), codigo);

/** File (legacy) provider code: first by the guide-derived code link, then by the exact normalized name; never by similarity. */
export function codigoArquivoImagemCsv(cdPrestador: number | string | null, nmPrestador: string | null): string | null {
  const chave = vazio(cdPrestador) ? "" : String(cdPrestador).trim();
  if (tem(DE_PARA_PRESTADOR_IMAGEM_CSV, chave)) return DE_PARA_PRESTADOR_IMAGEM_CSV[chave];
  return codigoPorNome.get(nomeNormalizadoImagemCsv(nmPrestador)) ?? null;
}
/** Eletivo/Emergencia/Internacao as in the file, from the attendance type and character of the view. */
export function localImagemCsv(tipo: string | null, carater: string | null): string {
  if (vazio(tipo)) return "Não informado";
  const t = nomeNormalizadoImagemCsv(tipo);
  if (t.includes("INTERNACAO")) return "Internacao";
  if (!t.startsWith("SP/SADT")) return "Não informado";
  return t === "SP/SADT" && String(carater ?? "").trim().toUpperCase() === "U" ? "Emergencia" : "Eletivo";
}
/** Values in COLUNAS_IMAGEM_CSV order; zero and negative amounts are kept as they are in the source. */
export function linhaImagemCsv(r: MovimentoImagemCsv): string[] {
  const comp = vazio(r.dt_competencia) ? "" : String(r.dt_competencia);
  const codigo = codigoArquivoImagemCsv(r.cd_prestador, r.nm_prestador);
  const arquivo = codigo !== null && tem(PRESTADORES_ARQUIVO_IMAGEM_CSV, codigo) ? PRESTADORES_ARQUIVO_IMAGEM_CSV[codigo] : null;
  return [
    /^\d{6}$/.test(comp) ? `${comp.slice(4)}/${comp.slice(0, 4)}` : "Não informado",
    arquivo ? arquivo[0] : "Não informado", codigo ?? "Não informado", arquivo ? arquivo[1] : texto(r.nm_prestador),
    codigo === null ? "Não informado" : cidadePrestadorImagem(codigo),
    localImagemCsv(r.ds_tipo_atendimento, r.tp_carater_atendimento), texto(r.nr_guia), texto(r.cd_procedimento), texto(r.ds_procedimento),
    numero(r.qt_pago, fmtQtd), numero(r.vl_total_pago, fmtValor),
  ];
}
