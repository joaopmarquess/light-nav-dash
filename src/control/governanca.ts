/** Control › Governança — indicadores econômico-financeiros RN 518 (somente o Bensaúde, balancete MV). */
export type SaldoGov = { cd_conta_contabil: number | string; nr_ano: number | string; nr_mes: number | string; vl_saldo_final: number | string | null };
export type Periodo = { id: string; rotulo: string; ano: number; mesInicial: number; mesFinal: number };
export type ValorIndicador = { valor: number | null; numerador: number | null; denominador: number | null };

/** Contas sintéticas usadas (um nível por componente, nunca somando sintética e analítica). */
export const CONTAS_GOV = { ac: 12, pc: 21, pnc: 23, pl: 25, contraprestacoes: 311, eventos: 41, comerciais: 43, administrativas: 46, recFin: 35, despFin: 45, resultado: 69, outrasOp: 44, creditosPlanos: 1231, copartReceber: 1233 } as const;
const RESULTADO = new Set<number>([CONTAS_GOV.contraprestacoes, CONTAS_GOV.eventos, CONTAS_GOV.comerciais, CONTAS_GOV.administrativas, CONTAS_GOV.recFin, CONTAS_GOV.despFin, CONTAS_GOV.resultado, CONTAS_GOV.outrasOp]);

export type Indicador = { sigla: string; nome: string; formula: string; tipo: "pct" | "indice"; calcular?: (v: (c: number) => number | null, p: Periodo) => ValorIndicador; unidade?: string; pendente?: string };
const div = (n: number | null, d: number | null): ValorIndicador => ({ numerador: n, denominador: d, valor: n === null || d === null || d === 0 ? null : n / d });
const soma = (...x: (number | null)[]) => x.some(v => v === null) ? null : (x as number[]).reduce((a, b) => a + b, 0);
const C = CONTAS_GOV;
export const INDICADORES_GOV: Indicador[] = [
  { sigla: "MLL", nome: "Margem de Lucro Líquida", formula: "Resultado (69) ÷ Contraprestações (311)", tipo: "pct", calcular: v => div(v(C.resultado), v(C.contraprestacoes)) },
  { sigla: "ROE", nome: "Retorno sobre o Patrimônio Líquido", formula: "Resultado (69) ÷ PL final (25)", tipo: "pct", calcular: v => div(v(C.resultado), v(C.pl)) },
  { sigla: "DM", nome: "Sinistralidade (Despesas Médicas)", formula: "Eventos indenizáveis (41) ÷ Contraprestações (311)", tipo: "pct", calcular: v => div(v(C.eventos), v(C.contraprestacoes)) },
  { sigla: "DA", nome: "Despesas Administrativas", formula: "Desp. administrativas (46) ÷ Contraprestações (311)", tipo: "pct", calcular: v => div(v(C.administrativas), v(C.contraprestacoes)) },
  { sigla: "DC", nome: "Despesas Comerciais", formula: "Desp. comerciais (43) ÷ Contraprestações (311)", tipo: "pct", calcular: v => div(v(C.comerciais), v(C.contraprestacoes)) },
  { sigla: "IRF", nome: "Índice de Resultado Financeiro", formula: "(Receitas fin. 35 − Despesas fin. 45) ÷ Contraprestações (311)", tipo: "pct", calcular: v => { const n = v(C.recFin) === null || v(C.despFin) === null ? null : v(C.recFin)! - v(C.despFin)!; return div(n, v(C.contraprestacoes)); } },
  { sigla: "LC", nome: "Liquidez Corrente", formula: "Ativo circulante (12) ÷ Passivo circulante (21)", tipo: "indice", calcular: v => div(v(C.ac), v(C.pc)) },
  { sigla: "CT/CP", nome: "Capital de Terceiros sobre Capital Próprio", formula: "(Passivo circ. 21 + não circ. 23) ÷ PL (25)", tipo: "indice", calcular: v => div(soma(v(C.pc), v(C.pnc)), v(C.pl)) },
  { sigla: "DOP", nome: "Despesas Operacionais", formula: "(41 + 43 + 44 + 46) ÷ Contraprestações (311)", tipo: "pct", calcular: v => div(soma(v(C.eventos), v(C.comerciais), v(C.outrasOp), v(C.administrativas)), v(C.contraprestacoes)) },
  { sigla: "PMCR", nome: "Prazo Médio de Contraprestações a Receber", formula: "(Créditos 1231 + Copart. a receber 1233) ÷ Contraprestações (311) × dias do período", tipo: "indice", unidade: " dias", calcular: (v, p) => { const r = div(soma(v(C.creditosPlanos), v(C.copartReceber)), v(C.contraprestacoes)); return { ...r, valor: r.valor === null ? null : r.valor * diasPeriodo(p) }; } },
  { sigla: "PMPE", nome: "Prazo Médio de Pagamento de Eventos", formula: "Aguardando definição da fonte", tipo: "indice", pendente: "Aguardando definição" },
  { sigla: "IVC", nome: "Índice de Variação de Custos", formula: "Aguardando definição da fonte", tipo: "pct", pendente: "Aguardando definição" },
  { sigla: "FIC", nome: "Fator de Insuficiência de Contraprestações", formula: "Metodologia não disponível na base", tipo: "indice", pendente: "Não calculado" },
];

