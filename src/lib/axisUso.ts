/** Controle de utilização do AXIS: formato do relatório do administrador (RPC axis_usage_report). */
export type UsoTela = { menu_id: string; aberturas: number; ultima: string };
export type UsoUsuario = { user_id: string; ultimo_acesso: string | null; dias: number; aberturas: number; telas: UsoTela[] };

const FUSO = "America/Sao_Paulo";
const iso = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d);

/** Período inicial da tela: os últimos 30 dias, terminando hoje (horário de Brasília). */
export function periodoPadraoUso(hoje = new Date()): { de: string; ate: string } {
  return { de: iso(new Date(hoje.getTime() - 29 * 86_400_000)), ate: iso(hoje) };
}

/** Data e hora do último acesso em Brasília; sem registro quando o usuário nunca entrou. */
export function formatarUltimoAcesso(valor: string | null | undefined): string {
  if (!valor) return "Sem registro";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "Sem registro";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d).replace(",", "");
}

/** Nome da tela pelo menu de origem (Menu › Submenu); os atalhos da Home só valem quando nenhum menu tem a tela, e telas sem cadastro mostram o próprio id. */
export function rotuloTelaUso(id: string, grupos: { label: string; items: { id: string; label: string }[] }[]): string {
  for (const g of [...grupos.filter(x => x.label !== "Home"), ...grupos.filter(x => x.label === "Home")]) {
    const i = g.items.find(x => x.id === id);
    if (i) return i.label === g.label ? g.label : `${g.label} › ${i.label}`;
  }
  return id;
}

/** Quem mais usou primeiro; empates pelo acesso mais recente. */
export function ordenarUso<T extends { aberturas: number; ultimo_acesso: string | null }>(linhas: T[]): T[] {
  return [...linhas].sort((a, b) => b.aberturas - a.aberturas || (b.ultimo_acesso ?? "").localeCompare(a.ultimo_acesso ?? ""));
}
