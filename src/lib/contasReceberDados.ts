import { hostinger } from "@/lib/hostingerClient";
import { COLUNAS_CR, normalizarLinha, type LinhaCR } from "@/lib/inadimplencia";

/** Fonte única das contas a receber: financeiro_mv_contas_receber (base externa), sempre por faixa de competência (≈27 mil linhas por mês). */
export const TABELA_CR = "financeiro_mv_contas_receber";
const PAGINA = 1000;
const PARALELO = 6;

/** Uma chamada por competência à função financeiro_cr_competencia; sem a função instalada, volta à leitura paginada. */
export async function lerContasReceber(de: string, ate: string): Promise<LinhaCR[]> {
  const meses = competenciasEntre(de, ate);
  const res: Record<string, unknown>[][] = new Array(meses.length);
  try {
    for (let i = 0; i < meses.length; i += PARALELO) {
      await Promise.all(meses.slice(i, i + PARALELO).map(async (m, j) => {
        const { data, error } = await hostinger.rpc("financeiro_cr_competencia", { p_competencia: Number(m) });
        if (error) throw error;
        res[i + j] = (data ?? []) as Record<string, unknown>[];
      }));
    }
    return res.flat().map(normalizarLinha);
  } catch (e) {
    if ((e as { code?: string })?.code !== "PGRST202") throw e;
    return lerPaginado(de, ate);
  }
}

async function lerPaginado(de: string, ate: string): Promise<LinhaCR[]> {
  const { count, error } = await hostinger.from(TABELA_CR).select("cd_itcon_rec", { count: "exact", head: true })
    .gte("dt_competencia", Number(de)).lte("dt_competencia", Number(ate));
  if (error) throw error;
  const n = count ?? 0;
  const inicios = Array.from({ length: Math.ceil(n / PAGINA) }, (_, i) => i * PAGINA);
  const paginas: Record<string, unknown>[][] = new Array(inicios.length);
  for (let i = 0; i < inicios.length; i += PARALELO) {
    await Promise.all(inicios.slice(i, i + PARALELO).map(async (ini, j) => {
      const { data, error: e } = await hostinger.from(TABELA_CR).select(COLUNAS_CR)
        .gte("dt_competencia", Number(de)).lte("dt_competencia", Number(ate))
        .order("cd_itcon_rec").order("dt_recebimento", { nullsFirst: true }).order("vl_recebido").order("cd_con_rec")
        .range(ini, ini + PAGINA - 1);
      if (e) throw e;
      paginas[i + j] = (data ?? []) as unknown as Record<string, unknown>[];
    }));
  }
  return paginas.flat().map(normalizarLinha);
}

/** Competências AAAAMM de `de` a `ate`. */
export function competenciasEntre(de: string, ate: string): string[] {
  const out: string[] = [];
  let a = Number(de.slice(0, 4)), m = Number(de.slice(4, 6));
  while (`${a}${String(m).padStart(2, "0")}` <= ate) { out.push(`${a}${String(m).padStart(2, "0")}`); if (++m > 12) { m = 1; a++; } }
  return out;
}
/** Competência AAAAMM deslocada `n` meses a partir de uma data ISO. */
export function competenciaDe(iso: string, n: number): string {
  const d = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 + n, 1));
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
