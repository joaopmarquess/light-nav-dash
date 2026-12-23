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
  it("só mostra a seleção após duplo clique em um cartão", () => {
    montar();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Todos" })).toBeNull();
    fireEvent.click(screen.getByRole("article", { name: "Primeira" }));
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.doubleClick(screen.getByText("Primeira", { exact: true }));
    expect(screen.getByRole("checkbox", { name: "Selecionar demanda: Primeira" })).toBeChecked();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.queryByRole("textbox", { name: "Pesquisar demandas" })).toBeNull();
    expect(screen.getByRole("button", { name: "Todos" })).toBeInTheDocument();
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
    expect(screen.getByText("0 selecionados")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(screen.getByText("2 selecionados")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.getByRole("textbox", { name: "Pesquisar demandas" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});