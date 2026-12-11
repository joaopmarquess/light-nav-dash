/**
 * Financeiro › Desempenho dos Fundos ANS — leitura do relatório MV
 * "Movimentações de Aplicações" (Santander e XP usam o mesmo layout).
 * Valores sempre em centavos inteiros (nunca ponto flutuante).
 */
export type TipoLanc = "rendimento" | "estorno" | "aplicacao" | "resgate" | "ir" | "outros";

export interface FundoAns { codigo: string; banco: string; descricao: string; fantasia: string }
/** Ordem obrigatória de apresentação. */
export const FUNDOS_ANS: FundoAns[] = [
  { codigo: "7", banco: "Santander", descricao: "ANS Santander", fantasia: "Santander ANS #1" },
  { codigo: "806", banco: "Santander", descricao: "RF Crédito Privado", fantasia: "Santander ANS #2" },
  { codigo: "807", banco: "XP", descricao: "ANS FIRF CP", fantasia: "Banco XP ANS" },
];
export const fantasia = (c: string) => FUNDOS_ANS.find((f) => f.codigo === c)?.fantasia ?? `Aplicação ${c}`;

export interface LinhaPdf { pagina: number; celulas: string[] }
export interface Lancamento {
  aplicacao: string; data: string /* yyyy-mm-dd */; descricao: string; documento: string;
  valor: number /* centavos */; tipo: TipoLanc; conferir: boolean; pagina: number; arquivo: string;
}
export interface SecaoAplicacao {
  codigo: string; nome: string; valorAplicado: number | null; totalMovimentacao: number | null;
  valorPeriodo: number | null; valorAtual: number | null; lancamentos: Lancamento[]; paginaInicial: number;
}
export interface ExtratoLido {
  arquivo: string; banco: string; conta: string; inicio: string | null; fim: string | null; emitidoEm: string | null;
  secoes: SecaoAplicacao[]; avisos: string[];
}

const RE_VALOR = /^-?\d{1,3}(\.\d{3})*,\d{2}$/;
const RE_DATA = /^(\d{2})\/(\d{2})\/(\d{4})$/;
/** "1.234.567,89" → 123456789 centavos, sem float. */
export function centavos(s: string): number {
  const t = s.trim(); if (!RE_VALOR.test(t)) throw new Error(`Valor inválido: ${s}`);
  const neg = t.startsWith("-"); const [i, d] = t.replace("-", "").replace(/\./g, "").split(",");
  const n = Number(i) * 100 + Number(d); return neg ? -n : n;
}
const iso = (d: string) => { const m = RE_DATA.exec(d.trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };

export function classificar(descricao: string, valor: number): { tipo: TipoLanc; conferir: boolean } {
  const d = descricao.toUpperCase();
  if (d.includes("ESTORNO")) return { tipo: "estorno", conferir: false };
  if (d.includes("RENDIMENTO")) return { tipo: "rendimento", conferir: !d.includes("ANS") };
  if (/\bIR\b/.test(d) || d.includes("IMPOSTO")) return { tipo: "ir", conferir: false };
  if (d.includes("RESGATE")) return { tipo: "resgate", conferir: valor > 0 };
  if (d.includes("APLICA")) return { tipo: "aplicacao", conferir: valor < 0 };
  return { tipo: "outros", conferir: true };
}

const banco = (conta: string) => (/XP/i.test(conta) ? "XP" : /SANTANDER/i.test(conta) ? "Santander" : conta);

/** Lê as linhas (células em ordem horizontal) de um PDF do relatório MV. */
export function lerExtrato(arquivo: string, linhas: LinhaPdf[]): ExtratoLido {
  const r: ExtratoLido = { arquivo, banco: "", conta: "", inicio: null, fim: null, emitidoEm: null, secoes: [], avisos: [] };
  let atual: SecaoAplicacao | null = null;
  let pendente: number | null = null; // valor que antecede o rótulo "Valor do Período:"/"Valor Atual"
  for (const { pagina, celulas } of linhas) {
    const c = celulas.map((x) => x.trim()).filter(Boolean); if (!c.length) continue;
    const j = c.join(" ");
    const per = /Conta:\s*(.+?)\s*$/.exec(c[0]);
    if (per && j.includes("Período de:")) {
      r.conta = per[1]; r.banco = banco(per[1]);
      const m = /Período de:\s*(\d{2}\/\d{2}\/\d{4})\s*a\s*(\d{2}\/\d{2}\/\d{4})/.exec(j);
      if (m) { r.inicio = iso(m[1]); r.fim = iso(m[2]); }
      continue;
    }
    if (!r.emitidoEm && c[0] === "Relatório de Movimentações de Aplicações em ordem de Data de Movimentação") { r.emitidoEm = c[c.length - 1]; continue; }
    const iAp = c.indexOf("Vl. Aplicado :");
    if (iAp >= 0) {
      const cod = c.find((x) => /^\d+\s+\S/.test(x)) ?? c[0];
      const m = /^(\d+)\s+(.+)$/.exec(cod);
      atual = { codigo: m ? m[1] : c[0], nome: m ? m[2] : c[0], valorAplicado: c[iAp + 1] && RE_VALOR.test(c[iAp + 1]) ? centavos(c[iAp + 1]) : null, totalMovimentacao: null, valorPeriodo: null, valorAtual: null, lancamentos: [], paginaInicial: pagina };
      r.secoes.push(atual); pendente = null; continue;
    }
    if (!atual) continue;
    const v = c.find((x) => RE_VALOR.test(x)); const val = v ? centavos(v) : null;
    if (c.length === 1 && val !== null) { pendente = val; continue; }
    if (c.includes("Total da Movimentação:")) { atual.totalMovimentacao = val; continue; }
    if (c.includes("Valor do Período:")) { atual.valorPeriodo = val ?? pendente; pendente = null; continue; }
    if (c.includes("Valor Atual da Aplicação:")) { atual.valorAtual = val ?? pendente; pendente = null; continue; }
    if (c[0].startsWith("Total de Vl.") || c[0].startsWith("Total Geral")) { atual = null; continue; }
    const data = iso(c[0]);
    if (data && c.length >= 3 && RE_VALOR.test(c[c.length - 1])) {
      const valor = centavos(c[c.length - 1]);
      const documento = c.length >= 4 ? c[c.length - 2] : "";
      const descricao = c.slice(1, c.length >= 4 ? -2 : -1).join(" ");
      atual.lancamentos.push({ aplicacao: atual.codigo, data, descricao, documento, valor, ...classificar(descricao, valor), pagina, arquivo });
    }
  }
  for (const s of r.secoes) {
    const soma = s.lancamentos.reduce((a, l) => a + l.valor, 0);
    if (s.totalMovimentacao !== null && soma !== s.totalMovimentacao) r.avisos.push(`${fantasia(s.codigo)}: soma dos lançamentos difere do total do extrato.`);
    if (s.valorAplicado !== null && s.totalMovimentacao !== null && s.valorPeriodo !== null && s.valorAplicado + s.totalMovimentacao !== s.valorPeriodo) r.avisos.push(`${fantasia(s.codigo)}: valor inicial + movimentação difere do valor do período.`);
  }
  if (!r.secoes.length) r.avisos.push("Nenhuma aplicação identificada: o arquivo não parece ser o relatório MV de Movimentações de Aplicações.");
  return r;
}
