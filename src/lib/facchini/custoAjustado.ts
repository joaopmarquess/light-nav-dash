import { consolidarCarteiraEstudoApb, ativoEstudoApbEm, type CarteiraEstudoApb } from "../estudoApb";
import { ehTitular } from "./despesasBeneficiarios";

export type VinculoCusto = "todos" | "titular" | "dependente";
export type ExposicaoPeriodo = { vidasMes: number; expostos: string[] };
export const TETOS_CUSTO_FACCHINI = [
  { nome: "teto P95", percentil: 95 },
  { nome: "teto P99", percentil: 99 },
  { nome: "teto R$ 30 mil", valor: 30000 },
] as const;

const fimMes = (aaaamm: number) => new Date(Date.UTC(Math.floor(aaaamm / 100), aaaamm % 100, 0)).toISOString().slice(0, 10);
export function mesesPeriodo(de: number, ate: number) {
  const out: number[] = [];
  for (let c = de; c <= ate; c = c % 100 === 12 ? c + 89 : c + 1) out.push(c);
  return out;
}

/** Vidas-mês = soma das vidas ativas no último dia de cada mês; expostos = matrículas ativas em algum fechamento. */
export function exposicaoPeriodo(rows: CarteiraEstudoApb[], plano: string, de: number, ate: number, visao: VinculoCusto = "todos"): ExposicaoPeriodo {
  const expostos = new Set<string>();
  let vidasMes = 0;
  for (const c of mesesPeriodo(de, ate)) {
    const ref = fimMes(c);
    for (const r of consolidarCarteiraEstudoApb(rows, ref)) {
      const alt = String(r.cd_mat_alternativa);
      if (!alt.startsWith(plano) || !ativoEstudoApbEm(r, ref)) continue;
      if (visao !== "todos" && ehTitular(r.tp_relacionamento) !== (visao === "titular")) continue;
      vidasMes++; expostos.add(alt);
    }
  }
  return { vidasMes, expostos: [...expostos] };
}

/** Percentil com interpolação linear (mesmo método padrão do numpy). */
export function percentil(valores: number[], p: number) {
  if (!valores.length) return 0;
  const v = [...valores].sort((a, b) => a - b), pos = (v.length - 1) * p / 100, i = Math.floor(pos);
  return i + 1 < v.length ? v[i] + (v[i + 1] - v[i]) * (pos - i) : v[i];
}

/** Despesa por vida no período (zeros para expostos sem uso) e custo/vida/mês bruto e com teto por beneficiário. */
export function custosPerCapita(despesas: { matricula: string; total: number }[], exp: ExposicaoPeriodo) {
  const porVida = new Map(exp.expostos.map(m => [m, 0]));
  for (const d of despesas) porVida.set(d.matricula, (porVida.get(d.matricula) ?? 0) + d.total);
  const valores = [...porVida.values()], total = valores.reduce((a, b) => a + b, 0);
  const pc = (v: number) => exp.vidasMes ? v / exp.vidasMes : null;
  return {
    bruto: pc(total),
    tetos: TETOS_CUSTO_FACCHINI.map(t => {
      const teto = "valor" in t ? t.valor : percentil(valores, t.percentil);
      const ajustado = valores.reduce((a, v) => a + Math.min(v, teto), 0);
      return { nome: t.nome, teto, perCapita: pc(ajustado), excedente: pc(total - ajustado) };
    }),
  };
}