export const diasPeriodo = (p: Periodo) => Math.round((Date.UTC(p.ano, p.mesFinal, 1) - Date.UTC(p.ano, p.mesInicial - 1, 1)) / 86400000);
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
/** Períodos fechados do ano: meses até o corte; trimestres só quando os três meses estão fechados. Último = acumulado no ano. */
export function periodosGov(ano: number, ultimoMesFechado: number, visao: "Mensal" | "Trimestral"): Periodo[] {
  const p: Periodo[] = visao === "Mensal"
    ? Array.from({ length: ultimoMesFechado }, (_, i) => ({ id: `${ano}-${i + 1}`, rotulo: `${MESES[i]}/${String(ano).slice(2)}`, ano, mesInicial: i + 1, mesFinal: i + 1 }))
    : Array.from({ length: Math.floor(ultimoMesFechado / 3) }, (_, i) => ({ id: `${ano}-T${i + 1}`, rotulo: `${i + 1}º tri/${String(ano).slice(2)}`, ano, mesInicial: i * 3 + 1, mesFinal: i * 3 + 3 }));
  if (ultimoMesFechado > 0) p.push({ id: `${ano}-acum`, rotulo: `Acumulado ${MESES[0]}–${MESES[ultimoMesFechado - 1]}`, ano, mesInicial: 1, mesFinal: ultimoMesFechado });
  return p;
}

/** Resultado vem acumulado no ano: valor do período = acumulado no fim − acumulado antes do início. Patrimonial = saldo no fim. */
export function valoresPeriodo(linhas: SaldoGov[], p: Periodo) {
  const saldo = new Map<string, number>();
  for (const r of linhas) if (r.vl_saldo_final !== null && Number.isFinite(Number(r.vl_saldo_final))) saldo.set(`${Number(r.cd_conta_contabil)}|${Number(r.nr_ano)}|${Number(r.nr_mes)}`, Number(r.vl_saldo_final));
  const s = (c: number, m: number) => saldo.get(`${c}|${p.ano}|${m}`) ?? null;
  return (c: number): number | null => {
    const fim = s(c, p.mesFinal);
    if (!RESULTADO.has(c) || p.mesInicial === 1 || fim === null) return fim;
    const antes = s(c, p.mesInicial - 1);
    return antes === null ? null : fim - antes;
  };
}

export function calcularGov(linhas: SaldoGov[], periodos: Periodo[]) {
  return INDICADORES_GOV.map(ind => ({ ind, valores: periodos.map(p => ind.calcular ? ind.calcular(valoresPeriodo(linhas, p), p) : null) }));
}

export const formatarIndicador = (v: number | null | undefined, tipo: Indicador["tipo"], unidade = "") => v === null || v === undefined ? "Não calculado"
  : tipo === "pct" ? `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + unidade;
