/**
 * Financeiro › Desempenho dos Fundos ANS — consolidação e indicadores.
 * Todos os valores em centavos inteiros; taxas em décimos de milésimo de ponto percentual
 * (1 = 0,0001 %), calculadas com BigInt para não usar ponto flutuante.
 */
import { FUNDOS_ANS, fantasia, type ExtratoLido, type Lancamento } from "./extrato";

export const CODIGOS = FUNDOS_ANS.map((f) => f.codigo);
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const nomeMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(0, 4)}`;

/** Divisão inteira com arredondamento meio-para-cima (sinal preservado). */
export function divArred(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new Error("divisão por zero");
  const neg = (n < 0n) !== (d < 0n); const a = n < 0n ? -n : n; const b = d < 0n ? -d : d;
  const q = (a * 2n + b) / (2n * b); return neg ? -q : q;
}
/** Taxa simples em 1/10.000 de ponto percentual: valor/base × 100. */
export const taxa = (valor: number, base: number | null): number | null =>
  base === null || base === 0 ? null : Number(divArred(BigInt(valor) * 1000000n, BigInt(base)));

const diaSeguinte = (d: string) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
const diaAnterior = (d: string) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const fimMes = (m: string) => { const x = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)); return x.toISOString().slice(0, 10); };
export function diasCorridos(a: string, b: string) { return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1; }
/** Dias úteis do calendário: segunda a sexta, sem feriados (não há calendário de feriados nos extratos). */
export function diasUteis(a: string, b: string) { let n = 0; for (let d = a; d <= b; d = diaSeguinte(d)) { const w = new Date(`${d}T00:00:00Z`).getUTCDay(); if (w && w < 6) n++; } return n; }

const efetivo = (l: Lancamento) => l.tipo === "rendimento" || l.tipo === "estorno";

export interface Fundo {
  codigo: string; fantasia: string; abertura: number; aberturaData: string; aberturaArquivo: string;
  cobertura: [string, string]; primeiraData: string | null; lancamentos: Lancamento[];
}
export interface Duplicidade { aplicacao: string; data: string; descricao: string; valor: number; arquivos: string[] }
export interface Alerta { tipo: "divergencia" | "sobreposicao" | "duplicidade" | "classificacao" | "dados" | "ignorado"; texto: string }

/** Une os extratos: sobreposições contam cada lançamento uma vez (maior nº de ocorrências num mesmo arquivo). */
export function consolidar(extratos: ExtratoLido[]) {
  const alertas: Alerta[] = []; const duplicidades: Duplicidade[] = []; const fundos: Fundo[] = [];
  for (const e of extratos) for (const s of e.secoes) if (!CODIGOS.includes(s.codigo)) alertas.push({ tipo: "ignorado", texto: `${e.arquivo}: aplicação ${s.codigo} (${s.nome}) não é Fundo ANS e foi desconsiderada.` });
  for (const codigo of CODIGOS) {
    const secoes = extratos.flatMap((e) => e.secoes.filter((s) => s.codigo === codigo).map((s) => ({ e, s })))
      .sort((a, b) => (a.e.inicio ?? "").localeCompare(b.e.inicio ?? ""));
    if (!secoes.length) continue;
    const base = secoes[0];
    const mapa = new Map<string, { l: Lancamento; n: number; arquivos: Set<string> }>();
    for (const { e, s } of secoes) {
      const cont = new Map<string, number>();
      for (const l of s.lancamentos) {
        const k0 = `${l.data}|${l.documento}|${l.descricao}|${l.valor}`; const i = (cont.get(k0) ?? 0) + 1; cont.set(k0, i);
        const k = `${k0}|${i}`; const ex = mapa.get(k);
        if (ex) { ex.arquivos.add(e.arquivo); } else mapa.set(k, { l, n: i, arquivos: new Set([e.arquivo]) });
      }
    }
    for (const { l, arquivos } of mapa.values()) if (arquivos.size > 1) duplicidades.push({ aplicacao: codigo, data: l.data, descricao: l.descricao, valor: l.valor, arquivos: [...arquivos] });
    for (let i = 1; i < secoes.length; i++) {
      const a = secoes[i - 1].e, b = secoes[i].e;
      if (a.fim && b.inicio && b.inicio <= a.fim) alertas.push({ tipo: "sobreposicao", texto: `${fantasia(codigo)}: ${a.arquivo} e ${b.arquivo} se sobrepõem de ${br(b.inicio)} a ${br(a.fim < (b.fim ?? a.fim) ? a.fim : b.fim!)}; lançamentos repetidos contados uma vez.` });
    }
    const lancamentos = [...mapa.values()].map((x) => x.l).sort((a, b) => a.data.localeCompare(b.data));
    const pend = new Map<string, Lancamento[]>();
    for (const l of lancamentos) if (l.conferir) pend.set(l.descricao, [...(pend.get(l.descricao) ?? []), l]);
    for (const [d, ls] of pend) alertas.push({ tipo: "classificacao", texto: `${fantasia(codigo)}: ${ls.length} lançamentos "${d}" (${br(ls[0].data)} a ${br(ls.at(-1)!.data)}) classificados como ${ls[0].tipo}; conferir a descrição.` });
    const ini = secoes.map((x) => x.e.inicio!).filter(Boolean).sort()[0]; const fim = secoes.map((x) => x.e.fim!).filter(Boolean).sort().at(-1)!;
    fundos.push({ codigo, fantasia: fantasia(codigo), abertura: base.s.valorAplicado ?? 0, aberturaData: base.e.inicio!, aberturaArquivo: base.e.arquivo, cobertura: [ini, fim], primeiraData: lancamentos[0]?.data ?? null, lancamentos });
    if (base.s.valorAplicado === null) alertas.push({ tipo: "dados", texto: `${fantasia(codigo)}: extrato inicial sem Vl. Aplicado; saldos não podem ser reconstruídos.` });
  }
  if (duplicidades.length) alertas.push({ tipo: "duplicidade", texto: `${duplicidades.length} lançamentos aparecem em mais de um arquivo e foram contados uma vez.` });
  return { fundos, alertas, duplicidades };
}
export const br = (d: string) => d.split("-").reverse().join("/");

/** Saldo antes das movimentações do dia `d` (abertura + lançamentos anteriores). */
export const saldoAntes = (f: Fundo, d: string) => f.abertura + f.lancamentos.filter((l) => l.data < d).reduce((a, l) => a + l.valor, 0);
export const saldoFimDia = (f: Fundo, d: string) => f.abertura + f.lancamentos.filter((l) => l.data <= d).reduce((a, l) => a + l.valor, 0);
/** Um fundo entra na posição consolidada a partir da primeira movimentação documentada. */
const ativo = (f: Fundo, d: string) => !!f.primeiraData && f.primeiraData <= d && d <= f.cobertura[1];

export interface Indicador {
  rotulo: string; dias: number; diasCorridos: number; diasUteis: number; saldoInicial: number | null; saldoFinal: number | null;
  rendimento: number; ir: number; resgates: number; aplicacoes: number; outros: number; rentabilidade: number | null;
  medioDiario: number | null; parcial: boolean; inicio: string; fim: string; lancamentos: Lancamento[]; nota?: string;
}
function indicador(rotulo: string, ls: Lancamento[], saldoInicial: number | null, saldoFinal: number | null, inicio: string, fim: string, parcial: boolean, nota?: string): Indicador {
  const soma = (t: string) => ls.filter((l) => l.tipo === t).reduce((a, l) => a + l.valor, 0);
  const rendimento = ls.filter(efetivo).reduce((a, l) => a + l.valor, 0);
  const dias = new Set(ls.filter((l) => l.tipo === "rendimento").map((l) => l.data)).size;
  return { rotulo, dias, diasCorridos: diasCorridos(inicio, fim), diasUteis: diasUteis(inicio, fim), saldoInicial, saldoFinal, rendimento, ir: soma("ir"), resgates: soma("resgate"), aplicacoes: soma("aplicacao"), outros: soma("outros"), rentabilidade: taxa(rendimento, saldoInicial), medioDiario: dias ? Number(divArred(BigInt(rendimento), BigInt(dias))) : null, parcial, inicio, fim, lancamentos: ls, nota };
}
function indicadorFundo(f: Fundo, rotulo: string, de: string, ate: string, nota?: string): Indicador {
  const ls = f.lancamentos.filter((l) => l.data >= de && l.data <= ate);
  const ini = ls[0]?.data ?? de; const fim = ls.at(-1)?.data ?? ate;
  return indicador(rotulo, ls, ls.length ? saldoAntes(f, ini) : null, ls.length ? saldoFimDia(f, fim) : null, de, ate, f.cobertura[0] > de || f.cobertura[1] < ate, nota);
}
/** Posição consolidada só com fundos ativos na data (nunca soma saldos de datas diferentes). */
function posicao(fundos: Fundo[], d: string, antes: boolean) {
  const at = fundos.filter((f) => ativo(f, antes ? diaAnterior(d) : d));
  return at.length ? at.reduce((a, f) => a + (antes ? saldoAntes(f, d) : saldoFimDia(f, d)), 0) : null;
}
function indicadorConsolidado(fundos: Fundo[], rotulo: string, de: string, ate: string): Indicador {
  const ls = fundos.flatMap((f) => f.lancamentos.filter((l) => l.data >= de && l.data <= ate)).sort((a, b) => a.data.localeCompare(b.data));
  const fimCob = fundos.map((f) => f.cobertura[1]).sort()[0];
  const fim = ate > fimCob ? fimCob : ate;
  const ini = ls[0]?.data ?? de;
  const ativosInicio = fundos.filter((f) => f.primeiraData && f.primeiraData < ini);
  const si = ativosInicio.length ? ativosInicio.reduce((a, f) => a + saldoAntes(f, ini), 0) : (fundos.filter((f) => f.primeiraData === ini).reduce((a, f) => a + saldoAntes(f, ini), 0) || null);
  const ativosMes = fundos.filter((f) => f.primeiraData && f.primeiraData <= ate);
  return indicador(rotulo, ls, si, posicao(fundos, fim, false), de, ate, ativosMes.some((f) => f.cobertura[0] > de && f.primeiraData! < de) || fimCob < ate);
}

export interface LinhaHistorico extends Indicador { tipo: "mes" | "detalhe" | "subtotal" }
export interface Redistribuicao { data: string; resgate: number; ir: number; rendimentoDia: number; mes: string }

export function calcular(extratos: ExtratoLido[], referencia?: string) {
  const { fundos, alertas, duplicidades } = consolidar(extratos);
  const todos = fundos.flatMap((f) => f.lancamentos);
  const ano = "2026";
  const meses = [...new Set(todos.map((l) => l.data.slice(0, 7)))].filter((m) => m.startsWith(ano)).sort();
  const f1 = fundos.find((f) => f.codigo === "7"); const novos = fundos.filter((f) => f.codigo !== "7" && f.primeiraData);
  const inicioNovos = novos.map((f) => f.primeiraData!).sort()[0];
  const resg = f1 && inicioNovos ? f1.lancamentos.filter((l) => l.tipo === "resgate" && l.data <= inicioNovos && l.data.slice(0, 7) === inicioNovos.slice(0, 7)).at(-1) : undefined;
  const redistribuicao: Redistribuicao | null = resg && f1 ? {
    data: resg.data, mes: resg.data.slice(0, 7),
    resgate: f1.lancamentos.filter((l) => l.data === resg.data && l.tipo === "resgate").reduce((a, l) => a + l.valor, 0),
    ir: f1.lancamentos.filter((l) => l.data === resg.data && l.tipo === "ir").reduce((a, l) => a + l.valor, 0),
    rendimentoDia: f1.lancamentos.filter((l) => l.data === resg.data && efetivo(l)).reduce((a, l) => a + l.valor, 0),
  } : null;
  if (!redistribuicao && novos.length) alertas.push({ tipo: "dados", texto: "Não há resgate documentado no Santander ANS #1 antes do início das novas aplicações; a redistribuição não foi presumida." });

  const historico: LinhaHistorico[] = [];
  for (const m of meses) {
    const de = `${m}-01`, ate = fimMes(m);
    if (redistribuicao && m === redistribuicao.mes && f1) {
      const R = redistribuicao.data;
      historico.push({ ...indicadorFundo(f1, "A) Santander ANS #1 antes da redistribuição", de, diaAnterior(R)), tipo: "detalhe" });
      historico.push({ ...indicadorFundo(f1, `Dia da redistribuição (${br(R)}) — Santander ANS #1`, R, R, "Rendimento, IR e resgate do mesmo dia"), tipo: "detalhe" });
      historico.push({ ...indicadorFundo(f1, "B) Santander ANS #1 após o resgate", diaSeguinte(R), ate), tipo: "detalhe" });
      const ls = novos.flatMap((f) => f.lancamentos.filter((l) => l.data >= de && l.data <= ate)).sort((a, b) => a.data.localeCompare(b.data));
      const datasIni = [...new Set(novos.map((f) => f.lancamentos.find((l) => l.data >= de)?.data).filter(Boolean))];
      const mesmaData = datasIni.length === 1;
      const si = mesmaData ? novos.reduce((a, f) => a + saldoAntes(f, datasIni[0]!), 0) : null;
      const fimC = ls.at(-1)?.data ?? ate;
      historico.push({ ...indicador(`C) ${novos.map((f) => f.fantasia).join(" + ")} após o início`, ls, si, posicao(novos, fimC, false), inicioNovos, ate, false, mesmaData ? `Saldo inicial = Vl. Aplicado informado, posição de ${br(datasIni[0]!)}` : "Inícios em datas diferentes: saldo inicial não somado"), tipo: "detalhe" });
      historico.push({ ...indicadorConsolidado(fundos, `D) Subtotal de ${nomeMes(m)}`, de, ate), tipo: "subtotal" });
    } else historico.push({ ...indicadorConsolidado(fundos, nomeMes(m), de, ate), tipo: "mes" });
  }
  const porFundo = fundos.map((f) => ({ fundo: f, meses: meses.map((m) => ({ mes: m, ind: indicadorFundo(f, nomeMes(m), `${m}-01`, fimMes(m)) })).filter((x) => x.ind.lancamentos.length) }));
  const periodo: [string, string] = [todos.map((l) => l.data).sort()[0] ?? "", fundos.map((f) => f.cobertura[1]).sort()[0] ?? ""];
  const global = indicadorConsolidado(fundos, "Consolidado", `${ano}-01-01`, periodo[1]);
  const individuais = fundos.map((f) => ({ fundo: f, ind: indicadorFundo(f, f.fantasia, f.primeiraData ?? `${ano}-01-01`, f.cobertura[1]) }));

  // Capital equivalente
  const ativosRef = fundos.filter((f) => f.primeiraData);
  const menor = [...ativosRef].sort((a, b) => saldoFimDia(a, a.cobertura[1]) - saldoFimDia(b, b.cobertura[1]))[0];
  const ref = fundos.find((f) => f.codigo === referencia) ?? menor;
  const equivalente = ref ? capitalEquivalente(fundos, ref, meses, alertas) : null;
  return { fundos, alertas, duplicidades, meses, historico, porFundo, global, individuais, redistribuicao, periodo, referencia: ref?.codigo ?? null, referenciaPadrao: menor?.codigo ?? null, equivalente, conferencia: conferir(extratos, fundos) };
}

