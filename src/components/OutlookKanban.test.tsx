import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import OutlookKanban from "./OutlookKanban";
import { novoRascunhoKanban } from "@/lib/outlookKanban";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "dono" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: vi.fn(() => { throw new Error("Não deve consultar nem gravar neste teste"); }) } }));
afterEach(cleanup);

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["outlook-kanban", "dono"], ["Primeira", "Segunda"].map(id => ({ ...novoRascunhoKanban(), id, titulo: id, criadoEm: "2026-12-23T09:00:00Z" })));
  render(<QueryClientProvider client={client}><OutlookKanban /></QueryClientProvider>);
}

describe("Modo de seleção do Kanban", () => {
  it("mostra duplicar e excluir só no modo de seleção, inclusive nos cartões não selecionados", () => {
    montar();
    expect(screen.queryByRole("button", { name: "Duplicar demanda" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir demanda" })).toBeNull();
    fireEvent.contextMenu(screen.getByRole("article", { name: "Primeira" }));
    expect(screen.getAllByRole("button", { name: "Duplicar demanda" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Excluir demanda" })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.queryByRole("button", { name: "Duplicar demanda" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir demanda" })).toBeNull();
  });

  it("mostra a seleção com botão direito em um cartão e impede o menu do navegador", () => {
    montar();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Todos" })).toBeNull();
    expect(fireEvent.contextMenu(screen.getByText("Primeira", { exact: true }))).toBe(false);
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Primeira" })).toBeChecked();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.queryByRole("textbox", { name: "Pesquisar demandas" })).toBeNull();
    expect(screen.getByRole("button", { name: "Todos" })).toBeInTheDocument();
  });

  it("um clique abre edição sem ativar seleção nem mostrar ícone de editar", () => {
    montar();
    expect(screen.queryByRole("button", { name: "Editar demanda" })).toBeNull();
    fireEvent.click(screen.getByRole("article", { name: "Primeira" }));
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
    fireEvent.contextMenu(screen.getByRole("article", { name: "Pendente" }));
    fireEvent.click(screen.getByRole("button", { name: /^Todos$/ }));
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Pendente" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Finalizada" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Finalizada" })).toBeDisabled();
    expect(screen.getByText("1 selecionados")).toBeInTheDocument();
  });

  it("X limpa todas as seleções e restaura a pesquisa original", () => {
    montar();
    fireEvent.change(screen.getByRole("textbox", { name: "Pesquisar demandas" }), { target: { value: "Primeira" } });
    fireEvent.contextMenu(screen.getByRole("article", { name: "Primeira" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.getByRole("textbox", { name: "Pesquisar demandas" })).toHaveValue("Primeira");
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.contextMenu(screen.getByRole("article", { name: "Primeira" }));
    expect(screen.getByText("1 selecionados")).toBeInTheDocument();
  });

  it("mantém o modo com zero selecionados até cancelar e permite selecionar todos", () => {
    montar();
    fireEvent.contextMenu(screen.getByRole("article", { name: "Primeira" }));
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
