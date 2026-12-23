import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { cartaoDoEmail, chaveConfere, entradaEmail, prazoPadraoKanban } from "./cartao.ts";

const base = { id_email: " AAMk-1 ", remetente: "a@bensaude.com.br", assunto: " Pedido ", data_recebimento: "2026-12-22T01:30:00Z", previa: "Texto", pasta_origem: "Caixa de Entrada" };
const quarta = new Date("2026-12-23T15:00:00Z");

Deno.test("e-mail válido vira cartão em Ideia, com o dia de recebimento em Brasília", () => {
  const c = cartaoDoEmail(entradaEmail.parse(base), "dono", quarta);
  assertEquals(c, { criado_por: "dono", status: "ideia", prioridade: "media", titulo: "Pedido", descricao: "Texto", remetente: "a@bensaude.com.br",
    assunto: "Pedido", recebido_em: "2026-12-21", link_email: "https://outlook.office.com/mail/deeplink/read/AAMk-1", email_id: "AAMk-1", pasta_origem: "Caixa de Entrada", prazo: "2026-12-25", responsavel: "" });
});

Deno.test("prazo preserva a sinalização do Outlook e usa a sexta-feira padrão em Brasília quando ausente", () => {
  const prazo = (v: unknown, agora = quarta) => cartaoDoEmail(entradaEmail.parse({ ...base, prazo_conclusao: v }), "d", agora).prazo;
  assertEquals(prazo("2026-12-30"), "2026-12-30");
  assertEquals(prazo("2026-12-30T03:00:00.0000000"), "2026-12-30");
  assertEquals(prazo("2026-12-30T02:00:00Z"), "2026-12-29");
  assertEquals(prazo("2026-12-30T00:00:00-03:00"), "2026-12-30");
  assertEquals(prazo(""), "2026-12-25");
  assertEquals(prazo(null), "2026-12-25");
  assertEquals(prazo(undefined, new Date("2026-12-25T15:00:00Z")), "2027-01-01");
  assertEquals(prazoPadraoKanban(new Date("2026-12-26T15:00:00Z")), "2027-01-01");
  assertEquals(prazoPadraoKanban(new Date("2026-12-27T15:00:00Z")), "2027-01-01");
  assertEquals(prazoPadraoKanban(new Date("2026-12-25T01:30:00Z")), "2026-12-25");
  assert(!entradaEmail.safeParse({ ...base, prazo_conclusao: "30/12/2026" }).success);
  assert(!entradaEmail.safeParse({ ...base, prazo_conclusao: "2026-02-31" }).success);
});

Deno.test("responsável é identificado pelo e-mail corporativo da caixa monitorada", () => {
  const resp = (v: unknown) => cartaoDoEmail(entradaEmail.parse({ ...base, responsavel_email: v }), "d").responsavel;
  assertEquals(resp(" Denis.Santana@bensaude.com.br "), "Dênis Flávio Santana");
  assertEquals(resp("outra.pessoa@bensaude.com.br"), "outra.pessoa@bensaude.com.br");
  assertEquals(resp(""), "");
  assertEquals(resp(null), "");
  assert(!entradaEmail.safeParse({ ...base, responsavel_email: "Dênis" }).success);
});

Deno.test("usa link_email enviado pelo Power Automate e gera link do Outlook Web quando ausente", () => {
  const proprio = cartaoDoEmail(entradaEmail.parse({ ...base, link_email: " https://outlook.office.com/mail/id/abc " }), "d");
  assertEquals(proprio.link_email, "https://outlook.office.com/mail/id/abc");
  const gerado = cartaoDoEmail(entradaEmail.parse({ ...base, id_email: "AAMk+1/2=", link_email: "" }), "d");
  assertEquals(gerado.link_email, "https://outlook.office.com/mail/deeplink/read/AAMk%2B1%2F2%3D");
});

Deno.test("e-mail sem assunto recebe o título (sem assunto)", () => {
  assertEquals(cartaoDoEmail(entradaEmail.parse({ ...base, assunto: "" }), "d").titulo, "(sem assunto)");
});

Deno.test("recusa ID vazio, remetente vazio, data inválida e campos desconhecidos", () => {
  assert(!entradaEmail.safeParse({ ...base, id_email: "  " }).success);
  assert(!entradaEmail.safeParse({ ...base, remetente: "" }).success);
  assert(!entradaEmail.safeParse({ ...base, data_recebimento: "22/12/2026" }).success);
  assert(!entradaEmail.safeParse({ ...base, status: "concluido" }).success);
  assert(!entradaEmail.safeParse({ ...base, link_email: "outlook.office.com/mail" }).success);
  assert(!entradaEmail.safeParse({ ...base, link_email: "javascript:alert(1)" }).success);
});

Deno.test("a chave só confere quando é idêntica e está configurada", async () => {
  assert(await chaveConfere("abc", "abc"));
  assert(!await chaveConfere("abd", "abc"));
  assert(!await chaveConfere(null, "abc"));
  assert(!await chaveConfere("abc", undefined));
});
