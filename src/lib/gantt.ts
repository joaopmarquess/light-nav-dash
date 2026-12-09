import { addDays, addMonths, differenceInCalendarDays, differenceInCalendarMonths, endOfMonth, format, isMatch, parseISO, startOfMonth } from "date-fns";

export type AcaoGantt = { id: string; ordem?: number; marco: string; acao: string; responsavel: string; inicio: string; prazo: number; grupo: string };
export type CronogramaGantt = { id: string; nome: string; acoes: AcaoGantt[]; atualizadoEm: string };
export const chaveGantt = (usuario: string) => `axis-gantt-v1:${usuario}`;

export function novaAcaoGantt(hoje = new Date()): AcaoGantt {
  return { id: crypto.randomUUID(), marco: "", acao: "", responsavel: "", inicio: format(hoje, "yyyy-MM-dd"), prazo: 10, grupo: "" };
}

export function fimAcaoGantt(inicio: string, prazo: number) {
  if (!isMatch(inicio, "yyyy-MM-dd") || !Number.isSafeInteger(prazo) || prazo < 1) throw new Error("Informe uma data válida e um prazo inteiro de pelo menos 1 dia.");
  const fim = addDays(parseISO(inicio), prazo - 1);
  if (!Number.isFinite(fim.getTime()) || fim.getFullYear() > 9999) throw new Error("O prazo ultrapassa o intervalo de datas permitido.");
  return format(fim, "yyyy-MM-dd");
}

export function validarGantt(gantt: CronogramaGantt): CronogramaGantt {
  if (!gantt.nome.trim()) throw new Error("Informe o nome do Gantt.");
  if (!gantt.acoes.length) throw new Error("Inclua pelo menos um marco.");
  const acoes = gantt.acoes.map((a, i) => {
    if (!a.marco.trim() || !a.responsavel.trim()) throw new Error(`Preencha Marco e Responsável na linha ${i + 1}.`);
    if (a.acao.trim() && !a.grupo.trim()) throw new Error(`Informe o Grupo da Ação na linha ${i + 1}.`);
    try { fimAcaoGantt(a.inicio, a.prazo); } catch { throw new Error(`Informe Data Início e Prazo válidos na linha ${i + 1}.`); }
    return { ...a, ordem: Number.isFinite(a.ordem) ? a.ordem : undefined, marco: a.marco.trim(), acao: a.acao.trim(), responsavel: a.responsavel.trim(), grupo: a.grupo.trim() };
  });
  return { ...gantt, nome: gantt.nome.trim(), acoes };
}

export function graficoGantt(acoes: AcaoGantt[]) {
  const validas = acoes.flatMap(a => {
    try { return a.marco.trim() && (!a.acao.trim() || a.grupo.trim()) ? [{ ...a, fim: fimAcaoGantt(a.inicio, a.prazo) }] : []; } catch { return []; }
  });
  if (!validas.length) return null;
  const inicio = validas.reduce((s, a) => a.inicio < s ? a.inicio : s, validas[0].inicio);
  const fim = validas.reduce((s, a) => a.fim > s ? a.fim : s, validas[0].fim);
  const dias = differenceInCalendarDays(parseISO(fim), parseISO(inicio)) + 1;
  const posicao = (de: string, ate: string) => ({ esquerda: differenceInCalendarDays(parseISO(de), parseISO(inicio)) / dias * 100, largura: (differenceInCalendarDays(parseISO(ate), parseISO(de)) + 1) / dias * 100 });
  const resumo = (linhas: typeof validas) => {
    const de = linhas.reduce((s, a) => a.inicio < s ? a.inicio : s, linhas[0].inicio);
    const ate = linhas.reduce((s, a) => a.fim > s ? a.fim : s, linhas[0].fim);
    return { inicio: de, fim: ate, ...posicao(de, ate) };
  };
  const marcos = [...new Set(validas.map(a => a.marco.trim()))].map(nome => {
    const linhasMarco = validas.filter(a => a.marco.trim() === nome);
    const grupos = [...new Set(linhasMarco.map(a => a.grupo.trim()).filter(Boolean))].map(grupo => {
      const linhas = linhasMarco.filter(a => a.grupo.trim() === grupo).sort((a, b) => a.inicio.localeCompare(b.inicio) || a.acao.localeCompare(b.acao));
      return { nome: grupo, ...resumo(linhas), acoes: linhas.filter(a => a.acao.trim()).map(a => ({ ...a, ...posicao(a.inicio, a.fim) })) };
    });
    return { nome, ...resumo(linhasMarco), grupos };
  });
  const primeiroMes = startOfMonth(parseISO(inicio));
  const marcas = Array.from({ length: differenceInCalendarMonths(parseISO(fim), primeiroMes) + 1 }, (_, i) => {
    const mes = addMonths(primeiroMes, i);
    const de = i === 0 ? inicio : format(mes, "yyyy-MM-dd");
    const ultimoDia = format(endOfMonth(mes), "yyyy-MM-dd");
    return { data: format(mes, "MM/yyyy"), ...posicao(de, ultimoDia < fim ? ultimoDia : fim) };
  });
  return { inicio, fim, dias, marcos, grupos: marcos.flatMap(m => m.grupos), marcas };
}

