import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import OutlookKanban from "./OutlookKanban";
import { novoRascunhoKanban } from "@/lib/outlookKanban";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "dono" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: vi.fn(() => { throw new Error("Não deve consultar nem gravar neste teste"); }) } }));
afterEach(() => { cleanup(); vi.useRealTimers(); });

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["outlook-kanban", "dono"], ["Primeira", "Segunda"].map(id => ({ ...novoRascunhoKanban(), id, titulo: id, criadoEm: "2026-12-23T09:00:00Z" })));
  render(<QueryClientProvider client={client}><OutlookKanban /></QueryClientProvider>);
}

describe("Modo de seleção do Kanban", () => {
  it("abre somente o cartão solicitado pela Home e não reabre após cancelar", () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    client.setQueryData(["outlook-kanban", "dono"], ["a", "b"].map(id => ({ ...novoRascunhoKanban(), id, titulo: `Demanda ${id}`, criadoEm: "2026-12-23" })));
    const consumido = vi.fn();
    const view = render(<QueryClientProvider client={client}><OutlookKanban cartaoInicial="b" onCartaoConsumido={consumido} /></QueryClientProvider>);
    expect(screen.getByRole("dialog", { name: "Editar demanda" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Título da demanda" })).toHaveValue("Demanda b");
    expect(consumido).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /^Cancelar$/ }));
    view.rerender(<QueryClientProvider client={client}><OutlookKanban cartaoInicial="b" onCartaoConsumido={consumido} /></QueryClientProvider>);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("botão direito só cancela seleção e restaura os filtros", () => {
    montar();
    const card = screen.getByRole("article", { name: "Primeira" });
    expect(fireEvent.contextMenu(card)).toBe(false);
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.doubleClick(card);
    expect(screen.getByText("1 selecionados")).toBeInTheDocument();
    expect(fireEvent.contextMenu(screen.getByRole("article", { name: "Segunda" }))).toBe(false);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Pesquisar demandas" })).toBeInTheDocument();
  });
  it("os cliques anteriores ao duplo clique não abrem edição", () => {
    vi.useFakeTimers();
    montar();
    const card = screen.getByRole("article", { name: "Primeira" });
    fireEvent.click(card, { detail: 1 });
    act(() => { vi.advanceTimersByTime(100); });
    fireEvent.click(card, { detail: 2 });
    fireEvent.doubleClick(card);
    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Primeira" })).toBeChecked();
  });
  it("mostra duplicar e excluir só no modo de seleção, inclusive nos cartões não selecionados", () => {
    montar();
    expect(screen.queryByRole("button", { name: "Duplicar demanda" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir demanda" })).toBeNull();
    fireEvent.doubleClick(screen.getByRole("article", { name: "Primeira" }));
    expect(screen.getAllByRole("button", { name: "Duplicar demanda" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Excluir demanda" })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.queryByRole("button", { name: "Duplicar demanda" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir demanda" })).toBeNull();
  });

  it("mostra a seleção com duplo clique sem abrir edição", () => {
    montar();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Todos" })).toBeNull();
    fireEvent.doubleClick(screen.getByText("Primeira", { exact: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Primeira" })).toBeChecked();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.queryByRole("textbox", { name: "Pesquisar demandas" })).toBeNull();
    expect(screen.getByRole("button", { name: "Todos" })).toBeInTheDocument();
  });

  it("um clique abre edição sem ativar seleção nem mostrar ícone de editar", () => {
    montar();
    expect(screen.queryByRole("button", { name: "Editar demanda" })).toBeNull();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("article", { name: "Primeira" }));
    act(() => { vi.advanceTimersByTime(350); });
    expect(screen.getByRole("dialog", { name: "Editar demanda" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Título da demanda" })).toHaveValue("Primeira");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("Todos seleciona somente o bucket do cartão que ativou a seleção", () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    client.setQueryData(["outlook-kanban", "dono"], [
      { ...novoRascunhoKanban("a_fazer"), id: "a", titulo: "Pendente", criadoEm: "2026-12-23" },
      { ...novoRascunhoKanban("concluido"), id: "b", titulo: "Finalizada", criadoEm: "2026-12-23" },
    ]);
    render(<QueryClientProvider client={client}><OutlookKanban /></QueryClientProvider>);
    fireEvent.doubleClick(screen.getByRole("article", { name: "Pendente" }));
    fireEvent.click(screen.getByRole("button", { name: /^Todos$/ }));
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Pendente" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Finalizada" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Finalizada" })).toBeDisabled();
    expect(screen.getByText("1 selecionados")).toBeInTheDocument();
  });

  it("X limpa todas as seleções e restaura a pesquisa original", () => {
    montar();
    fireEvent.change(screen.getByRole("textbox", { name: "Pesquisar demandas" }), { target: { value: "Primeira" } });
    fireEvent.doubleClick(screen.getByRole("article", { name: "Primeira" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.getByRole("textbox", { name: "Pesquisar demandas" })).toHaveValue("Primeira");
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.doubleClick(screen.getByRole("article", { name: "Primeira" }));
    expect(screen.getByText("1 selecionados")).toBeInTheDocument();
  });

  it("mantém o modo com zero selecionados até cancelar e permite selecionar todos", () => {
    montar();
    fireEvent.doubleClick(screen.getByRole("article", { name: "Primeira" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar demanda: Primeira" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("0 selecionados")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(screen.getByText("2 selecionados")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.getByRole("textbox", { name: "Pesquisar demandas" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
it("nova demanda inicia em Ideia e não oferece criar direto nas outras colunas", () => {
 montar();
 expect(screen.queryByRole("button", { name: /^Nova demanda em A Fazer$/ })).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: /^Nova demanda$/ }));
 expect(screen.getByRole("combobox", { name: /^Status$/ })).toHaveTextContent("Ideia");
 expect(screen.getByRole("combobox", { name: /^Status$/ })).toBeDisabled();
});

it("nova demanda já vem com prazo na sexta-feira padrão em Brasília e permite edição manual", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-25T15:00:00Z")); // sexta em Brasília -> próxima sexta 2027-01-01
  montar();
  fireEvent.click(screen.getByRole("button", { name: /^Nova demanda$/ }));
  const prazo = screen.getByLabelText("Prazo de conclusão");
  expect(prazo).toHaveValue("2027-01-01");
  fireEvent.change(prazo, { target: { value: "2027-01-12" } });
  expect(prazo).toHaveValue("2027-01-12");
});
