import type { Titulo } from "@/lib/inadimplencia";
import { SITUACOES_FORA } from "@/lib/inadimplencia";

/**
 * Financeiro › Inadimplência Compara: reproduz o "Cálculo da Inadimplência" do sistema de origem.
 * Mês do parâmetro = mês da data informada. 1) emitidos = títulos da competência do mês;
 * 2) atrasados = títulos emitidos em competências anteriores e não pagos até o último dia do mês anterior
 *    (saldo nessa data), qualquer que seja a quitação atual, pois BAIXADO hoje pode ter estado em aberto;
 * 4) recebido no mês (do dia 1 até a data) sobre os títulos de 1 e 2; 5) = 3 − 4; 6) = 5 ÷ 3 × 100.
 */
export type CalculoCompara = { emitidos: number; anteriores: number; total: number; recebido: number; saldo: number; indice: number | null };

/** Valores da tela do sistema de origem (imagem enviada pelo usuário), posição 30/04/2026, data de Crédito. */
export const REFERENCIA_SISTEMA = { data: "2026-04-30", emitidos: 34211306.35, anteriores: 3596697.61, total: 37808003.96, recebido: 33588926.31, saldo: 4219077.65, indice: 11.16 };

const r2 = (n: number) => Math.round(n * 100) / 100;

/** O mês selecionado sempre inclui seu último dia, sem depender do fuso local. */
export function dataFinalMesCompara(mes: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error("Selecione um mês válido.");
  const [ano, numeroMes] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, numeroMes, 0)).toISOString().slice(0, 10);
}

/**
 * Regras do usuário para o Compara: quando um contrato interno tem mais de um título na mesma competência,
 * vale só o de maior número (cd_itcon_rec), o reemitido; contrato vazio/"0" não se agrupa.
 */
export function maiorTituloPorCompetencia(titulos: Titulo[]): Titulo[] {
  const m = new Map<string, Titulo>(); const soltos: Titulo[] = [];
  for (const t of titulos) {
    const ci = (t.cd_contrato_interno ?? "").replace(/^0+/, "");
    if (!ci) { soltos.push(t); continue; }
    const k = `${ci}|${t.dt_competencia}`; const a = m.get(k);
    if (!a || Number(t.cd_itcon_rec) > Number(a.cd_itcon_rec)) m.set(k, t);
  }
  return [...soltos, ...m.values()];
}

/** Pagos: só recebimentos de títulos com tp_quitacao QUITADO na tabela. */
const recebimentosPagos = (t: Titulo) => ((t.tp_quitacao_original ?? "").toUpperCase() === "QUITADO" ? t.recebimentos : []);

export function calcularCompara(todos: Titulo[], data: string): CalculoCompara {
  const titulos = maiorTituloPorCompetencia(todos);
  const comp = data.slice(0, 4) + data.slice(5, 7);
  const inicio = `${data.slice(0, 7)}-01`;
  let emitidos = 0, anteriores = 0, recebido = 0;
  for (const t of titulos) {
    const fora = !!t.tp_quitacao && SITUACOES_FORA.has(t.tp_quitacao);
    if (fora && t.dt_competencia === comp) continue;
    const recMes = recebimentosPagos(t).filter((r) => r.data >= inicio && r.data <= data).reduce((s, r) => s + r.valor, 0);
    if (t.dt_competencia === comp) { emitidos += t.valor; recebido += recMes; }
    else if (t.dt_competencia < comp) {
      const antes = t.recebimentos.filter((r) => r.data < inicio).reduce((s, r) => s + r.valor, 0);
      const saldo = t.valor - antes;
      if (saldo > 0.005) { anteriores += saldo; recebido += Math.min(recMes, saldo); }
    }
  }
  const total = emitidos + anteriores; const saldo = total - recebido;
  return { emitidos: r2(emitidos), anteriores: r2(anteriores), total: r2(total), recebido: r2(recebido), saldo: r2(saldo), indice: total > 0 ? r2((saldo / total) * 100) : null };
}

export type LinhaAbertura = { rotulo: string; titulos: number; valor: number };

/**
 * Abre 4) e 5) pela mesma separação dos itens 1 e 2: do mês do parâmetro (competência do mês)
 * × de meses anteriores (saldo em aberto no fim do mês anterior). Cada aberto soma o seu item.
 */
export function aberturaCompara(todos: Titulo[], data: string): { recebido: LinhaAbertura[]; saldo: LinhaAbertura[]; competencias: { competencia: string; titulos: number; pagos: number; naoPagos: number }[] } {
  const titulos = maiorTituloPorCompetencia(todos);
  const comp = data.slice(0, 4) + data.slice(5, 7);
  const inicio = `${data.slice(0, 7)}-01`;
  const z = () => ({ titulos: 0, valor: 0 });
  const rm = z(), ra = z(), sm = z(), sa = z();
  const pc = new Map<string, { titulos: number; pagos: number; naoPagos: number }>();
  const add = (g: { titulos: number; valor: number }, v: number) => { if (v > 0.005) { g.titulos++; g.valor += v; } };
  for (const t of titulos) {
    const fora = !!t.tp_quitacao && SITUACOES_FORA.has(t.tp_quitacao);
    const recMes = recebimentosPagos(t).filter((r) => r.data >= inicio && r.data <= data).reduce((s, r) => s + r.valor, 0);
    if (t.dt_competencia === comp) {
      if (fora) continue;
      add(rm, recMes); add(sm, t.valor - recMes);
    } else if (t.dt_competencia < comp) {
      const saldo = t.valor - t.recebimentos.filter((r) => r.data < inicio).reduce((s, r) => s + r.valor, 0);
      if (saldo <= 0.005) continue;
      const rec = Math.min(recMes, saldo);
      add(ra, rec); add(sa, saldo - rec);
      const c = pc.get(t.dt_competencia) ?? { titulos: 0, pagos: 0, naoPagos: 0 };
      c.titulos++; c.pagos += rec; c.naoPagos += saldo - rec; pc.set(t.dt_competencia, c);
    }
  }
  const l = (rotulo: string, g: { titulos: number; valor: number }) => ({ rotulo, titulos: g.titulos, valor: r2(g.valor) });
  return {
    recebido: [l("Vencidos no mês do parâmetro e pagos no mês", rm), l("Vencidos em meses anteriores e pagos no mês do parâmetro", ra)],
    saldo: [l("Vencidos no mês do parâmetro e não pagos", sm), l("Vencidos em meses anteriores e não pagos no mês do parâmetro", sa)],
    competencias: [...pc].sort((a, b) => b[0].localeCompare(a[0])).map(([competencia, c]) => ({ competencia, titulos: c.titulos, pagos: r2(c.pagos), naoPagos: r2(c.naoPagos) })),
  };
}