export function lerGantts(texto: string | null): CronogramaGantt[] {
  if (texto === null) return [];
  const valor: unknown = JSON.parse(texto);
  if (!Array.isArray(valor)) throw new Error("A lista de Gantts salva não pôde ser lida.");
  return valor.map((g: unknown) => {
    if (!g || typeof g !== "object" || !("id" in g) || typeof g.id !== "string" || !("nome" in g) || typeof g.nome !== "string" || !("acoes" in g) || !Array.isArray(g.acoes) || !("atualizadoEm" in g) || typeof g.atualizadoEm !== "string") throw new Error("Um Gantt salvo não pôde ser lido.");
    for (const a of g.acoes) {
      if (!a || typeof a.id !== "string" || (a.marco !== undefined && typeof a.marco !== "string") || typeof a.acao !== "string" || typeof a.responsavel !== "string" || typeof a.grupo !== "string" || typeof a.inicio !== "string" || typeof a.prazo !== "number" || (a.ordem != null && typeof a.ordem !== "number")) throw new Error("Uma linha salva não pôde ser lida.");
    }
    return validarGantt({ ...g, acoes: g.acoes.map(a => ({ ...a, ordem: a.ordem ?? undefined, marco: a.marco ?? "Sem marco" })) } as CronogramaGantt);
  });
}

export function graficoGanttBlocos(acoes: AcaoGantt[]) {
  const grafico = graficoGantt(acoes);
  if (!grafico) return null;
  const base = parseISO(grafico.inicio);
  const limites = [...Array.from({ length: 13 }, (_, i) => addMonths(base, i)), addMonths(base, 24), addMonths(base, 36)];
  const ponto = (data: Date) => {
    const indice = limites.findIndex((fim, i) => i > 0 && data < fim) - 1;
    if (indice < 0) return data < base ? 0 : 100;
    const diasBloco = differenceInCalendarDays(limites[indice + 1], limites[indice]);
    return (indice + differenceInCalendarDays(data, limites[indice]) / diasBloco) / 14 * 100;
  };
  const posicao = (de: string, ate: string) => {
    const esquerda = ponto(parseISO(de));
    return { esquerda, largura: Math.max(0, ponto(addDays(parseISO(ate), 1)) - esquerda) };
  };
  const marcas = limites.slice(0, 14).map((de, i) => ({
    data: i < 12 ? `${i + 1}º mês` : `${i - 10}º ano`,
    periodo: `${dataGantt(format(de, "yyyy-MM-dd"))} a ${dataGantt(format(addDays(limites[i + 1], -1), "yyyy-MM-dd"))}`,
    esquerda: i / 14 * 100, largura: 100 / 14,
  }));
  const marcos = grafico.marcos.map(m => ({ ...m, ...posicao(m.inicio, m.fim), grupos: m.grupos.map(g => ({ ...g, ...posicao(g.inicio, g.fim), acoes: g.acoes.map(a => ({ ...a, ...posicao(a.inicio, a.fim) })) })) }));
  return { ...grafico, marcas, marcos, grupos: marcos.flatMap(m => m.grupos) };
}

export const gravarGantt = (lista: CronogramaGantt[], gantt: CronogramaGantt) => {
  const salvo = validarGantt(gantt);
  return lista.some(g => g.id === salvo.id) ? lista.map(g => g.id === salvo.id ? salvo : g) : [...lista, salvo];
};
export const excluirGantt = (lista: CronogramaGantt[], id: string) => lista.filter(g => g.id !== id);
export function atualizarGantts(textoAtual: string | null, original: CronogramaGantt | undefined, novo: CronogramaGantt | null, id: string) {
  const atual = lerGantts(textoAtual);
  if (JSON.stringify(atual.find(g => g.id === id)) !== JSON.stringify(original)) throw new Error("Este Gantt mudou em outra aba. Reabra a tela antes de gravar; seu rascunho foi preservado.");
  return novo ? gravarGantt(atual, novo) : excluirGantt(atual, id);
}
export const dataGantt = (data: string) => format(parseISO(data), "dd/MM/yyyy");
/** Ordena pela Data Início; na mesma data, as linhas com Ordem são reordenadas entre si e as sem Ordem ficam na posição em que estão. */
export const ordenarAcoesGantt = (acoes: AcaoGantt[]) => {
  const porData = acoes.map((a, i) => ({ a, i })).sort((x, y) => x.a.inicio === y.a.inicio ? x.i - y.i : x.a.inicio < y.a.inicio ? -1 : 1).map(x => x.a);
  const saida = [...porData];
  for (const data of new Set(porData.map(a => a.inicio))) {
    const posicoes = porData.flatMap((a, i) => a.inicio === data && Number.isFinite(a.ordem) ? [i] : []);
    const numeradas = posicoes.map(i => porData[i]).sort((x, y) => x.ordem! - y.ordem!);
    posicoes.forEach((p, k) => { saida[p] = numeradas[k]; });
  }
  return saida;
};
