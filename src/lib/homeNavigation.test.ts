import { describe, expect, it } from "vitest";
import { homeSubmenus, labsHomeGroups, nextFavoriteSubmenus, reorderFavoriteSubmenus, nextRecentSubmenus, recentSubmenus } from "./homeNavigation";
import { IMAGEM_ID, homeShortcutGroups, menuItems } from "./axisNavigation";

describe("Todos os submenus na Home", () => {
  it("inclui cada submenu dos menus principais uma única vez", () => {
    const grupos = homeShortcutGroups(homeSubmenus()).filter(g => g.menu !== "Labs");
    for (const menu of menuItems) {
      for (const submenu of menu.children ?? []) {
        expect(grupos.find(g => g.menu === menu.label)?.items.filter(s => s.destination === (submenu.id ?? submenu.label))).toHaveLength(1);
      }
    }
    expect(grupos.find(g => g.menu === "Financeiro")?.items.map(s => s.label)).toEqual(["Inadimplência", "Inadimplência Compara", "Fundos ANS"]);
  });
  it("mantém apenas os destinos autorizados", () => {
    const grupos = homeShortcutGroups(homeSubmenus().filter(s => s.destination === "Control · Balanço"));
    expect(grupos.flatMap(g => g.items.map(s => s.destination))).toEqual(["Control · Balanço"]);
  });
});

describe("Labs separado na Home", () => {
  it("inclui todos os submenus de Labs, sem destinos dos menus principais ou a capa", () => {
    const ids = labsHomeGroups(() => true).flatMap(g => g.items.map(s => s.destination));
    expect(ids).toContain(IMAGEM_ID);
    expect(ids).toContain("Gantt");
    expect(ids).toContain("2518 Despesas");
    for (const id of ["APB Faturas", "Produtos Lancers", "B.I. Overview", "Painel Orçamento", "Slides Simulador 2027", "Por Competência", "Consulta", "Relatório Plano Executor", "Premiação 4T 2026", "Planos/Empresas", "Vendas"]) expect(ids).not.toContain(id);
    expect(ids).not.toContain("Laboratory");
    expect(ids).not.toContain("Carteira · Painel");
    expect(homeShortcutGroups().filter(g => g.menu !== "Labs").flatMap(g => g.items).some(s => s.destination === IMAGEM_ID)).toBe(false);
  });
  it("organiza Labs em Estudos (com SSPMJR), vAssistencial e Projetos", () => {
    expect(labsHomeGroups(() => true).map(g => [g.menu, g.items.map(s => s.label)])).toEqual([
      ["Estudos", ["Estudo APB", "Simular Datas FM", "Facchini", "SSPMJR"]],
      ["vAssistencial", ["Imagem"]],
      ["Projetos", ["Proj. Uberaba", "Proposta Uberaba", "Gantt", "Sprints"]],
    ]);
  });
  it("SSPMJR abre a primeira tela 2518 liberada", () => {
    expect(labsHomeGroups(id => id === "2518 Receitas").flatMap(g => g.items.map(s => [s.label, s.destination]))).toEqual([["SSPMJR", "2518 Receitas"]]);
  });
  it("não exibe submenus sem permissão", () => {
    expect(labsHomeGroups(id => id === IMAGEM_ID).flatMap(g => g.items.map(s => s.destination))).toEqual([IMAGEM_ID]);
  });
});
describe("Recente", () => {
  it("mantém no máximo cinco submenus distintos, incluindo Labs, por último acesso", () => {
    const ids = ["Carteira · Painel", "Gantt", "Control · Balanço", "Facchini", "Carteira · Consulta", "Carteira · Entradas"].reduce((r, id) => nextRecentSubmenus(r, id), [] as string[]);
    expect(ids).toEqual(["Carteira · Entradas", "Carteira · Consulta", "Facchini", "Control · Balanço", "Gantt"]);
    expect(nextRecentSubmenus(ids, "Gantt")).toEqual(["Gantt", "Carteira · Entradas", "Carteira · Consulta", "Facchini", "Control · Balanço"]);
  });
  it("não registra Home, capa Labs nem configurações", () => {
    const ids = ["Gantt"];
    for (const id of ["Home", "Laboratory", "Configurações"]) expect(nextRecentSubmenus(ids, id)).toEqual(ids);
  });
  it("resolve acessos da barra lateral que não eram atalhos da Home e filtra permissões", () => {
    const ids = ["Control · Balanço", IMAGEM_ID, "Carteira · Consulta", "Gantt"];
    expect(recentSubmenus(ids, id => id !== "Carteira · Consulta").map(s => s.label)).toEqual(["Balanço", "Imagem", "Gantt"]);
    expect(homeSubmenus().filter(s => s.destination === "Control · DRE Gerencial PE")).toHaveLength(1);
  });
});

describe("Favoritos por destino", () => {
  it("move favoritos horizontalmente nos dois sentidos sem adicionar ou remover destinos", () => {
    const ids = ["a", "b", "c", "d", "e"];
    expect(reorderFavoriteSubmenus(ids, "a", "d")).toEqual(["b", "c", "d", "a", "e"]);
    expect(reorderFavoriteSubmenus(ids, "e", "b")).toEqual(["a", "e", "b", "c", "d"]);
    expect(reorderFavoriteSubmenus(ids, "novo", "a")).toEqual(ids);
    expect(reorderFavoriteSubmenus(ids, "a", "novo")).toEqual(ids);
    expect(reorderFavoriteSubmenus(ids, "a", "a")).toEqual(ids);
    expect(ids).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("limita a cinco favoritos e permite remover para escolher outro", () => {
    const ids = ["a", "b", "c", "d", "e"];
    expect(nextFavoriteSubmenus(ids, "f")).toEqual(ids);
    expect(nextFavoriteSubmenus(nextFavoriteSubmenus(ids, "c"), "f")).toEqual(["a", "b", "d", "e", "f"]);
    expect(nextFavoriteSubmenus([], "a")).toEqual(["a"]);
  });
  it("migra os atalhos antigos e mantém novos submenus sem confundir rótulos repetidos", async () => {
    const { migrateFavoriteDestinations } = await import("./homeNavigation");
    expect(migrateFavoriteDestinations(["Gantt", "Demonstrações", "Laboratory", "Carteira · Painel", "2518 Despesas"])).toEqual(["Gantt", "Control · DRE Gerencial PE", "Laboratory", "Carteira · Painel", "2518 Despesas"]);
    expect(migrateFavoriteDestinations(["Carteira · Painel", "Painel"], true)).toEqual(["Carteira · Painel"]);
  });
});
