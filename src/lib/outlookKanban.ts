/** Sprints (antes Outlook Control | Kanban): regras dos cartões de demanda (sem integração com o Outlook nesta versão). */
export const STATUS_KANBAN = [
  { id: "ideia", rotulo: "Ideia" },
  { id: "a_fazer", rotulo: "A Fazer" },
  { id: "em_andamento", rotulo: "Em Andamento" },
  { id: "concluido", rotulo: "Concluído" },
] as const;
export type StatusKanban = typeof STATUS_KANBAN[number]["id"];
export const PRIORIDADES_KANBAN = [
  { id: "baixa", rotulo: "Baixa" },
  { id: "media", rotulo: "Média" },
  { id: "alta", rotulo: "Alta" },
] as const;
export type PrioridadeKanban = typeof PRIORIDADES_KANBAN[number]["id"];

export type RascunhoKanban = {
  titulo: string; descricao: string; remetente: string; assunto: string; recebidoEm: string | null;
  responsavel: string; prazo: string | null; prioridade: PrioridadeKanban; status: StatusKanban;
  linkEmail: string | null; concluidoEm: string | null;
};
/** importadoEm e pastaOrigem só existem nos cartões criados pela importação do Power Automate. */
export type CartaoKanban = RascunhoKanban & { id: string; criadoEm: string; importadoEm?: string | null; pastaOrigem?: string; favorito?: boolean };
export type FiltroKanban = { busca: string; responsavel: string; prioridade: PrioridadeKanban | "todos"; status: StatusKanban | "todos" };
export const FILTRO_VAZIO: FiltroKanban = { busca: "", responsavel: "todos", prioridade: "todos", status: "todos" };

/** Arrastar um selecionado leva o bloco visível; arrastar outro leva só ele. */
export function idsBlocoKanban(cartoes: CartaoKanban[], selecionados: string[], arrastado?: string): string[] {
  const ids = new Set(selecionados);
  return cartoes.filter(c => arrastado && !ids.has(arrastado) ? c.id === arrastado : ids.has(c.id)).map(c => c.id);
}

/** Todos respeita o bucket de seleção e os filtros já aplicados ao quadro. */
export function cartoesBucketKanban(cartoes: CartaoKanban[], bucket: StatusKanban | "todos"): CartaoKanban[] {
  return cartoes.filter(c => bucket === "todos" || c.status === bucket);
}

/** Dia de hoje em Brasília, AAAA-MM-DD. */
export const hojeBrasilia = (agora = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);

/** Prazo automático em Brasília: sexta-feira da semana corrente; sexta, sábado ou domingo vão para a sexta seguinte. */
export function prazoPadraoKanban(agora = new Date()): string {
  const [ano, mes, dia] = hojeBrasilia(agora).split("-").map(Number);
  const dow = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
  const dias = ((5 - dow + 7) % 7) || 7;
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

export const novoRascunhoKanban = (status: StatusKanban = "ideia", agora = new Date()): RascunhoKanban => ({
  titulo: "", descricao: "", remetente: "", assunto: "", recebidoEm: null, responsavel: "", prazo: prazoPadraoKanban(agora),
  prioridade: "media", status, linkEmail: null, concluidoEm: null,
});

/** Copia os dados editáveis de um cartão para abrir como nova demanda, sem metadados de importação. */
export const duplicarCartaoKanban = (c: CartaoKanban, agora = new Date()): RascunhoKanban => ({
  titulo: c.titulo, descricao: c.descricao, remetente: c.remetente, assunto: c.assunto, recebidoEm: c.recebidoEm,
  responsavel: c.responsavel, prazo: prazoPadraoKanban(agora), prioridade: c.prioridade, status: "ideia", linkEmail: c.linkEmail, concluidoEm: null,
});

/** Entrar em Concluído registra a data de conclusão (mantém a já informada); sair apaga. */
export function comStatus<T extends RascunhoKanban>(cartao: T, status: StatusKanban, hoje: string): T {
  return { ...cartao, status, concluidoEm: status === "concluido" ? cartao.concluidoEm || hoje : null };
}

const dataValida = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
function data(valor: string | null, campo: string) {
  if (!valor) return null;
  if (!dataValida(valor)) throw new Error(`Informe uma data válida em ${campo}.`);
  return valor;
}

/** Confere e normaliza o cartão antes de gravar. */
export function validarCartaoKanban(r: RascunhoKanban, hoje: string): RascunhoKanban {
  const titulo = r.titulo.trim();
  if (!titulo) throw new Error("Informe o título da demanda.");
  const link = (r.linkEmail ?? "").trim();
  if (link && !/^https?:\/\/\S+$/i.test(link)) throw new Error("O link do e-mail deve começar com http:// ou https://.");
  return comStatus({
    titulo, descricao: r.descricao.trim(), remetente: r.remetente.trim(), assunto: r.assunto.trim(),
    recebidoEm: data(r.recebidoEm, "Data de recebimento"), responsavel: r.responsavel.trim(), prazo: data(r.prazo, "Prazo de conclusão"),
    prioridade: r.prioridade, status: r.status, linkEmail: link || null, concluidoEm: data(r.concluidoEm, "Data de conclusão"),
  }, r.status, hoje);
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function filtrarCartoesKanban<T extends CartaoKanban>(cartoes: T[], f: FiltroKanban): T[] {
  const termos = semAcento(f.busca).split(/\s+/).filter(Boolean);
  return cartoes.filter(c => {
    if (f.responsavel !== "todos" && c.responsavel !== f.responsavel) return false;
    if (f.prioridade !== "todos" && c.prioridade !== f.prioridade) return false;
    if (f.status !== "todos" && c.status !== f.status) return false;
    const texto = semAcento([c.titulo, c.descricao, c.remetente, c.assunto, c.responsavel].join(" "));
    return termos.every(t => texto.includes(t));
  });
}

export const responsaveisKanban = (cartoes: CartaoKanban[]) =>
  [...new Set(cartoes.map(c => c.responsavel).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

const PESO: Record<PrioridadeKanban, number> = { alta: 0, media: 1, baixa: 2 };
/** Ordem dentro da coluna: prioridade, prazo mais próximo (sem prazo por último) e criação; Concluído pela conclusão mais recente. */
export function ordenarColunaKanban<T extends CartaoKanban>(cartoes: T[]): T[] {
  return [...cartoes].sort((a, b) => a.status === "concluido" && b.status === "concluido"
    ? (b.concluidoEm ?? "").localeCompare(a.concluidoEm ?? "") || a.criadoEm.localeCompare(b.criadoEm)
    : PESO[a.prioridade] - PESO[b.prioridade] || (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999") || a.criadoEm.localeCompare(b.criadoEm));
}

export const atrasadoKanban = (c: RascunhoKanban, hoje: string) => c.status !== "concluido" && !!c.prazo && c.prazo < hoje;
/** Data e hora de Brasília, DD/MM/AAAA HH:MM. */
export const dataHoraBrKanban = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(",", "");
export const dataBrKanban = (iso: string | null) => iso ? iso.split("-").reverse().join("/") : "";
export const rotuloStatusKanban = (id: StatusKanban) => STATUS_KANBAN.find(s => s.id === id)!.rotulo;
export const rotuloPrioridadeKanban = (id: PrioridadeKanban) => PRIORIDADES_KANBAN.find(p => p.id === id)!.rotulo;
