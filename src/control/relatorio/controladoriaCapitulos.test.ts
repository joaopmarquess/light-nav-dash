import { describe, expect, it } from "vitest";
import type { DreHRow } from "@/control/dreHostinger";
import type { OrcRow } from "@/control/orcamentoDre";
import { DADO_INDISPONIVEL, montarCapitulos, somaSinistralidade, ultimos12Meses, type DadosCarteira, type DadosSinistralidade } from "./controladoriaCapitulos";
import { periodosRelatorio } from "./controladoriaTrimestral";

const linha = (mes: number, g2: string, g3: string, g4: string, valor: number, g1 = "1|EBITDA"): DreHRow => ({ ano: 2026, mes, tri: Math.ceil(mes / 3), g1, g2, g3, g4, valor });
const meses = [1, 2, 3, 4];
const rows = meses.flatMap((m) => [
  linha(m, "1|OPERACIONAL", "1|PRINCIPAL", "1|FATURAMENTO", 1000),
  linha(m, "1|OPERACIONAL", "1|PRINCIPAL", "3|DESP. ASSISTENCIAL", -800),
  linha(m, "1|OPERACIONAL", "2|SECUNDÁRIA", "", 10 * m),
  linha(m, "1|OPERACIONAL", "4|COMERCIALIZAÇÃO", "", -30),
  linha(m, "2|ADMINISTRATIVO", "01|PESSOAL", "", -60),
  linha(m, "2|ADMINISTRATIVO", "03|TECNOLOGIA DA INFORMAÇÃO", "", -20),
  linha(m, "2|ADMINISTRATIVO", "09|DEMAIS DESPESAS ADMINISTRATIVAS", "", -20),
]);
const ITENS: [string, number, number][] = [["01|FATURAMENTO", 1100, 1000], ["03|DESPESAS ASSISTENCIAIS", -820, -800], ["04|OUTRAS RECEITAS OPERACIONAIS", 20, 0], ["05|COMERCIALIZAÇÃO", -25, -30],
  ["08|PESSOAL", -50, -60], ["10|INFORMÁTICA", -20, -20], ["11|DEMAIS DESPESAS ADMINISTRATIVAS", -10, -20], ["12|FINANCEIRO", 5, 0]];
const orcamento: OrcRow[] = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((mes) => ITENS.map(([item, previsto, realizado]) =>
  ({ item, mes, previsto, realizado: mes <= 4 ? realizado : 0, projetado: mes <= 4 ? 0 : previsto - 1 })));
const m12 = ultimos12Meses("2026-04-30");
const carteira: DadosCarteira = {
  fechamentos: [{ data: "2025-04-30", vidas: 50000 }, ...m12.map((m, i) => ({ data: m.ate, vidas: 50000 + (i + 1) * 100 }))],
  fluxos: m12.map((m) => ({ mes: m.mes, vendas: 300, cancelamentos: 180, reativacoes: 5, transferenciasLiquidas: -25, crescimento: 100 })),
  contratacao: [{ sigla: "PCE", vidas: 30720 }, { sigla: "PIF", vidas: 15360 }, { sigla: "PCA", vidas: 5120 }],
};
// Sinistralidade válida só até 03/2026 (o relatório Mensal é de abr/2026): 12 meses de abr/2025 a mar/2026.
const sinistralidade: DadosSinistralidade = { ultimaValida: "2026-03", meses: ultimos12Meses("2026-03-31").map((m) => ({ mes: m.mes,
  porSigla: { PIF: { rec: 600, desp: 540 }, PCE: { rec: 300, desp: 180 }, PCA: { rec: 100, desp: 80 } }, vidas: { PIF: 2, PCA: 1, PCE: 2 } })) };
const montar = (visao: "Mensal" | "Trimestral", extra: Partial<Parameters<typeof montarCapitulos>[0]> = {}) =>
  montarCapitulos({ ano: 2026, periodos: periodosRelatorio(visao, 2026, meses), rows, orcamento, carteira, sinistralidade, generatedAt: "2026-12-23T00:00:00Z", ...extra });
const celula = (t: { rows: string[][] } | undefined, linhaRotulo: string, coluna: number) => t?.rows.find((r) => r[0] === linhaRotulo)?.[coluna];

