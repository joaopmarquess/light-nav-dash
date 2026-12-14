import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AssistencialProcedimentosImagem from "./AssistencialProcedimentosImagem";

const mocks = vi.hoisted(() => ({ pagina: vi.fn(), agrupamento: vi.fn() }));
vi.mock("@/lib/procedimentosImagemCarga", () => ({ carregarPaginaImagem: mocks.pagina, carregarAgrupamentoImagem: mocks.agrupamento, ultimaBaseImagem: async () => 202609 }));
describe("Período do grid agrupado", () => {
  beforeEach(() => {
    mocks.pagina.mockReset().mockResolvedValue({ linhas: [], proxima: true });
    mocks.agrupamento.mockReset().mockResolvedValue({ grupos: [], total: 0, eventos: 0, semValor: 0 });
  });
  it("volta à página inicial do novo período depois de gerar agrupamento", async () => {
    render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AssistencialProcedimentosImagem /></QueryClientProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /^Buscar$/ }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Próxima$/ })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: /^Próxima$/ }));
    await waitFor(() => expect(mocks.pagina).toHaveBeenCalledWith("2025-10", "2026-09", 1, expect.anything()));
    fireEvent.change(screen.getByLabelText("Base De"), { target: { value: "2026-05" } });
    fireEvent.change(screen.getByLabelText("Base Até"), { target: { value: "2026-05" } });
    fireEvent.click(screen.getByRole("button", { name: /^Gerar grid agrupamento$/ }));
    await screen.findByRole("table", { name: "Grid agrupamento de procedimentos" });
    fireEvent.click(screen.getByRole("button", { name: /^Voltar ao grid de eventos$/ }));
    await waitFor(() => expect(mocks.pagina).toHaveBeenCalledWith("2026-05", "2026-05", 0, expect.anything()));
    expect(screen.getByText("Página 1", { exact: true })).toBeInTheDocument();
  });
  it("não apresenta total parcial em falha e permite tentar gerar novamente", async () => {
    mocks.agrupamento.mockRejectedValueOnce(new Error("Falha na fonte"));
    render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AssistencialProcedimentosImagem /></QueryClientProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /^Gerar grid agrupamento$/ }));
    await screen.findByRole("alert");
    expect(screen.queryByText("Total do período")).not.toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Grid agrupamento de procedimentos" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Tentar de novo$/ }));
    await screen.findByRole("table", { name: "Grid agrupamento de procedimentos" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});