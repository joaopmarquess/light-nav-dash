import { addDays, differenceInCalendarDays, format, isMatch, parseISO } from "date-fns";

export type AcaoGantt = { id: string; acao: string; responsavel: string; inicio: string; prazo: number; grupo: string };
export type CronogramaGantt = { id: string; nome: string; acoes: AcaoGantt[]; atualizadoEm: string };
export const chaveGantt = (usuario: string) => `axis-gantt-v1:${usuario}`;

export function fimAcaoGantt(inicio: string, prazo: number) {
  if (!isMatch(inicio, "yyyy-MM-dd") || !Number.isSafeInteger(prazo) || prazo < 1) throw new Error("Informe uma data válida e um prazo inteiro de pelo menos 1 dia.");
  const fim = addDays(parseISO(inicio), prazo - 1);
  if (!Number.isFinite(fim.getTime()) || fim.getFullYear() > 9999) throw new Error("O prazo ultrapassa o intervalo de datas permitido.");
  return format(fim, "yyyy-MM-dd");
}

export function validarGantt(gantt: CronogramaGantt): CronogramaGantt {
  if (!gantt.nome.trim()) throw new Error("Informe o nome do Gantt.");
  if (!gantt.acoes.length) throw new Error("Inclua pelo menos uma ação.");
  const acoes = gantt.acoes.map((a, i) => {
    if (!a.acao.trim() || !a.responsavel.trim() || !a.grupo.trim()) throw new Error(`Preencha Ação, Responsável e Grupo na linha ${i + 1}.`);
    try { fimAcaoGantt(a.inicio, a.prazo); } catch { throw new Error(`Informe Data Início e Prazo válidos na linha ${i + 1}.`); }
    return { ...a, acao: a.acao.trim(), responsavel: a.responsavel.trim(), grupo: a.grupo.trim() };
  });
  return { ...gantt, nome: gantt.nome.trim(), acoes };
}

export function graficoGantt(acoes: AcaoGantt[]) {
  const validas = acoes.flatMap(a => {
    try { return a.acao.trim() && a.grupo.trim() ? [{ ...a, fim: fimAcaoGantt(a.inicio, a.prazo) }] : []; } catch { return []; }
  });
  if (!validas.length) return null;
  const inicio = validas.reduce((s, a) => a.inicio < s ? a.inicio : s, validas[0].inicio);
  const fim = validas.reduce((s, a) => a.fim > s ? a.fim : s, validas[0].fim);
  const dias = differenceInCalendarDays(parseISO(fim), parseISO(inicio)) + 1;
  const posicao = (de: string, ate: string) => ({ esquerda: differenceInCalendarDays(parseISO(de), parseISO(inicio)) / dias * 100, largura: (differenceInCalendarDays(parseISO(ate), parseISO(de)) + 1) / dias * 100 });
  const grupos = [...new Set(validas.map(a => a.grupo.trim()))].map(nome => {
    const linhas = validas.filter(a => a.grupo.trim() === nome).sort((a, b) => a.inicio.localeCompare(b.inicio) || a.acao.localeCompare(b.acao));
    const de = linhas[0].inicio, ate = linhas.reduce((s, a) => a.fim > s ? a.fim : s, linhas[0].fim);
    return { nome, inicio: de, fim: ate, ...posicao(de, ate), acoes: linhas.map(a => ({ ...a, ...posicao(a.inicio, a.fim) })) };
  });
  const passo = Math.max(1, Math.ceil(dias / 7));
  const marcas = Array.from({ length: Math.ceil(dias / passo) }, (_, i) => ({ data: format(addDays(parseISO(inicio), i * passo), "dd/MM/yyyy"), esquerda: i * passo / dias * 100 }));
  return { inicio, fim, dias, grupos, marcas };
}

export function lerGantts(texto: string | null): CronogramaGantt[] {
  if (texto === null) return [];
  const valor: unknown = JSON.parse(texto);
  if (!Array.isArray(valor)) throw new Error("A lista de Gantts salva não pôde ser lida.");
  return valor.map((g: unknown) => {
    if (!g || typeof g !== "object" || !("id" in g) || typeof g.id !== "string" || !("nome" in g) || typeof g.nome !== "string" || !("acoes" in g) || !Array.isArray(g.acoes) || !("atualizadoEm" in g) || typeof g.atualizadoEm !== "string") throw new Error("Um Gantt salvo não pôde ser lido.");
    for (const a of g.acoes) {
      if (!a || typeof a.id !== "string" || typeof a.acao !== "string" || typeof a.responsavel !== "string" || typeof a.grupo !== "string" || typeof a.inicio !== "string" || typeof a.prazo !== "number") throw new Error("Uma ação salva não pôde ser lida.");
    }
    return validarGantt(g as CronogramaGantt);
  });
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