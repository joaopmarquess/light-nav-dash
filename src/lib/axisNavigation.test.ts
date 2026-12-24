import { describe, expect, it } from "vitest";
import { appsCelular, axisPermissionGroups, homeShortcutGroups, homeShortcuts, labItems, LAB_IDS, menuItems, SSPMJR_TELAS } from "./axisNavigation";
import { canAccess, type AxisAccess } from "./axisAccess";

describe("Home shortcut permissions", () => {
  const items = axisPermissionGroups.find(g => g.label === "Home")?.items ?? [];
  it.each([
    ["Desp. Assistencial", "Assistencial · Análise de Despesas Assistenciais"],
    ["Movimentação", "Carteira · Movimentação"],
    ["Área Geográfica", "Carteira · Área Geográfica"],
    ["Período", "Sinistralidade · Períodos"],
    ["Demonstrações", "Control · DRE Gerencial PE"],
    ["Proj. Uberaba", "Uberaba Timeline"],
    ["Proposta Uberaba", "Proj. Uberaba · Resultados Comerciais"],
    ["Labs", "Laboratory"],
    ["Estudo APB", "Estudo APB"],
    ["Gantt", "Gantt"],
    ["Evolução Produtos", "Evolução Produtos"],
    ["Painel", "Carteira · Painel"],
    ["Vidas", "Carteira · Bench Vidas"],
    ["Contábil", "Control · Bench C"],
  ])("%s grants only its existing destination", (label, destination) => {
    const item = items.find(i => i.label === label);
    expect(item?.id).toBe(destination);
    const access: AxisAccess = { status: "ok", role: "user", permissions: item ? [item.id] : [] };
    expect(canAccess(access, destination)).toBe(true);
    expect(canAccess(access, "Configurações")).toBe(false);
    expect(canAccess(access, "Carteira · Consulta")).toBe(false);
  });
  it("Home alone does not grant its shortcut destinations", () => {
    const access: AxisAccess = { status: "ok", role: "user", permissions: ["Home"] };
    expect(canAccess(access, "Home")).toBe(true);
    for (const item of items.filter(i => i.id !== "Home")) expect(canAccess(access, item.id)).toBe(false);
  });
});

describe("Remoção do menu Teste X", () => {
  it("não aparece nos menus, atalhos ou catálogo de permissões", () => {
    expect(menuItems.some(m => m.label === "Teste X")).toBe(false);
    expect(homeShortcuts.some(s => s.destination === "Teste X")).toBe(false);
    expect(axisPermissionGroups.some(g => g.label === "Teste X" || g.items.some(i => i.id === "Teste X"))).toBe(false);
  });
});

describe("Estudo APB antigo", () => {
  it("preserva o destino antigo sem menu ou atalho independente", () => {
    expect(labItems.some(i => i.label === "Proposta APB")).toBe(false);
    expect(homeShortcuts.some(i => i.destination === "Proposta APB")).toBe(false);
    expect(LAB_IDS.has("Proposta APB")).toBe(true);
    expect(axisPermissionGroups.find(g => g.label === "Labs")?.items.some(i => i.id === "Proposta APB")).toBe(true);
  });
});

describe("Slides no celular", () => {
  it("usa o mesmo destino do Control e aparece apenas com o acesso existente", () => {
    expect(appsCelular.find(a => a.label === "Slides do Control")?.id).toBe("Control · Dashboards");
    const semAcesso: AxisAccess = { status: "ok", role: "user", permissions: ["Home"] };
    const comAcesso: AxisAccess = { status: "ok", role: "user", permissions: ["Control · Dashboards"] };
    expect(appsCelular.filter(a => canAccess(semAcesso, a.id)).some(a => a.id === "Control · Dashboards")).toBe(false);
    expect(appsCelular.filter(a => canAccess(comAcesso, a.id)).some(a => a.id === "Control · Dashboards")).toBe(true);
  });
});

