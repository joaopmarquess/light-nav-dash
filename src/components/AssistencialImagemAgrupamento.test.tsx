import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AssistencialImagemAgrupamento from "./AssistencialImagemAgrupamento";
import { acumuladorAgrupamentoImagem } from "@/lib/procedimentosImagemAgrupamento";

describe("Grid agrupamento de procedimentos", () => {
  it("abre os quatro níveis sem reconsultar e recolhe o ramo preservando o total", () => {
    const valores = Array(16).fill("");
    [7, 6, 10, 4].forEach((i, n) => valores[i] = ["Jales", "Executor A", "Cidade S", "Cidade B"][n]);
    const a = acumuladorAgrupamentoImagem(); a.adicionar([{ id: 1, semCadastro: false, valorEvento: 123.45, valores }]);
    render(<AssistencialImagemAgrupamento {...a.resultado()} />);
    expect(screen.getByRole("table", { name: "Grid agrupamento de procedimentos" })).toBeInTheDocument();
    expect(screen.queryByText("2 · Nome do Executor")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expandir Cidade do Executor: Jales" }));
    expect(screen.getByText("2 · Nome do Executor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expandir Nome do Executor: Executor A" }));
    fireEvent.click(screen.getByRole("button", { name: "Expandir Cidade do Solicitante: Cidade S" }));
    expect(screen.getByText("4 · Cidade do Beneficiário")).toBeInTheDocument();
    expect(screen.getByText("Cidade B")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recolher Cidade do Executor: Jales" }));
    expect(screen.queryByText("Cidade B")).not.toBeInTheDocument();
    expect(screen.getByText("Total do período")).toBeInTheDocument();
  });
  it("mostra ausência de valor sem apresentar R$ zero como soma conhecida", () => {
    const valores = Array(16).fill("Não informado");
    const a = acumuladorAgrupamentoImagem(); a.adicionar([{ id: 1, semCadastro: true, valorEvento: null, valores }]);
    const { container } = render(<AssistencialImagemAgrupamento {...a.resultado()} />);
    expect(screen.getByText("1 eventos sem valor informado; a soma considera somente valores disponíveis.")).toBeInTheDocument();
    expect(container.querySelector("tfoot")?.textContent).toContain("Não informado");
    expect(container.querySelector("tfoot")?.textContent).not.toContain("R$");
  });
});