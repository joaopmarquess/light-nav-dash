import { describe, expect, it } from "vitest";
import { dataVidasFacchini, periodoFacchini, PERIODO_PADRAO_FACCHINI } from "./periodo";

describe("período Facchini", () => {
  it("mantém o padrão informado de 10/2025 a 09/2026", () => {
    expect(periodoFacchini("10/2025", "09/2026")).toEqual(PERIODO_PADRAO_FACCHINI);
  });
  it("interpreta MM/AAAA e permite consultar somente um mês", () => {
    expect(periodoFacchini("04/2026", "04/2026")).toEqual({ de: 202604, ate: 202604, label: "04/2026 a 04/2026" });
  });
  it("rejeita períodos invertidos", () => {
    expect(() => periodoFacchini("09/2026", "10/2025")).toThrow("De deve ser anterior ou igual a Até.");
  });
  it("rejeita meses inválidos e outros formatos", () => {
    for (const de of ["13/2026", "00/2026", "2026-09", "9/2026", ""]) {
      expect(() => periodoFacchini(de, "09/2026")).toThrow("MM/AAAA");
    }
  });
  it("não permite incluir competência posterior ao último mês fechado", () => {
    expect(() => periodoFacchini("10/2025", "10/2026", 202609)).toThrow("09/2026");
    expect(periodoFacchini("10/2025", "09/2026", 202609).ate).toBe(202609);
  });
  it("Hoje utiliza hoje independentemente do período histórico", () => {
    expect(dataVidasFacchini("hoje", 202609, "2026-12-09")).toBe("2026-12-09");
  });
  it("No Período utiliza o último dia de Até inclusive", () => {
    expect(dataVidasFacchini("periodo", 202609, "2026-12-09")).toBe("2026-09-30");
    expect(dataVidasFacchini("periodo", 202402, "2026-12-09")).toBe("2024-02-29");
  });
});