describe("Bench Vidas permission", () => {
  it("opens the mobile Bench Vidas only with its existing permission", () => {
    const id = "Carteira · Bench Vidas";
    expect(appsCelular.some(a => a.id === id)).toBe(true);
    const allowed: AxisAccess = { status: "ok", role: "user", permissions: [id] };
    const denied: AxisAccess = { status: "ok", role: "user", permissions: ["Home", "Control · Bench C"] };
    expect(appsCelular.filter(a => canAccess(allowed, a.id)).map(a => a.id)).toEqual([id]);
    expect(appsCelular.filter(a => canAccess(denied, a.id)).some(a => a.id === id)).toBe(false);
  });
  it("provides a dedicated Bench permission without granting other submenus", () => {
    const items = axisPermissionGroups.find(g => g.label === "Bench")?.items ?? [];
    expect(items.find(i => i.label === "Vidas")?.id).toBe("Carteira · Bench Vidas");
    const access: AxisAccess = { status: "ok", role: "user", permissions: ["Carteira · Bench Vidas"] };
    expect(canAccess(access, "Carteira · Bench Vidas")).toBe(true);
    expect(canAccess(access, "Carteira · Movimentação")).toBe(false);
  });
});
describe("Sinistralidade submenus", () => {
  const items = axisPermissionGroups.find(g => g.label === "Sinistralidade")?.items ?? [];
  it("lists only Períodos and Evolução Produtos", () => {
    expect(items.map(i => i.label)).toEqual(["Períodos", "Evolução Produtos"]);
  });
  it("Evolução Produtos in Sinistralidade is its own permission, independent of the Home shortcut", () => {
    const access: AxisAccess = { status: "ok", role: "user", permissions: ["Sinistralidade · Evolução Produtos"] };
    expect(canAccess(access, "Sinistralidade · Evolução Produtos")).toBe(true);
    expect(canAccess(access, "Evolução Produtos")).toBe(false);
    expect(canAccess(access, "Sinistralidade · Períodos")).toBe(false);
  });
});

describe("Home shortcut groups", () => {
  it("groups shortcuts under their main menu in sidebar order, Laboratory last", () => {
    expect(homeShortcutGroups().map(g => [g.menu, g.items.map(i => i.label)])).toEqual([
      ["Control", ["Demonstrações"]],
      ["Carteira", ["Movimentação", "Área Geográfica", "Painel"]],
      ["Sinistralidade", ["Período", "Evolução Produtos"]],
      ["Assistencial", ["Desp. Assistencial"]],
      ["Bench", ["Vidas", "Contábil"]],
      ["Labs", ["Labs", "Proj. Uberaba", "Proposta Uberaba", "Estudo APB", "Simular Datas FM", "Facchini", "Gantt", "Imagem"]],
    ]);
  });
  it("omits a menu with no permitted shortcut", () => {
    const only = homeShortcuts.filter(s => s.menu === "Carteira");
    expect(homeShortcutGroups(only).map(g => g.menu)).toEqual(["Carteira"]);
  });
});

describe("Control › Orçamento submenu", () => {
  it("groups Orçamento 2026, Simulador 2027 and Orçamento 2027 under Orçamento, keeping their permission ids", () => {
    const control = menuItems.find(m => m.label === "Control");
    const grupo = (control?.children ?? []).filter(c => c.grupo === "Orçamento");
    expect(grupo.map(c => [c.label, c.id])).toEqual([
      ["Orçamento 2026", "Control · Orçamento Vigente"],
      ["Simulador 2027", "Control · Simulador"],
      ["Orçamento 2027", "Control · Slides Simulação"],
    ]);
    const items = axisPermissionGroups.find(g => g.label === "Control")?.items ?? [];
    expect(items.find(i => i.id === "Control · Simulador")?.label).toBe("Orçamento · Simulador 2027");
  });
});

