import { z } from "npm:zod@3";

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
}).strict();
export type EntradaEmail = z.infer<typeof entradaEmail>;

const diaBrasilia = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));
const linkOutlookWeb = (idEmail: string) => `https://outlook.office.com/mail/deeplink/read/${encodeURIComponent(idEmail)}`;

/** Cartão novo em "A Fazer" no quadro do dono; a data e hora da importação é gravada pelo banco. */
export function cartaoDoEmail(e: EntradaEmail, dono: string) {
  return {
    criado_por: dono, status: "a_fazer", prioridade: "media",
    titulo: e.assunto || "(sem assunto)", descricao: e.previa, remetente: e.remetente, assunto: e.assunto,
    recebido_em: diaBrasilia(e.data_recebimento), link_email: e.link_email || linkOutlookWeb(e.id_email),
    email_id: e.id_email, pasta_origem: e.pasta_origem,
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
