import { describe, expect, it } from "vitest";
import { competenciaDe, competenciasEntre } from "./contasReceberDados";
describe("competências", () => {
  it("lista e desloca meses", () => {
    expect(competenciasEntre("202611", "202602")).toEqual([]);
    expect(competenciasEntre("202611", "202702")).toEqual(["202611", "202612", "202701", "202702"]);
    expect(competenciaDe("2026-12-01", -1)).toBe("202611");
  });
});