export interface DiaEquivalente { data: string; rendimento: number; saldo: number; saldoRef: number; equivalente: number }
function capitalEquivalente(fundos: Fundo[], ref: Fundo, meses: string[], alertas: Alerta[]) {
  const porFundo = fundos.map((f) => {
    const datas = [...new Set(f.lancamentos.filter(efetivo).map((l) => l.data))];
    const dias: DiaEquivalente[] = []; let semRef = 0, semSaldo = 0;
    for (const d of datas) {
      const r = f.lancamentos.filter((l) => l.data === d && efetivo(l)).reduce((a, l) => a + l.valor, 0);
      if (!ativo(ref, d)) { semRef++; continue; }
      const s = saldoAntes(f, d); const sr = saldoAntes(ref, d);
      if (s <= 0 || sr <= 0) { semSaldo++; continue; }
      dias.push({ data: d, rendimento: r, saldo: s, saldoRef: sr, equivalente: Number(divArred(BigInt(r) * BigInt(sr), BigInt(s))) });
    }
    if (semSaldo) alertas.push({ tipo: "dados", texto: `${f.fantasia}: ${semSaldo} datas sem saldo inicial positivo ficaram fora da comparação equivalente.` });
    const porMes = meses.map((m) => { const ds = dias.filter((x) => x.data.startsWith(m)); return { mes: m, dias: ds.length, efetivo: ds.reduce((a, x) => a + x.rendimento, 0), equivalente: ds.reduce((a, x) => a + x.equivalente, 0), base: ds[0]?.saldoRef ?? null }; });
    return { codigo: f.codigo, dias, semRef, porMes, acumulado: dias.reduce((a, x) => a + x.equivalente, 0), acumuladoEfetivo: dias.reduce((a, x) => a + x.rendimento, 0) };
  });
  const comparaveis = porFundo.filter((x) => x.dias.length);
  return { referencia: ref.codigo, porFundo, desde: ref.primeiraData, comparaveis: comparaveis.length };
}

