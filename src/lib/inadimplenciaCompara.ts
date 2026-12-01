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

export function calcularCompara(titulos: Titulo[], data: string): CalculoCompara {
  const comp = data.slice(0, 4) + data.slice(5, 7);
  const inicio = `${data.slice(0, 7)}-01`;
  let emitidos = 0, anteriores = 0, recebido = 0;
  for (const t of titulos) {
    const fora = !!t.tp_quitacao && SITUACOES_FORA.has(t.tp_quitacao);
    if (fora && t.dt_competencia === comp) continue;
    const recMes = t.recebimentos.filter((r) => r.data >= inicio && r.data <= data).reduce((s, r) => s + r.valor, 0);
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

const brDia = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** Condição do título do item 2 no último dia do mês anterior (véspera de `inicio`). */
export function condicaoAnterior(t: Titulo, inicio: string): string {
  const fim = new Date(Date.UTC(+inicio.slice(0, 4), +inicio.slice(5, 7) - 1, 0)).toISOString().slice(0, 10);
  const pagoAntes = t.recebimentos.some((r) => r.data < inicio && r.valor > 0);
  if (pagoAntes) return `Pago em parte até ${brDia(fim)}`;
  if (t.recebimentos.some((r) => r.valor > 0)) return `Emitido até ${brDia(fim)} e pago depois`;
  return `Emitido até ${brDia(fim)} e sem data de pagamento`;
}

/** Abre o item 2 pela condição de pagamento (não pelo tp_quitacao) da tabela, com a mesma regra: não pago até o último dia do mês anterior. */
export function anterioresPorQuitacao(titulos: Titulo[], data: string): { quitacao: string; titulos: number; valor: number }[] {
  const comp = data.slice(0, 4) + data.slice(5, 7);
  const inicio = `${data.slice(0, 7)}-01`;
  const m = new Map<string, { titulos: number; valor: number }>();
  for (const t of titulos) {
    if (t.dt_competencia >= comp) continue;
    const saldo = t.valor - t.recebimentos.filter((r) => r.data < inicio).reduce((s, r) => s + r.valor, 0);
    if (saldo <= 0.005) continue;
    const k = condicaoAnterior(t, inicio);
    const g = m.get(k) ?? { titulos: 0, valor: 0 };
    g.titulos++; g.valor += saldo; m.set(k, g);
  }
  return [...m].map(([quitacao, g]) => ({ quitacao, titulos: g.titulos, valor: r2(g.valor) })).sort((a, b) => b.valor - a.valor);
}
