import { hostinger } from "@/lib/hostingerClient";
import { sinistralidadeContabilAns, type CFile } from "@/control/benchC";

/** Movimentos do balancete MV (crédito − débito) no formato das contas ANS: [conta, mês, valor]. */
export function arquivoContasMv(movs: { nr_mes: number | string; cd_conta_contabil: number | string; vl_debito: number | string | null; vl_credito: number | string | null }[]): CFile {
  return { n: {}, r: movs.map((m) => [Number(m.cd_conta_contabil), Number(m.nr_mes), (Number(m.vl_credito) || 0) - (Number(m.vl_debito) || 0)]) };
}

async function contasMes(ano: number, mes: number | null, de: number, ate: number) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    let q = hostinger.from("demonstracoes_contabeis_oracle_mv")
      .select("nr_mes,cd_conta_contabil,vl_debito,vl_credito").eq("nr_ano", ano)
      .gte("cd_conta_contabil", de).lte("cd_conta_contabil", ate);
    if (mes !== null) q = q.eq("nr_mes", mes);
    const { data, error } = await q.order("nr_mes").order("cd_conta_contabil").order("vl_debito").order("vl_credito").range(from, from + 999);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const cache = new Map<string, Promise<number | null>>();
const lembrar = (k: string, f: () => Promise<number | null>) => {
  if (!cache.has(k)) cache.set(k, f().catch((e) => { cache.delete(k); throw e; }));
  return cache.get(k) as Promise<number | null>;
};

/** Demonstrações: contas 411 ÷ contas 311 do balancete MV nos meses do período. */
export const sinistralidadeContabilMv = (ano: number, meses: number[]) => lembrar(`mv:${ano}:${meses.join(",")}`, async () => {
  if (!meses.length) return null;
  const movs = (await Promise.all(meses.flatMap((m) => [contasMes(ano, m, 311000000, 311999999), contasMes(ano, m, 411000000, 411999999)]))).flat();
  return sinistralidadeContabilAns(arquivoContasMv(movs), [meses])[0];
});

/** Faixas das contas 311 e 411 no balancete: 9 dígitos (plano atual) e 13 dígitos (plano dos anos anteriores). */
export const faixasSinistralidade = (digitos: 9 | 13): [number, number][] => {
  const f = 10 ** (digitos - 3);
  return [[311 * f, 312 * f - 1], [411 * f, 412 * f - 1]];
};

/** Histórico: contas 411 ÷ contas 311 do balancete MV (public) no ano todo; usa o plano de 13 dígitos quando o ano não tem o de 9. */
export const sinistralidadeContabilMvAno = (ano: number) => lembrar(`mvano:${ano}`, async () => {
  for (const digitos of [9, 13] as const) {
    const movs = (await Promise.all(faixasSinistralidade(digitos).map(([de, ate]) => contasMes(ano, null, de, ate)))).flat();
    if (movs.length) return sinistralidadeContabilAns(arquivoContasMv(movs), [Array.from({ length: 12 }, (_, i) => i + 1)])[0];
  }
  return null;
});
