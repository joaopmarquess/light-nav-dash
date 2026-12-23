import { describe, expect, it } from "vitest";
import { FILTRO_VAZIO, STATUS_KANBAN, PRIORIDADES_KANBAN, atrasadoKanban, cartoesBucketKanban, comStatus, duplicarCartaoKanban, filtrarCartoesKanban, hojeBrasilia, idsBlocoKanban, novoRascunhoKanban, ordenarColunaKanban, prazoPadraoKanban, responsaveisKanban, validarCartaoKanban, type CartaoKanban } from "./outlookKanban";

const c = (id: string, extra: Partial<CartaoKanban> = {}): CartaoKanban => ({ ...novoRascunhoKanban(), prazo: null, id, criadoEm: `2026-12-0${id.length}T10:00:00Z`, titulo: id, ...extra });

describe("Outlook Control | Kanban", () => {
  it("Todos limita os cartões ao bucket filtrado", () => {
    const lista = [c("a", { status: "a_fazer" }), c("b", { status: "concluido" }), c("c", { status: "a_fazer" })];
    expect(cartoesBucketKanban(lista, "a_fazer").map(c => c.id)).toEqual(["a", "c"]);
    expect(cartoesBucketKanban(lista, "concluido").map(c => c.id)).toEqual(["b"]);
    expect(cartoesBucketKanban(lista, "em_andamento")).toEqual([]);
  });
  it("Todos os buckets inclui todos os cartões já filtrados na tela", () => {
    const lista = [c("a"), c("b", { status: "concluido" })];
    expect(cartoesBucketKanban(lista, "todos")).toEqual(lista);
    const filtrados = filtrarCartoesKanban(lista, { ...FILTRO_VAZIO, busca: "b" });
    expect(cartoesBucketKanban(filtrados, "todos").map(c => c.id)).toEqual(["b"]);
  });
  it("move o bloco ao arrastar um selecionado e só o cartão ao arrastar outro", () => {
    const lista = [c("a"), c("b"), c("c")];
    expect(idsBlocoKanban(lista, ["a", "b"], "a")).toEqual(["a", "b"]);
    expect(idsBlocoKanban(lista, ["a", "b"], "c")).toEqual(["c"]);
  });
  it("exclui ou move somente os selecionados visíveis, sem duplicar IDs", () => {
    expect(idsBlocoKanban([c("a"), c("b")], ["a", "a", "oculto"])).toEqual(["a"]);
    expect(idsBlocoKanban([c("a")], [])).toEqual([]);
  });
  it("tem as quatro colunas e as três prioridades pedidas, nessa ordem", () => {
    expect(STATUS_KANBAN.map(s => s.rotulo)).toEqual(["Ideia", "A Fazer", "Em Andamento", "Concluído"]);
    expect(PRIORIDADES_KANBAN.map(p => p.rotulo)).toEqual(["Baixa", "Média", "Alta"]);
  });
  it("registra a data de conclusão ao entrar em Concluído e apaga ao sair", () => {
    const feito = comStatus(c("a"), "concluido", "2026-12-22");
    expect(feito.concluidoEm).toBe("2026-12-22");
    expect(comStatus(feito, "concluido", "2026-12-25").concluidoEm).toBe("2026-12-22");
    expect(comStatus(feito, "em_andamento", "2026-12-25").concluidoEm).toBeNull();
    expect(comStatus(feito, "ideia", "2026-12-25").concluidoEm).toBeNull();
  });
  it("todo novo rascunho começa em Ideia e permite filtrar ideias", () => {
    expect(novoRascunhoKanban().status).toBe("ideia");
    const ideia = c("ideia", { ...novoRascunhoKanban("ideia"), titulo: "Ideia" });
    expect(validarCartaoKanban(ideia, "2026-12-23").status).toBe("ideia");
    expect(cartoesBucketKanban([ideia, c("pendente", { status: "a_fazer" })], "ideia")).toEqual([ideia]);
  });
  it("usa o dia de Brasília, não o UTC", () => {
    expect(hojeBrasilia(new Date("2026-12-23T02:00:00Z"))).toBe("2026-12-22");
  });
  it("define prazo padrão na sexta-feira da semana corrente em Brasília e na sexta seguinte para sexta, sábado e domingo", () => {
    expect(prazoPadraoKanban(new Date("2026-12-21T15:00:00Z"))).toBe("2026-12-25"); // segunda
    expect(prazoPadraoKanban(new Date("2026-12-22T15:00:00Z"))).toBe("2026-12-25"); // terça
    expect(prazoPadraoKanban(new Date("2026-12-23T15:00:00Z"))).toBe("2026-12-25"); // quarta
    expect(prazoPadraoKanban(new Date("2026-12-24T15:00:00Z"))).toBe("2026-12-25"); // quinta
    expect(prazoPadraoKanban(new Date("2026-12-25T15:00:00Z"))).toBe("2027-01-01"); // sexta
    expect(prazoPadraoKanban(new Date("2026-12-26T15:00:00Z"))).toBe("2027-01-01"); // sábado
    expect(prazoPadraoKanban(new Date("2026-12-27T15:00:00Z"))).toBe("2027-01-01"); // domingo
    expect(prazoPadraoKanban(new Date("2026-12-25T01:30:00Z"))).toBe("2026-12-25"); // quinta 22:30 em Brasília
    expect(prazoPadraoKanban(new Date("2026-12-25T03:00:00Z"))).toBe("2027-01-01"); // sexta 00:00 em Brasília
    expect(novoRascunhoKanban("ideia", new Date("2026-12-23T15:00:00Z")).prazo).toBe("2026-12-25");
  });
  it("exige título e aceita só link http(s)", () => {
    expect(() => validarCartaoKanban(novoRascunhoKanban(), "2026-12-22")).toThrow("título");
    expect(() => validarCartaoKanban({ ...novoRascunhoKanban(), titulo: "x", linkEmail: "javascript:alert(1)" }, "2026-12-22")).toThrow("link");
    expect(() => validarCartaoKanban({ ...novoRascunhoKanban(), titulo: "x", prazo: "2026-02-30" }, "2026-12-22")).toThrow("Prazo");
    const ok = validarCartaoKanban({ ...novoRascunhoKanban("concluido"), titulo: " Fatura ", linkEmail: " https://outlook.office.com/mail/1 " }, "2026-12-22");
    expect([ok.titulo, ok.linkEmail, ok.concluidoEm]).toEqual(["Fatura", "https://outlook.office.com/mail/1", "2026-12-22"]);
    expect(validarCartaoKanban({ ...novoRascunhoKanban(), titulo: "x", concluidoEm: "2026-12-01" }, "2026-12-22").concluidoEm).toBeNull();
  });
  it("filtra por responsável, prioridade, status e pesquisa sem acento", () => {
    const l = [c("a", { responsavel: "Dênis", prioridade: "alta", assunto: "Reunião ANS" }), c("bb", { responsavel: "Ana", status: "concluido" }), c("ccc", { responsavel: "Dênis", descricao: "contrato" })];
    expect(filtrarCartoesKanban(l, FILTRO_VAZIO).length).toBe(3);
    expect(filtrarCartoesKanban(l, { ...FILTRO_VAZIO, responsavel: "Dênis" }).map(x => x.id)).toEqual(["a", "ccc"]);
    expect(filtrarCartoesKanban(l, { ...FILTRO_VAZIO, prioridade: "alta" }).map(x => x.id)).toEqual(["a"]);
    expect(filtrarCartoesKanban(l, { ...FILTRO_VAZIO, status: "concluido" }).map(x => x.id)).toEqual(["bb"]);
    expect(filtrarCartoesKanban(l, { ...FILTRO_VAZIO, busca: "reuniao denis" }).map(x => x.id)).toEqual(["a"]);
    expect(responsaveisKanban(l)).toEqual(["Ana", "Dênis"]);
  });
  it("ordena a coluna por prioridade e prazo, e marca atraso só em demandas abertas", () => {
    const l = [c("a", { prioridade: "baixa" }), c("bb", { prioridade: "alta" }), c("ccc", { prioridade: "alta", prazo: "2026-12-20" })];
    expect(ordenarColunaKanban(l).map(x => x.id)).toEqual(["ccc", "bb", "a"]);
    expect(atrasadoKanban(l[2], "2026-12-22")).toBe(true);
    expect(atrasadoKanban(l[2], "2026-12-20")).toBe(false);
    expect(atrasadoKanban({ ...l[2], status: "concluido" }, "2026-12-22")).toBe(false);
  });
});

