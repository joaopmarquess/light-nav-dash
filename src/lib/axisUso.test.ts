import { describe, expect, it } from "vitest";
import { formatarUltimoAcesso, ordenarUso, periodoPadraoUso, rotuloTelaUso } from "./axisUso";

describe("Utilização do AXIS", () => {
  it("mostra o último acesso no horário de Brasília e 'Sem registro' quando não há", () => {
    expect(formatarUltimoAcesso("2026-12-17T14:08:00Z")).toBe("17/12/2026 11:08");
    expect(formatarUltimoAcesso("2026-12-18T01:30:00Z")).toBe("17/12/2026 22:30");
    expect(formatarUltimoAcesso(null)).toBe("Sem registro");
  });
  it("abre com os últimos 30 dias terminando hoje", () => {
    expect(periodoPadraoUso(new Date("2026-12-17T14:00:00Z"))).toEqual({ de: "2026-11-18", ate: "2026-12-17" });
  });
  it("ordena por telas abertas e, no empate, pelo acesso mais recente", () => {
    const l = ordenarUso([{ id: "a", aberturas: 2, ultimo_acesso: "2026-12-01T00:00:00Z" }, { id: "b", aberturas: 9, ultimo_acesso: null }, { id: "c", aberturas: 2, ultimo_acesso: "2026-12-10T00:00:00Z" }]);
    expect(l.map(x => x.id)).toEqual(["b", "c", "a"]);
  });
  it("nomeia a tela pelo menu e submenu das permissões", () => {
    const grupos = [{ label: "Home", items: [{ id: "Home", label: "Home" }, { id: "Carteira · Painel", label: "Painel" }] }, { label: "Carteira", items: [{ id: "Carteira · Painel", label: "Painel" }] }];
    expect(rotuloTelaUso("Carteira · Painel", grupos)).toBe("Carteira › Painel");
    expect(rotuloTelaUso("Home", grupos)).toBe("Home");
    expect(rotuloTelaUso("Configurações", grupos)).toBe("Configurações");
  });
});
