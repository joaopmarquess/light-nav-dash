import { describe, expect, it } from "vitest";
import { atualizarGantts, chaveGantt, excluirGantt, fimAcaoGantt, graficoGantt, graficoGanttBlocos, gravarGantt, lerGantts, novaAcaoGantt, validarGantt, type CronogramaGantt } from "./gantt";
const gantt: CronogramaGantt = { id: "g1", nome: "Implantação", atualizadoEm: "2026-12-09T17:43:00Z", acoes: [{ id: "a1", marco: "Implantação", acao: "Contrato", responsavel: "Dênis", inicio: "2026-12-09", prazo: 3, grupo: "Formalização" }] };
describe("Gantt", () => {
  it("mostra somente 12 blocos mensais e os blocos do segundo e terceiro ano", () => {
    const g = graficoGanttBlocos(gantt.acoes);
    expect(g?.marcas.map(m => m.data)).toEqual(["1º mês", "2º mês", "3º mês", "4º mês", "5º mês", "6º mês", "7º mês", "8º mês", "9º mês", "10º mês", "11º mês", "12º mês", "2º ano", "3º ano"]);
    expect(g?.marcas[0].periodo).toBe("09/12/2026 a 08/01/2027");
    expect(g?.marcas[12].periodo).toBe("09/12/2027 a 08/12/2028");
    expect(g?.marcas[13].periodo).toBe("09/12/2028 a 08/12/2029");
  });
  it("posiciona as ações nos blocos mensais e anuais sem alterar suas datas", () => {
    const g = graficoGanttBlocos([...gantt.acoes, { ...gantt.acoes[0], id: "ano2", inicio: "2027-12-09", prazo: 366 }, { ...gantt.acoes[0], id: "ano3", inicio: "2028-12-09", prazo: 365 }]);
    expect(g?.grupos[0].acoes.map(a => a.esquerda)).toEqual([0, 12 / 14 * 100, 13 / 14 * 100]);
    expect(g?.grupos[0].acoes[1].largura).toBeCloseTo(100 / 14);
    expect(g?.grupos[0].acoes[2].fim).toBe("2029-12-08");
  });
  it("divide o gráfico por meses de calendário mantendo as datas das barras", () => {
    const linhas = [{ ...gantt.acoes[0], inicio: "2026-12-09", prazo: 91 }];
    const g = graficoGantt(linhas);
    expect(g?.marcas.map(m => m.data)).toEqual(["12/2026", "01/2027", "02/2027", "03/2027"]);
    expect(g?.marcas.map(m => m.largura)).toEqual([23 / 91 * 100, 31 / 91 * 100, 28 / 91 * 100, 9 / 91 * 100]);
    expect(g?.marcas.map(m => m.esquerda)).toEqual([0, 23 / 91 * 100, 54 / 91 * 100, 82 / 91 * 100]);
    expect(g?.fim).toBe("2027-03-09");
  });
  it("mantém um único espaço mensal em períodos dentro do mesmo mês", () => {
    expect(graficoGantt(gantt.acoes)?.marcas).toEqual([{ data: "12/2026", esquerda: 0, largura: 100 }]);
  });
  it("inicia novas linhas na data de hoje", () => {
    expect(novaAcaoGantt(new Date(2026, 11, 9, 14, 57)).inicio).toBe("2026-12-09");
    expect(novaAcaoGantt(new Date(2026, 11, 10, 0, 1)).inicio).toBe("2026-12-10");
  });
  it("inicia novas linhas com prazo de 10 dias", () => {
    const linha = novaAcaoGantt(new Date(2026, 11, 9));
    expect(linha.prazo).toBe(10);
    expect(fimAcaoGantt(linha.inicio, linha.prazo)).toBe("2026-12-18");
  });
  it("conta dias corridos incluindo o dia inicial", () => {
    expect(fimAcaoGantt("2026-12-09", 1)).toBe("2026-12-09");
    expect(fimAcaoGantt("2026-12-09", 3)).toBe("2026-12-11");
    expect(fimAcaoGantt("2026-12-31", 2)).toBe("2027-01-01");
  });
  it("rejeita datas inexistentes e prazos inválidos", () => {
    expect(() => fimAcaoGantt("2026-02-30", 2)).toThrow();
    for (const n of [0, -1, 1.5, NaN]) expect(() => fimAcaoGantt("2026-12-09", n)).toThrow();
  });
  it("exige marco, responsável, período e grupo quando existe ação", () => {
    expect(() => validarGantt({ ...gantt, acoes: [] })).toThrow();
    for (const campo of ["marco", "responsavel", "inicio", "grupo"] as const) expect(() => validarGantt({ ...gantt, acoes: [{ ...gantt.acoes[0], [campo]: "" }] })).toThrow();
  });
  it("permite Marco sem Grupos filhos", () => {
    const linha = { ...gantt.acoes[0], marco: "Entrega", grupo: "", acao: "" };
    expect(validarGantt({ ...gantt, acoes: [linha] }).acoes).toEqual([linha]);
    expect(graficoGantt([linha])?.marcos.map(m => [m.nome, m.inicio, m.fim, m.grupos.length])).toEqual([["Entrega", "2026-12-09", "2026-12-11", 0]]);
  });
  it("permite Grupo sem Ações filhas", () => {
    const linha = { ...gantt.acoes[0], acao: "" };
    expect(validarGantt({ ...gantt, acoes: [linha] }).acoes).toEqual([linha]);
    expect(graficoGantt([linha])?.marcos[0].grupos[0].acoes).toEqual([]);
  });
  it("separa grupos com o mesmo nome em marcos diferentes e agrega seus períodos", () => {
    const g = graficoGantt([gantt.acoes[0], { ...gantt.acoes[0], id: "a2", inicio: "2026-12-15", prazo: 2 }, { ...gantt.acoes[0], id: "a3", marco: "Expansão", inicio: "2027-01-01", prazo: 1 }]);
    expect(g?.marcos.map(m => [m.nome, m.inicio, m.fim, m.grupos[0].acoes.length])).toEqual([["Implantação", "2026-12-09", "2026-12-16", 2], ["Expansão", "2027-01-01", "2027-01-01", 1]]);
  });
  it("preserva cronogramas antigos sem a coluna Marco", () => {
    const { marco, ...antiga } = gantt.acoes[0];
    const migrada = lerGantts(JSON.stringify([{ ...gantt, acoes: [antiga] }]));
    expect(migrada[0].acoes[0]).toEqual({ ...antiga, marco: "Sem marco" });
    expect(atualizarGantts(JSON.stringify([{ ...gantt, acoes: [antiga] }]), migrada[0], migrada[0], gantt.id)).toEqual(migrada);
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
  it("ordena primeiro pela Data Início e depois pela Ordem", async () => {
    const { ordenarAcoesGantt, novaAcaoGantt } = await import("./gantt");
    const l = (id: string, inicio: string, ordem?: number) => ({ ...novaAcaoGantt(), id, inicio, ordem });
    expect(ordenarAcoesGantt([l("a", "2026-12-10", 1), l("b", "2026-12-09", 5), l("c", "2026-12-09", 2), l("d", "2026-12-09")]).map(a => a.id)).toEqual(["c", "b", "d", "a"]);
  });
});
describe("ordenarAcoesGantt", () => {
  it("na mesma data, ordena as numeradas e mantém as sem Ordem na posição", async () => {
    const { ordenarAcoesGantt, novaAcaoGantt } = await import("./gantt");
    const l = (id: string, ordem?: number) => ({ ...novaAcaoGantt(), id, ordem });
    expect(ordenarAcoesGantt([l("a"), l("b", 3), l("c", 1), l("d"), l("e", 2)]).map(a => a.id)).toEqual(["a", "c", "e", "d", "b"]);
  });
  it("ordena primeiro pela Data Início e depois pela Ordem", async () => {
    const { ordenarAcoesGantt, novaAcaoGantt } = await import("./gantt");
    const l = (id: string, inicio: string, ordem?: number) => ({ ...novaAcaoGantt(), id, inicio, ordem });
    expect(ordenarAcoesGantt([l("a", "2026-12-10", 1), l("b", "2026-12-09", 5), l("c", "2026-12-09", 2), l("d", "2026-12-09")]).map(a => a.id)).toEqual(["c", "b", "d", "a"]);
  });
});
