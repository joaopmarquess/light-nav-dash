// Carteira › Entradas › IA: a consulta pedida pela IA roda aqui, no navegador, sobre as linhas já carregadas
// na tela (mesma chave Venda/Outros e mesmo filtro), contando matrículas distintas como o grid.
import { chaveEntrada, codigoPlano, type NivelEntradas } from "./carteiraES";

type Row = Record<string, unknown>;
export const DIMENSOES_ENTRADAS_IA = ["vendedor", "grupo", "planoCodigo", "produto", "empresa", "cidade", "uf", "mes"] as const;
export type DimensaoEntradasIa = (typeof DIMENSOES_ENTRADAS_IA)[number];

export type ConsultaEntradasIa = {
  filtros: {
    dataDe: string | null; dataAte: string | null; vendedor: string | null; grupo: string | null; planoCodigo: string | null;
    produto: string | null; empresa: string | null; cidade: string | null; uf: string | null; nome: string | null;
  } | null;
  agruparPor: DimensaoEntradasIa[] | null;
  limiteGrupos: number | null;
  listarEntradas: number | null;
};
export type CtxEntradasIa = { grupos: Record<string, string | undefined>; descricoes: Map<string, string>; campoData: string };

const sem = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
const contem = (v: unknown, f: string | null) => !f || sem(v).includes(sem(f));

function chave(r: Row, d: DimensaoEntradasIa, ctx: CtxEntradasIa): string {
  if (d === "mes") { const s = String(r[ctx.campoData] ?? "").slice(0, 7); return s.length === 7 ? `${s.slice(5)}/${s.slice(0, 4)}` : "SEM DATA"; }
  if (d === "uf") return String(r.cd_uf_plano ?? "").trim() || "SEM UF";
  return chaveEntrada(r, d as NivelEntradas, ctx);
}
const qtd = (rs: Row[]) => new Set(rs.map((r) => String(r.cd_mat_alternativa))).size;

function agrupar(rs: Row[], dims: DimensaoEntradasIa[], ctx: CtxEntradasIa, limite: number): unknown[] {
  const [d, ...resto] = dims;
  const m = new Map<string, Row[]>();
  for (const r of rs) { const k = chave(r, d, ctx); if (!m.has(k)) m.set(k, []); m.get(k)!.push(r); }
  const lista = [...m.entries()].map(([k, its]) => ({ k, its, q: qtd(its) }));
  lista.sort(d === "mes" ? (a, b) => a.k.slice(3).localeCompare(b.k.slice(3)) || a.k.localeCompare(b.k) : (a, b) => b.q - a.q || a.k.localeCompare(b.k));
  return lista.slice(0, limite).map((g) => ({ [d]: g.k, matriculas: g.q, ...(resto.length ? { subgrupos: agrupar(g.its, resto, ctx, limite) } : {}) }));
}

export function executarConsultaEntradas(rows: Row[], c: ConsultaEntradasIa, ctx: CtxEntradasIa) {
  const f = c.filtros;
  const de = f?.dataDe?.slice(0, 10), ate = f?.dataAte?.slice(0, 10);
  const sel = rows.filter((r) => {
    const dt = String(r[ctx.campoData] ?? "").slice(0, 10);
    if (de && dt < de) return false;
    if (ate && dt > ate) return false;
    if (!f) return true;
    if (f.planoCodigo && codigoPlano(r.cd_mat_alternativa) !== f.planoCodigo.replace(/\D/g, "").padStart(4, "0")) return false;
    if (f.uf && sem(r.cd_uf_plano) !== sem(f.uf)) return false;
    return contem(r.nm_vendedor, f.vendedor) && contem(ctx.grupos[String(r.cd_vendedor)], f.grupo) && contem(r.ds_plano, f.produto)
      && contem(r.nm_empresa_estipulante, f.empresa) && contem(r.nm_cidade_plano, f.cidade) && contem(r.nm_beneficiario, f.nome);
  });
  const dims = (c.agruparPor ?? []).filter((d) => (DIMENSOES_ENTRADAS_IA as readonly string[]).includes(d)).slice(0, 2);
  const limite = Math.min(Math.max(c.limiteGrupos ?? 30, 1), 100);
  const n = Math.min(Math.max(c.listarEntradas ?? 0, 0), 50);
  return {
    matriculas: qtd(sel), linhas: sel.length,
    grupos: dims.length ? agrupar(sel, dims, ctx, limite) : undefined,
    entradas: n ? sel.slice(0, n).map((r) => ({
      matricula: r.cd_mat_alternativa, beneficiario: r.nm_beneficiario, plano: r.ds_plano, vendedor: r.nm_vendedor,
      empresa: r.nm_empresa_estipulante, cidade: r.nm_cidade_plano, uf: r.cd_uf_plano, data: String(r[ctx.campoData] ?? "").slice(0, 10),
    })) : undefined,
  };
}