import { dataHoraBrKanban } from "./outlookKanban";
it("mostra a data e hora da importação no horário de Brasília", () => {
  expect(dataHoraBrKanban("2026-12-22T15:06:00Z")).toBe("22/12/2026 12:06");
});

  it("duplica o cartão copiando os campos editáveis sem carregar dados de importação", () => {
    const orig = c("a", { titulo: "Férias", remetente: "camila@bensaude.com.br", prioridade: "alta", status: "em_andamento", importadoEm: "2026-12-22T15:06:00Z", pastaOrigem: "Inbox" });
    const copia = duplicarCartaoKanban(orig, new Date("2026-12-23T15:00:00Z"));
    expect(copia).toEqual({
      titulo: "Férias", descricao: "", remetente: "camila@bensaude.com.br", assunto: "", recebidoEm: null,
      responsavel: "", prazo: "2026-12-25", prioridade: "alta", status: "ideia", linkEmail: null, concluidoEm: null,
    });
    expect("id" in copia || "importadoEm" in copia || "pastaOrigem" in copia).toBe(false);
    expect(orig.prazo).toBeNull();
  });

it("duplicar um concluído cria uma Ideia sem data de conclusão e preserva o original", () => {
 const original = c("feito", { status: "concluido", concluidoEm: "2026-12-23" });
 expect(duplicarCartaoKanban(original)).toMatchObject({ status: "ideia", concluidoEm: null });
 expect(original).toMatchObject({ status: "concluido", concluidoEm: "2026-12-23" });
});