describe("Control › Balanço", () => {
  it("usa permissão própria, sem liberar DRE ou outros menus", () => {
    const items = axisPermissionGroups.find(g => g.label === "Control")?.items ?? [];
    expect(items.some(i => i.id === "Control · Balanço")).toBe(true);
    const access: AxisAccess = { status: "ok", role: "user", permissions: ["Control · Balanço"] };
    expect(canAccess(access, "Control · Balanço")).toBe(true);
    expect(canAccess(access, "Control · DRE Gerencial PE")).toBe(false);
    expect(canAccess({ ...access, permissions: ["Control · DRE Gerencial PE"] }, "Control · Balanço")).toBe(false);
  });
});

describe("Financeiro menu", () => {
  it("sits right after Control with its own Inadimplência permission", () => {
    expect(menuItems.map(m => m.label).slice(0, 3)).toEqual(["Home", "Control", "Financeiro"]);
    const items = axisPermissionGroups.find(g => g.label === "Financeiro")?.items ?? [];
    expect(items).toEqual([{ id: "Financeiro · Inadimplência", label: "Inadimplência" }, { id: "Financeiro · Inadimplência Compara", label: "Inadimplência Compara" }, { id: "Financeiro · Fundos ANS", label: "Fundos ANS" }]);
    const access: AxisAccess = { status: "ok", role: "user", permissions: ["Financeiro · Inadimplência"] };
    expect(canAccess(access, "Financeiro · Inadimplência")).toBe(true);
    expect(canAccess(access, "Control · DRE Gerencial PE")).toBe(false);
  });
});

describe("Assistencial menu", () => {
  it("expõe a análise no menu principal com permissão própria sem liberar outras telas", () => {
    const id = "Assistencial · Análise de Despesas Assistenciais";
    const items = axisPermissionGroups.find(g => g.label === "Assistencial")?.items ?? [];
    expect(items.map(i => i.id)).toEqual([id]);
    expect(items.map(i => i.label)).toEqual(["Desp. Assistencial"]);
    // Tela única Imagem fica no Laboratory (16/12/2026), com o id antigo de permissão, e tem atalho na Home.
    const lab = axisPermissionGroups.find(g => g.label === "Labs")?.items ?? [];
    expect(lab.filter(i => i.id.startsWith("Assistencial")).map(i => [i.id, i.label])).toEqual([["Assistencial · Imagem Compara", "vAssistencial · Imagem"]]);
    expect(LAB_IDS.has("Assistencial · Imagem Compara")).toBe(true);
    expect(LAB_IDS.has("Assistencial · Imagem CSV")).toBe(false);
    expect(homeShortcuts.find(s => s.label === "Imagem")).toMatchObject({ destination: "Assistencial · Imagem Compara", menu: "Labs" });
    const access: AxisAccess = { status: "ok", role: "user", permissions: [id] };
    expect(canAccess(access, id)).toBe(true);
    expect(canAccess(access, "Assistencial · Imagem CSV")).toBe(false);
    expect(canAccess(access, "Consulta")).toBe(false);
    expect(canAccess(access, "Assistencial · Procedimentos de Imagem")).toBe(false);
    expect(canAccess(access, "Control · DRE Gerencial PE")).toBe(false);
  });
});

