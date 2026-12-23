import { z } from "npm:zod@3";

const diaBrasilia = (iso: string | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(typeof iso === "string" ? new Date(iso) : iso);

/** Prazo automático em Brasília: sexta-feira da semana corrente; sexta, sábado ou domingo vão para a sexta seguinte. */
export function prazoPadraoKanban(agora = new Date()): string {
  const [ano, mes, dia] = diaBrasilia(agora).split("-").map(Number);
  const dow = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
  const dias = ((5 - dow + 7) % 7) || 7;
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

/** Responsáveis reconhecidos pelo e-mail corporativo da caixa monitorada; acrescente aqui os próximos usuários. */
export const RESPONSAVEIS_POR_EMAIL: Record<string, string> = {
  "denis.santana@bensaude.com.br": "Dênis Flávio Santana",
};

const diaReal = (d: string) => new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
/** Data da sinalização no Outlook: AAAA-MM-DD fica como veio; data e hora vira o dia em Brasília (sem fuso = UTC, como o Outlook envia). */
export function diaDoPrazo(v: string): string | null {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return diaReal(v) ? v : null;
    const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?)(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?$/i.exec(v);
    if (!m || !diaReal(m[1].slice(0, 10))) return null;
    const t = Date.parse(m[1] + (m[2] ?? "Z"));
    return Number.isNaN(t) ? null : diaBrasilia(new Date(t).toISOString());
  } catch { return null; }
}

/** Corpo esperado do Microsoft Power Automate (um e-mail por requisição). */
export const entradaEmail = z.object({
  id_email: z.string().trim().min(1, "Informe o ID do e-mail.").max(500),
  remetente: z.string().trim().min(1, "Informe o remetente.").max(320),
  assunto: z.string().trim().max(500).default(""),
  data_recebimento: z.string().trim().refine(v => /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v)), "Informe a data de recebimento no formato ISO 8601 (ex.: 2026-12-22T15:06:00Z)."),
  previa: z.string().trim().max(4000).default(""),
  pasta_origem: z.string().trim().max(300).default(""),
  link_email: z.union([z.string(), z.null()]).optional()
    .transform(v => (v ?? "").trim())
    .refine(v => v.length <= 2000 && (!v || /^https?:\/\/\S+$/i.test(v)), "Informe um link de e-mail começando com http:// ou https://."),
  prazo_conclusao: z.union([z.string(), z.null()]).optional()
    .transform(v => (v ?? "").trim())
    .refine(v => !v || diaDoPrazo(v) !== null, "Informe o prazo de conclusão como AAAA-MM-DD ou data e hora ISO 8601 (ex.: 2026-12-30 ou 2026-12-30T03:00:00Z)."),
  responsavel_email: z.union([z.string(), z.null()]).optional()
    .transform(v => (v ?? "").trim().toLowerCase())
    .refine(v => v.length <= 320 && (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)), "Informe o e-mail corporativo do responsável."),
}).strict();
export type EntradaEmail = z.infer<typeof entradaEmail>;

const linkOutlookWeb = (idEmail: string) => `https://outlook.office.com/mail/deeplink/read/${encodeURIComponent(idEmail)}`;

/** Cartão novo em "Ideia" no quadro do dono; a data e hora da importação é gravada pelo banco. */
export function cartaoDoEmail(e: EntradaEmail, dono: string, agora = new Date()) {
  return {
    criado_por: dono, status: "ideia", prioridade: "media",
    titulo: e.assunto || "(sem assunto)", descricao: e.previa, remetente: e.remetente, assunto: e.assunto,
    recebido_em: diaBrasilia(e.data_recebimento), link_email: e.link_email || linkOutlookWeb(e.id_email),
    email_id: e.id_email, pasta_origem: e.pasta_origem,
    // Preserva prazo_conclusao quando enviado; sem ele, aplica a sexta-feira padrão em Brasília.
    prazo: e.prazo_conclusao ? diaDoPrazo(e.prazo_conclusao) : prazoPadraoKanban(agora),
    responsavel: RESPONSAVEIS_POR_EMAIL[e.responsavel_email] ?? e.responsavel_email,
  };
}

/** Comparação da chave sem revelar, pelo tempo de resposta, quantos caracteres coincidem. */
export async function chaveConfere(recebida: string | null, esperada: string | undefined) {
  if (!recebida || !esperada) return false;
  const hash = async (t: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  const [a, b] = await Promise.all([hash(recebida), hash(esperada)]);
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a[i] ^ b[i];
  return dif === 0;
}