describe("Relatório de Controladoria — modelo de nove seções", () => {
  it("segue a ordem do modelo aprovado, sem conclusões automáticas nem considerações ilustrativas", () => {
    const rel = montar("Mensal");
    expect(rel.blocks.map((b) => b.title)).toEqual(["1. Orçamento e Resultado", "2. Carteira de vidas", "3. Faturamento efetivo e ticket médio", "4. Despesas assistenciais",
      "5. Outras Operações", "6. Comercialização", "7. Provisões", "8. Despesas administrativas", "9. Análises e considerações gerenciais"]);
    expect(rel.semConclusao).toBe(true);
    expect(rel.conclusions).toEqual([]);
    const todos = rel.blocks.flatMap((b) => [b, ...(b.children ?? [])]);
    expect(todos.every((b) => b.considerations.length === 0 && b.paragraphs.length === 0)).toBe(true);
    expect(todos.every((b) => !!b.origem)).toBe(true);
    expect(rel.capa?.logo).toBeUndefined(); // sem timbrado; a capa do PDF final desenha sempre a logomarca do Bensaúde
  });
  it("seções sem fonte confirmada ficam indisponíveis e dizem a origem afetada", () => {
    const rel = montar("Mensal");
    expect(rel.blocks.filter((b) => b.status === "unavailable").map((b) => b.id)).toEqual(["provisoes"]);
    const semSin = montar("Mensal", { sinistralidade: null });
    expect(semSin.blocks.filter((b) => b.status === "unavailable").map((b) => b.id)).toEqual(["faturamento", "assistencial", "provisoes"]);
    expect(rel.blocks.filter((b) => b.status === "unavailable").every((b) => !!b.notice)).toBe(true);
    expect(rel.textoIndisponivel).toBe(`${DADO_INDISPONIVEL}.`);
  });
  it("Mensal: a competência é o último mês realizado, com desvio Realizado - Previsto", () => {
    const rel = montar("Mensal");
    expect(rel.period).toEqual({ de: "2026-04-01", ate: "2026-04-30" });
    const t = rel.blocks[0].table;
    expect(t?.headers).toEqual(["Conta (R$)", "Previsto", "Realizado", "Projetado", "Desvio", "Desvio %"]);
    expect(t?.rows.find((r) => r[0] === "Receitas operacionais")).toEqual(["Receitas operacionais", "1.100,00", "1.000,00", DADO_INDISPONIVEL, "(100,00)", "-9,09%"]);
    // EBITDA previsto = 1100 - 820 + (20 - 25) - 80 = 195; realizado = 1000 - 800 - 30 - 100 = 70
    expect(celula(t, "(=) EBITDA", 1)).toBe("195,00");
    expect(celula(t, "(=) EBITDA", 2)).toBe("70,00");
    expect(celula(rel.blocks[0].children?.[0].table, "(=) EBITDA", 2)).toBe("280,00"); // acumulado jan–abr
  });
  it("fechamento anual: realizado nos meses fechados e projetado nos demais", () => {
    const anual = montar("Mensal").blocks[0].children?.[1].table;
    expect(anual?.headers).toEqual(["Conta (R$)", "Previsto anual", "Realizado Jan–Abr/2026", "Projetado anual"]);
    // 4 × 1000 realizados + 8 × 1099 projetados
    expect(anual?.rows[0]).toEqual(["Receitas operacionais", "13.200,00", "4.000,00", "12.792,00"]);
  });
  it("Trimestral: soma os três meses do último trimestre fechado e não soma percentuais", () => {
    const rel = montar("Trimestral");
    expect(rel.period).toEqual({ de: "2026-01-01", ate: "2026-03-31" });
    const adm = rel.blocks[7];
    expect(adm.table?.rows[0]).toEqual(["1T2026", "(240,00)", "(300,00)", "(60,00)", "-25,00%"]);
    expect(adm.cards[2]).toEqual({ label: "Despesa / faturamento · 1T2026", value: "10,00%" });
    const tri = { ...carteira, fechamentos: carteira.fechamentos.slice(0, 12), fluxos: carteira.fluxos.slice(0, 11) };
    expect(montar("Trimestral", { carteira: tri }).blocks[1].cards.find((c) => c.label === "Vendas / entradas")?.value).toBe("900");
  });
  it("Carteira: vidas anteriores, finais e crescimento em 12 meses a partir dos fechamentos mensais", () => {
    const c = montar("Mensal").blocks[1];
    const card = (l: string) => c.cards.find((x) => x.label === l)?.value;
    expect(card("Vidas anteriores")).toBe("51.100");
    expect(card("Vidas finais")).toBe("51.200");
    expect(card("Cancelamentos")).toBe("-180");
    expect(card("Crescimento no mês")).toBe("+100");
    expect(card("Crescimento 12 meses")).toBe("+1.200 (2,40%)");
    expect(c.table?.rows).toHaveLength(12);
    expect(c.table?.rows[11]).toEqual(["04/2026", "300", "-180", "5", "-25", "+100", "51.200"]);
    expect(c.children?.[0].table?.rows[0]).toEqual(["PCE", "30.720", "60,00%"]);
    expect(c.children?.slice(1).map((b) => b.status)).toEqual(["unavailable", "unavailable"]);
  });
  it("Despesas administrativas por grupo gerencial e Outras Operações acumuladas", () => {
    const rel = montar("Mensal");
    const grupos = rel.blocks[7].children?.[0].table;
    expect(grupos?.rows.map((r) => r[0])).toEqual(["PESSOAL", "TECNOLOGIA DA INFORMAÇÃO", "DEMAIS DESPESAS ADMINISTRATIVAS", "Total"]);
    expect(grupos?.rows[0]).toEqual(["PESSOAL", "(60,00)", "60,00%", "(240,00)"]);
    expect(rel.blocks[4].cards.map((c) => c.value)).toEqual(["40,00", "100,00"]);
    expect(rel.blocks[4].table?.rows[3]).toEqual(["Abr/2026", "40,00", "100,00"]);
    expect(rel.blocks[5].table?.rows[0]).toEqual(["Abr/2026", "(25,00)", "(30,00)", "(5,00)", "-20,00%"]);
  });
  it("sem orçamento ou sem Carteira não troca o dado por zero", () => {
    const rel = montar("Mensal", { orcamento: null, carteira: null });
    expect(rel.blocks[0].status).toBe("unavailable");
    expect(rel.blocks[1].status).toBe("unavailable");
    expect(rel.blocks[7].table?.rows[0]).toEqual(["Abr/2026", DADO_INDISPONIVEL, "(100,00)", DADO_INDISPONIVEL, "—"]);
    expect(rel.blocks[7].cards[1].value).toBe(DADO_INDISPONIVEL);
  });
  it("Faturamento e ticket médio: receita da Sinistralidade ÷ vidas da Carteira, até a última competência válida", () => {
    const f = montar("Mensal").blocks[2];
    expect(f.introduction).toContain("última competência válida, 03/2026");
    expect(f.cards.map((c) => [c.label, c.value])).toEqual([["Faturamento efetivo · 03/2026", "1.000,00"], ["Ticket médio · 03/2026", "200,00"], ["Vidas ativas · fim de 03/2026", "5"]]);
    expect(f.table?.rows).toEqual([["PIF", "600,00", "60,00%", "2", "300,00"], ["PCA", "100,00", "10,00%", "1", "100,00"], ["PCE", "300,00", "30,00%", "2", "150,00"], ["Total", "1.000,00", "100,00%", "5", "200,00"]]);
    expect(f.children?.[0].table?.rows).toHaveLength(12);
    expect(f.children?.[0].table?.rows[11]).toEqual(["03/2026", "1.000,00", "5", "200,00", "300,00", "100,00", "150,00"]);
  });
  it("Despesas assistenciais: saldo, sinistralidade e PMPM por contratação, sem somar percentuais no trimestre", () => {
    const a = montar("Mensal").blocks[3];
    expect(a.cards.map((c) => c.value)).toEqual(["1.000,00", "800,00", "200,00", "80,00%", "160,00"]);
    expect(a.table?.rows[0]).toEqual(["PIF", "600,00", "540,00", "60,00", "90,00%", "270,00"]);
    expect(a.children?.map((b) => b.status)).toEqual(["available", "unavailable"]);
    const tri = montar("Trimestral").blocks[3]; // 1T2026: jan a mar, todos válidos
    expect(tri.introduction).not.toContain("última competência válida");
    expect(tri.cards.map((c) => [c.label, c.value])).toEqual([["Receitas · 01/2026 a 03/2026", "3.000,00"], ["Despesas assistenciais · 01/2026 a 03/2026", "2.400,00"], ["Saldo", "600,00"], ["Sinistralidade", "80,00%"], ["PMPM (média mensal)", "160,00"]]);
  });
  it("sem vidas da Carteira em um mês, ticket e PMPM ficam indisponíveis, nunca zero", () => {
    const meses = sinistralidade.meses.map((m, i) => (i === 11 ? { ...m, vidas: null } : m));
    expect(somaSinistralidade(meses.slice(-3)).vidasMes).toBeNull();
    const rel = montar("Mensal", { sinistralidade: { ...sinistralidade, meses } });
    expect(rel.blocks[2].cards[1].value).toBe(DADO_INDISPONIVEL);
    expect(rel.blocks[3].cards[4].value).toBe(DADO_INDISPONIVEL);
    expect(rel.blocks[3].cards[3].value).toBe("80,00%");
  });
  it("os 12 meses terminam no mês do relatório e cruzam o ano", () => {
    const m = ultimos12Meses("2026-02-28");
    expect(m[0]).toEqual({ mes: "2025-03", de: "2025-03-01", ate: "2025-03-31" });
    expect(m[11]).toEqual({ mes: "2026-02", de: "2026-02-01", ate: "2026-02-28" });
  });
});
