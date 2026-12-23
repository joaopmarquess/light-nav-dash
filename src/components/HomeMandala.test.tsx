import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomeMandala from "./HomeMandala";

describe("Logo da mandala", () => {
  it("abre Home mesmo com um grupo de Labs selecionado", () => {
    const onHome = vi.fn();
    render(<HomeMandala grupos={[{ menu: "Projetos", items: [] }]} recentes={[]} abrir={vi.fn()} somenteLabs onHome={onHome} />);
    fireEvent.click(screen.getByRole("button", { name: "Projetos" }));
    fireEvent.click(screen.getByRole("button", { name: "AXIS — abrir Home" }));
    expect(onHome).toHaveBeenCalledTimes(1);
  });
});