/** Posição (1, 2, 3) por valor decrescente, mantendo a ordem fixa dos fundos na tela. */
export function ranking(valores: { codigo: string; valor: number | null }[]) {
  const v = valores.filter((x) => x.valor !== null).sort((a, b) => b.valor! - a.valor!);
  return Object.fromEntries(v.map((x, i) => [x.codigo, i + 1])) as Record<string, number>;
}

export type StatusConf = "Conferido" | "Divergente" | "Pendente de classificação" | "Dados insuficientes";
export interface ItemConferencia { arquivo: string; fundo: string; indicador: string; informado: number | null; recalculado: number | null; status: StatusConf; pagina: number; lancamentos: Lancamento[] }
function conferir(extratos: ExtratoLido[], fundos: Fundo[]): ItemConferencia[] {
  const it: ItemConferencia[] = [];
  for (const e of extratos) for (const s of e.secoes) {
    const f = fundos.find((x) => x.codigo === s.codigo); if (!f || !e.inicio || !e.fim) continue;
    const ls = f.lancamentos.filter((l) => l.data >= e.inicio! && l.data <= e.fim!);
    const st = (a: number | null, b: number | null): StatusConf => (a === null || b === null ? "Dados insuficientes" : a === b ? "Conferido" : "Divergente");
    const ini = e.arquivo === f.aberturaArquivo ? f.abertura : saldoAntes(f, e.inicio);
    it.push({ arquivo: e.arquivo, fundo: f.fantasia, indicador: e.arquivo === f.aberturaArquivo ? "Vl. Aplicado (ponto de partida)" : "Vl. Aplicado no início", informado: s.valorAplicado, recalculado: ini, status: st(s.valorAplicado, ini), pagina: s.paginaInicial, lancamentos: f.lancamentos.filter((l) => l.data < e.inicio!) });
    const tot = ls.reduce((a, l) => a + l.valor, 0);
    it.push({ arquivo: e.arquivo, fundo: f.fantasia, indicador: "Total da Movimentação", informado: s.totalMovimentacao, recalculado: tot, status: st(s.totalMovimentacao, tot), pagina: s.paginaInicial, lancamentos: ls });
    const fimR = saldoFimDia(f, e.fim);
    it.push({ arquivo: e.arquivo, fundo: f.fantasia, indicador: "Valor do Período (saldo final)", informado: s.valorPeriodo, recalculado: fimR, status: st(s.valorPeriodo, fimR), pagina: s.lancamentos.at(-1)?.pagina ?? s.paginaInicial, lancamentos: f.lancamentos.filter((l) => l.data <= e.fim!) });
    const pend = ls.filter((l) => l.conferir);
    if (pend.length) it.push({ arquivo: e.arquivo, fundo: f.fantasia, indicador: `Classificação (${pend.length} lançamentos)`, informado: null, recalculado: pend.reduce((a, l) => a + l.valor, 0), status: "Pendente de classificação", pagina: pend[0].pagina, lancamentos: pend });
  }
  return it;
}
export type ResultadoFundos = ReturnType<typeof calcular>;

export const moeda = (c: number | null) => c === null ? "—" : (c < 0 ? "-" : "") + "R$ " + fmtNum(Math.abs(c));
export function fmtNum(c: number) { const s = String(Math.abs(c)).padStart(3, "0"); const i = s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, "."); return (c < 0 ? "-" : "") + i + "," + s.slice(-2); }
export const pct = (t: number | null) => { if (t === null) return "—"; const a = Math.abs(t); const s = String(a).padStart(5, "0"); return (t < 0 ? "-" : "") + s.slice(0, -4) + "," + s.slice(-4) + "%"; };
export const dias2 = (n: number) => String(n).padStart(2, "0");