describe("Organização de Labs", () => {
  it("tem os menus Estudos (com SSPMJR), vAssistencial e Projetos (Uberaba e Gantt), com os ids de tela preservados", () => {
    expect(labItems.map(g => [g.label, g.children?.map(c => [c.grupo ?? null, c.label, c.id ?? c.label])])).toEqual([
      ["Estudos", [[null, "Estudo APB", "Estudo APB"], [null, "Simular Datas FM", "Simular Datas FM"], [null, "Facchini", "Facchini"], [null, "SSPMJR", "2518 Despesas"]]],
      ["vAssistencial", [[null, "Imagem", "Assistencial · Imagem Compara"]]],
      ["Projetos", [[null, "Proj. Uberaba", "Uberaba Timeline"], [null, "Gantt", "Gantt"], [null, "Sprints", "Outlook Control · Kanban"]]],
    ]);
  });
  it("não oferece Painel e Mapa de Uberaba como telas do menu (ficam dentro do Proj. Uberaba)", () => {
    expect(LAB_IDS.has("Uberaba")).toBe(false);
    expect(LAB_IDS.has("Uberaba Mapa")).toBe(false);
    expect(LAB_IDS.has("Uberaba Timeline")).toBe(true);
  });
  it("SSPMJR é um item só, com as quatro telas 2518 na barra horizontal e permissão própria de cada uma", () => {
    expect(labItems[0].children?.find(c => c.label === "SSPMJR")?.telas).toEqual(["2518 Despesas", "2518 Receitas", "2518 Declarações", "2518 Prestadores"]);
    for (const t of SSPMJR_TELAS) expect(LAB_IDS.has(t)).toBe(true);
    const lab = axisPermissionGroups.find(g => g.label === "Labs")?.items ?? [];
    expect(lab.filter(i => i.id.startsWith("2518")).map(i => i.label)).toEqual(["Estudos · SSPMJR · Despesas", "Estudos · SSPMJR · Receitas", "Estudos · SSPMJR · Declarações", "Estudos · SSPMJR · Prestadores"]);
    expect(labItems[0].children?.find(c => c.label === "SSPMJR")?.dica).toBe("Sindicato Servidores Públicos Municipais de Jales e Região");
  });
});

describe("Menus excluídos de Labs", () => {
  it("não oferece permissão nem tela para os menus retirados", () => {
    const ids = (axisPermissionGroups.find(g => g.label === "Labs")?.items ?? []).map(i => i.id);
    for (const id of ["Produtos Lancers", "B.I. Overview", "Painel Orçamento", "Control · Orçamento 2027", "Slides Simulador 2027", "Por Competência", "Consulta", "Relatório Plano Executor", "Premiação 4T 2026", "Administradoras", "Planos/Empresas", "Vendas", "APB"]) expect(ids).not.toContain(id);
    expect(ids).toEqual(expect.arrayContaining(["Estudo APB", "Simular Datas FM", "Facchini", "Gantt", "2518 Despesas", "2518 Receitas", "2518 Declarações", "2518 Prestadores", "Uberaba Timeline"]));
  });
});

describe("Modo celular", () => {
  it("lista Movimentação e Demonstrações", () => {
    expect(appsCelular.map(a => a.id)).toEqual(["Carteira · Movimentação", "Carteira · Área Geográfica", "Carteira · Painel", "Control · DRE Gerencial PE", "Control · Bench C", "Carteira · Bench Vidas", "Control · Orçamento Vigente", "Control · Dashboards", "Financeiro · Fundos ANS"]);
  });
});

describe("Plano de Contas no Control", () => {
  it("é submenu do Control com a permissão antiga e sai de Configurações", () => {
    const control = menuItems.find(m => m.label === "Control")?.children ?? [];
    expect(control.filter(c => c.id === "Control · Contas").map(c => c.label)).toEqual(["Plano de Contas"]);
    expect(control.some(c => c.id === "__cfg_control__")).toBe(false);
    expect(axisPermissionGroups.find(g => g.label === "Configurações")).toBeUndefined();
    expect(axisPermissionGroups.find(g => g.label === "Control")?.items).toContainEqual({ id: "Control · Contas", label: "Plano de Contas" });
  });
});

describe("Slides no cabeçalho", () => {
  it("sai do menu Control e mantém a permissão antiga", () => {
    const control = menuItems.find(m => m.label === "Control")?.children ?? [];
    expect(control.some(c => c.id === "Control · Dashboards")).toBe(false);
    expect(control.find(c => c.id === "Relatório · Controladoria")?.label).toBe("Relatório");
    expect(axisPermissionGroups.find(g => g.label === "Cabeçalho")?.items).toEqual([{ id: "Control · Dashboards", label: "Slides" }]);
  });
});
