import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import OutlookKanban from "./OutlookKanban";
import HomeKanbanFavoritos from "./HomeKanbanFavoritos";
import { novoRascunhoKanban } from "@/lib/outlookKanban";

const mocks = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "dono" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
afterEach(cleanup);

it("favorita e desfavorita sem abrir edição e atualiza a lista da Home", async () => {
  const row = { id: "a", criado_em: "2026-12-23", titulo: "Sprint", descricao: "", remetente: "", assunto: "", recebido_em: null, responsavel: "", prazo: "2026-12-25", prioridade: "media", status: "ideia", link_email: null, concluido_em: null, favorito: false };
  const q = { update: vi.fn((patch: object) => { Object.assign(row, patch); return q; }), eq: vi.fn(), select: vi.fn(), single: vi.fn(async () => ({ data: { ...row }, error: null })) };
  q.eq.mockReturnValue(q); q.select.mockReturnValue(q); mocks.from.mockReturnValue(q);
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["outlook-kanban", "dono"], [{ ...novoRascunhoKanban(), id: "a", titulo: "Sprint", criadoEm: "2026-12-23", favorito: false }]);
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const view = render(<QueryClientProvider client={client}><OutlookKanban /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Favoritar Sprint: Sprint" }));
  await screen.findByRole("button", { name: "Remover dos favoritos: Sprint" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(q.update).toHaveBeenLastCalledWith({ favorito: true });
  expect(q.eq).toHaveBeenCalledWith("criado_por", "dono");
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["outlook-kanban-favoritos", "dono"] });

  client.setQueryData(["outlook-kanban-favoritos", "dono"], [{ ...row }]);
  const onAbrir = vi.fn();
  const onAbrirSprints = vi.fn();
  view.rerender(<QueryClientProvider client={client}><HomeKanbanFavoritos onAbrir={onAbrir} onAbrirSprints={onAbrirSprints} /></QueryClientProvider>);
  expect(screen.getByRole("article", { name: "Sprint" })).toBeInTheDocument();
  expect(screen.getByText("Prazo de conclusão: 25/12/2026")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Abrir Sprint: Sprint" }));
  expect(onAbrir).toHaveBeenCalledWith("a");
  fireEvent.click(screen.getByRole("button", { name: /^Abrir Sprints$/ }));
  expect(onAbrirSprints).toHaveBeenCalledTimes(1);
  expect(onAbrir).toHaveBeenCalledTimes(1);

  view.rerender(<QueryClientProvider client={client}><OutlookKanban /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Remover dos favoritos: Sprint" }));
  await screen.findByRole("button", { name: "Favoritar Sprint: Sprint" });
  await waitFor(() => expect(q.update).toHaveBeenLastCalledWith({ favorito: false }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(row.prazo).toBe("2026-12-25");
});

it("mostra o envelope apenas quando há e-mail original, separado do botão de abrir Sprint", () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["outlook-kanban-favoritos", "dono"], [
    { id: "a", titulo: "Com e-mail", prazo: null, concluido_em: null, status: "ideia", link_email: "https://outlook.office.com/mail/deeplink/read/original" },
    { id: "b", titulo: "Sem e-mail", prazo: null, concluido_em: null, status: "ideia", link_email: null },
  ]);
  const onAbrir = vi.fn();
  render(<QueryClientProvider client={client}><HomeKanbanFavoritos onAbrir={onAbrir} /></QueryClientProvider>);
  const link = screen.getByRole("link", { name: "Abrir o e-mail original" });
  expect(link).toHaveAttribute("href", "https://outlook.office.com/mail/deeplink/read/original");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link.closest("button")).toBeNull();
  expect(screen.getAllByRole("link")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Abrir Sprint: Com e-mail" }));
  expect(onAbrir).toHaveBeenCalledWith("a");
});
