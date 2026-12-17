import { describe, expect, it } from "vitest";
import { menuItems, labItems, LAB_IDS, PLANO_CONTAS_ID, SLIDES_ID } from "./axisNavigation";
import { FONTES_DADOS, FONTES_NA_TELA, TELAS_SEM_FONTE, ORIGEM_EXTERNA, fontesDaTela } from "./fontesDados";

describe("fontes de dados das telas", () => {
  it("toda tela dos menus e submenus informa suas fontes", () => {
    const ids = [...menuItems, ...labItems].flatMap(m => m.children ? m.children.flatMap(c => c.telas ?? [c.id ?? c.label]) : [m.id ?? m.label]);
    const todas = new Set([...ids, ...LAB_IDS, PLANO_CONTAS_ID, SLIDES_ID]);
    const faltando = [...todas].filter(id => !TELAS_SEM_FONTE.has(id) && !FONTES_NA_TELA.has(id) && !FONTES_DADOS[id]?.length);
    expect(faltando).toEqual([]);
  });
  it("agrupa por origem e mostra as tabelas public", () => {
    const g = fontesDaTela("Carteira · Painel");
    expect(g).toHaveLength(1);
    expect(g[0].origem).toBe(ORIGEM_EXTERNA);
    expect(g[0].fontes.map(f => f.nome)).toEqual(["public.beneficiarios", "public.view_ecarteira", "public.view_eard_mensal"]);
  });
  it("não repete o indicador nas telas do Bench nem na Home", () => {
    expect(fontesDaTela("Home")).toEqual([]);
    expect(FONTES_DADOS["Control · Bench C"]).toBeUndefined();
  });
});
