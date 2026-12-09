import { describe, expect, it } from "vitest";
import { atualizarGantts, chaveGantt, excluirGantt, fimAcaoGantt, graficoGantt, gravarGantt, lerGantts, validarGantt, type CronogramaGantt } from "./gantt";
const gantt: CronogramaGantt = { id: "g1", nome: "Implantação", atualizadoEm: "2026-12-09T17:43:00Z", acoes: [{ id: "a1", acao: "Contrato", responsavel: "Dênis", inicio: "2026-12-09", prazo: 3, grupo: "Formalização" }] };
describe("Gantt", () => {
  it("conta dias corridos incluindo o dia inicial", () => {
    expect(fimAcaoGantt("2026-12-09", 1)).toBe("2026-12-09");
    expect(fimAcaoGantt("2026-12-09", 3)).toBe("2026-12-11");
    expect(fimAcaoGantt("2026-12-31", 2)).toBe("2027-01-01");
  });
  it("rejeita datas inexistentes e prazos inválidos", () => {
    expect(() => fimAcaoGantt("2026-02-30", 2)).toThrow();
    for (const n of [0, -1, 1.5, NaN]) expect(() => fimAcaoGantt("2026-12-09", n)).toThrow();
  });
  it("exige os cinco campos e pelo menos uma ação para salvar", () => {
    expect(() => validarGantt({ ...gantt, acoes: [] })).toThrow();
    for (const campo of ["acao", "responsavel", "inicio", "grupo"] as const) expect(() => validarGantt({ ...gantt, acoes: [{ ...gantt.acoes[0], [campo]: "" }] })).toThrow();
  });
  it("agrupa ações e usa início mínimo e final máximo", () => {
    const g = graficoGantt([...gantt.acoes, { ...gantt.acoes[0], id: "a2", inicio: "2026-12-11", prazo: 4 }, { ...gantt.acoes[0], id: "a3", grupo: "Operação", inicio: "2026-12-15", prazo: 2 }]);
    expect([g?.inicio, g?.fim, g?.dias]).toEqual(["2026-12-09", "2026-12-16", 8]);
    expect(g?.grupos.map(x => [x.nome, x.inicio, x.fim, x.acoes.length])).toEqual([["Formalização", "2026-12-09", "2026-12-14", 2], ["Operação", "2026-12-15", "2026-12-16", 1]]);
    expect(g?.grupos[0].acoes[0].largura).toBe(37.5);
    expect(g?.grupos[1].esquerda).toBe(75);
  });
  it("não desenha linhas com datas ou prazos incompletos", () => {
    expect(graficoGantt([{ ...gantt.acoes[0], inicio: "" }])).toBeNull();
  });
  it("salva, relê, altera e exclui apenas o Gantt escolhido", () => {
    const lista = gravarGantt([ { ...gantt, id: "g2" } ], gantt);
    expect(lerGantts(JSON.stringify(lista))).toEqual(lista);
    const editada = gravarGantt(lista, { ...gantt, nome: "Novo nome" });
    expect(editada.map(g => g.nome)).toEqual(["Implantação", "Novo nome"]);
    expect(excluirGantt(editada, "g1").map(g => g.id)).toEqual(["g2"]);
    expect(chaveGantt("user1")).not.toBe(chaveGantt("user2"));
  });
  it("não transforma dados salvos inválidos em lista vazia", () => {
    expect(() => lerGantts("")).toThrow();
    expect(() => lerGantts("não é JSON")).toThrow();
    expect(() => lerGantts('[{"id":"g1"}]')).toThrow();
    expect(lerGantts(null)).toEqual([]);
  });
  it("preserva cronogramas gravados em outra aba e rejeita conflitos no mesmo Gantt", () => {
    const outro = { ...gantt, id: "g2" };
    expect(atualizarGantts(JSON.stringify([outro]), undefined, gantt, gantt.id).map(g => g.id)).toEqual(["g2", "g1"]);
    expect(() => atualizarGantts(JSON.stringify([{ ...gantt, nome: "Alterado" }]), gantt, gantt, gantt.id)).toThrow("outra aba");
    expect(() => atualizarGantts("", undefined, gantt, gantt.id)).toThrow();
  });
});