import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import cidadesPrestadores from "@/data/prestadoresImagemCidades.json";

const cidadesPorCodigo: Readonly<Record<string, string>> = cidadesPrestadores;
export function cidadePrestadorImagem(codigo: number | string | null): string {
  const chave = codigo === null ? "" : String(codigo).trim();
  return Object.prototype.hasOwnProperty.call(cidadesPorCodigo, chave) ? cidadesPorCodigo[chave] : "Não informado";
}

export const BASE_IMAGEM_INICIAL = { de: "2025-10", ate: "2026-09" };
export const TAMANHO_PAGINA_IMAGEM = 100;
const permitidos = new Set<number>(PROCEDIMENTOS_IMAGEM);
export function baseImagem(valor: string): number {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) throw new Error("Informe uma base válida em mês e ano.");
  return Number(valor.replace("-", ""));
}
export function periodoImagem(de: string, ate: string) {
  const inicio = baseImagem(de), fim = baseImagem(ate);
  if (inicio > fim) throw new Error("A base De deve ser anterior ou igual à base Até.");
  return { inicio, fim };
}
export type MovimentoImagem = {
  ideAssist: number; bscmp: number | null; cdregusr: number | string | null;
  nmcli: string | null; dsmunben: string | null;
  cdcrdexe: number | string | null; dscrdexe: string | null;
  cdcrdsol: number | string | null; dscrdsol: string | null;
  nrgui: number | string | null; dtexe: string | null;
  cdamb: number | null; dsamb: string | null;
  vrevt: number | string | null;
};
export type CadastroImagem = {
  CDREGUSR: number | string; NOME_BENEFICIARIO: string | null;
  NASCIMENTO: string | null; CIDADE_OFICIAL: string | null;
};
export const COLUNAS_IMAGEM = ["Base", "Código (alternativo)", "Nome do beneficiário", "Data nascimento", "Cidade do beneficiário", "Código do executor", "Nome do executor", "Cidade do executor", "Código do solicitante", "Nome do solicitante", "Cidade do solicitante", "Número da guia", "Data da guia executada", "Código procedimento", "Descrição procedimento", "Valor do evento"] as const;
const moedaImagem = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function valorEventoImagem(valor: number | string | null): string {
  if (valor === null || valor === undefined || String(valor).trim() === "") return "Não informado";
  const numero = Number(valor);
  return Number.isFinite(numero) ? moedaImagem.format(numero) : "Não informado";
}
export function numeroEventoImagem(valor: number | string | null): number | null {
  if (valor === null || valor === undefined || String(valor).trim() === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}
export function dataImagem(data: string | null): string {
  const m = data?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "Não informado";
}
export function linhasImagem(movimentos: MovimentoImagem[], cadastros: CadastroImagem[], de: string, ate: string) {
  const { inicio, fim } = periodoImagem(de, ate);
  const cad = new Map<string, CadastroImagem>();
  // Repeated identical records must never multiply expense movements. Conflicting
  // birth dates remain missing rather than choosing an arbitrary person's date.
  const ambiguos = new Set<string>();
  for (const c of cadastros) {
    const id = String(c.CDREGUSR), anterior = cad.get(id);
    if (anterior && (anterior.NASCIMENTO !== c.NASCIMENTO || anterior.NOME_BENEFICIARIO !== c.NOME_BENEFICIARIO || anterior.CIDADE_OFICIAL !== c.CIDADE_OFICIAL)) ambiguos.add(id);
    else cad.set(id, c);
  }
  const texto = (v: unknown) => v === null || v === undefined || /^(?:\s*|none|null|nan)$/i.test(String(v)) ? "Não informado" : String(v);
  return movimentos.filter(r => r.bscmp !== null && r.bscmp >= inicio && r.bscmp <= fim && permitidos.has(Number(r.cdamb))).map(r => {
    const c = ambiguos.has(String(r.cdregusr)) ? undefined : cad.get(String(r.cdregusr));
    const base = String(r.bscmp);
    return { id: r.ideAssist, semCadastro: !c, valorEvento: numeroEventoImagem(r.vrevt), valores: [
      `${base.slice(4)}/${base.slice(0, 4)}`, texto(r.cdregusr), texto(c?.NOME_BENEFICIARIO || r.nmcli),
      dataImagem(c?.NASCIMENTO ?? null), texto(c?.CIDADE_OFICIAL || r.dsmunben),
      texto(r.cdcrdexe), texto(r.dscrdexe), cidadePrestadorImagem(r.cdcrdexe),
      texto(r.cdcrdsol), texto(r.dscrdsol), cidadePrestadorImagem(r.cdcrdsol),
      texto(r.nrgui), dataImagem(r.dtexe), texto(r.cdamb), texto(r.dsamb), valorEventoImagem(r.vrevt),
    ] };
  });
}