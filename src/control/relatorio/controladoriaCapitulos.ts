// Relatório de Controladoria no modelo aprovado (nove seções, "boneco versão final" de 23/12/2026).
// Etapa 2: só reúne valores já calculados pelos módulos de origem (DRE das Demonstrações, Orçamento 2026, Carteira e Sinistralidade);
// seções sem fonte confirmada saem como "Dado não disponível" e as considerações ficam em branco para a Controladoria.
import type { DreHRow } from "@/control/dreHostinger";
import { resumoPainelDre } from "@/control/drePainel";
import { NOMES_MESES } from "@/control/dreTrimestres";
import { impostosFederais, resultadoLiquido, valoresOrcamento, type OrcRow } from "@/control/orcamentoDre";
import { itemDe } from "@/control/orcamentoRegras";
import { numero, percentual } from "./controladoriaRegras";
import type { ControladoriaReport, ReportBlock, ReportTable } from "./controladoriaDados";
import { valorDre, type PeriodosRelatorio } from "./controladoriaTrimestral";
import { saldoCompetencia, sinistralidade as sinDe, somaVazia } from "./sinistralidadeCompetencias";

export const DADO_INDISPONIVEL = "Dado não disponível";

export type CarteiraFluxo = { mes: string; vendas: number; cancelamentos: number; reativacoes: number; transferenciasLiquidas: number; crescimento: number };
/** `fechamentos[i + 1]` é o último dia de `fluxos[i].mes`; `fechamentos[0]` é o fechamento anterior ao primeiro mês. */
export type DadosCarteira = { fechamentos: { data: string; vidas: number }[]; fluxos: CarteiraFluxo[]; contratacao: { sigla: string; vidas: number }[] };
/** Um mês da Sinistralidade (view_eard_mensal) por contratação, com as vidas da Carteira no último dia do mês (null = consulta falhou). */
export type SinMes = { mes: string; porSigla: Record<string, { rec: number; desp: number }>; vidas: Record<string, number> | null };
/** `meses`: até 12 competências em ordem crescente, terminando na menor entre a competência do relatório e a última válida (AAAA-MM). */
export type DadosSinistralidade = { ultimaValida: string; meses: SinMes[] };
export const SEM_CONTRATACAO = "Não classificado";
const ORDEM_SIGLAS = ["PIF", "PCA", "PCE"];

/** Soma receitas, despesas e vidas-mês dos meses informados (uma contratação ou todas); `vidasMes` null quando falta a Carteira de algum mês. */
export function somaSinistralidade(meses: SinMes[], sigla?: string) {
  let rec = 0, desp = 0, vidasMes: number | null = 0;
  for (const m of meses) {
    for (const k of sigla ? [sigla] : Object.keys(m.porSigla)) { rec += m.porSigla[k]?.rec ?? 0; desp += m.porSigla[k]?.desp ?? 0; }
    if (!m.vidas || vidasMes === null) vidasMes = null;
    else vidasMes += sigla ? m.vidas[sigla] ?? 0 : Object.values(m.vidas).reduce((t, v) => t + v, 0);
  }
  return { rec, desp, vidasMes, porVida: (v: number) => (vidasMes ? v / vidasMes : null) };
}

export type EntradaCapitulos = {
  ano: number; periodos: PeriodosRelatorio; rows: DreHRow[];
  /** Linhas de Control › Orçamento 2026 (previsto, realizado do balancete e projetado); null = sem orçamento para o exercício. */
  orcamento: OrcRow[] | null;
  /** null = a consulta da Carteira falhou. */
  carteira: DadosCarteira | null;
  /** null ou ausente = a consulta da Sinistralidade falhou. */
  sinistralidade?: DadosSinistralidade | null;
  generatedAt?: string;
};

/** Os 12 meses (AAAA-MM, primeiro e último dia) que terminam no mês de `fim` (AAAA-MM-DD). */
export function ultimos12Meses(fim: string): { mes: string; de: string; ate: string }[] {
  const [a, m] = fim.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(a, m - 12 + i, 1));
    const ano = d.getUTCFullYear(), mes = d.getUTCMonth() + 1, mm = String(mes).padStart(2, "0");
    return { mes: `${ano}-${mm}`, de: `${ano}-${mm}-01`, ate: new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10) };
  });
}

const semPrefixo = (s: string) => s.replace(/^\d+\|/, "");
const competencia = (mes: string) => mes.split("-").reverse().join("/");
const assinado = (v: number) => (v > 0 ? `+${numero(v)}` : numero(v));
const desvioPct = (previsto: number, realizado: number) => percentual(Math.abs(previsto) >= 0.005 ? (realizado - previsto) / Math.abs(previsto) : null);
const somaRows = (rows: DreHRow[], meses: number[]) => rows.reduce((t, r) => t + (meses.includes(r.mes) ? r.valor : 0), 0);

const ITENS = {
  rec: /\|\s*FATURAMENTO|COPARTICIPA/i, assist: /DESPESAS ASSISTENCIAIS/i,
  demais: /OUTRAS RECEITAS OPERACIONAIS|COMERCIALIZA|IMPOSTOS DIRETOS|PROVIS/i,
  adm: /\|\s*PESSOAL|MARKETING|INFORM[ÁA]TICA|DEMAIS DESPESAS ADMINISTRATIVAS/i, fin: /FINANCEIRO/i, comercial: /COMERCIALIZA/i,
} as const;

export function montarCapitulos(o: EntradaCapitulos): ControladoriaReport {
  const { ano, rows, orcamento, carteira } = o;
  const { visao, periodos } = o.periodos;
  if (!periodos.length) throw new Error(`Ainda não há ${visao === "Mensal" ? "mês realizado" : "trimestre fechado"} em ${ano}.`);
  const generatedAt = o.generatedAt ?? new Date().toISOString();
  const ref = periodos[periodos.length - 1];
  const mesesRef = ref.meses, ultimoMes = Math.max(...mesesRef);
  const mesesExercicio = [...new Set(periodos.flatMap((p) => p.meses))].sort((a, b) => a - b);
  const mesesAcum = mesesExercicio.filter((m) => m <= ultimoMes);
  const rotuloAcum = `${NOMES_MESES[mesesAcum[0] - 1]}–${NOMES_MESES[ultimoMes - 1]}/${ano}`;
  const rotuloMes = (m: number) => `${NOMES_MESES[m - 1]}/${ano}`;
  const noPeriodo = visao === "Mensal" ? "no mês" : "no trimestre";
  const period = { de: `${ano}-${String(mesesRef[0]).padStart(2, "0")}-01`, ate: ref.fim };
  const doAno = rows.filter((r) => r.ano === ano);

  const bloco = (id: string, title: string, sourceModule: ReportBlock["sourceModule"], origem: string, introduction = ""): ReportBlock =>
    ({ id, title, sourceModule, sourceFunction: origem, origem, period: { ...period }, generatedAt, status: "available", introduction, cards: [], paragraphs: [], considerations: [] });
  const pendente = (id: string, title: string, sourceModule: ReportBlock["sourceModule"], origem: string, introduction: string, notice: string): ReportBlock =>
    ({ ...bloco(id, title, sourceModule, origem, introduction), status: "unavailable", notice });

  // Orçamento: mesmos itens e regra de valores de Control › Orçamento 2026 › DRE.
  const orc = orcamento?.length ? orcamento : null;
  const itens = orc ? [...new Set(orc.map((r) => r.item))] : [];
  const vo = orc ? valoresOrcamento(orc) : null;
  const grupo = (re: RegExp) => itens.filter((i) => re.test(i));
  const temRealizado = (ms: number[]) => !!vo && ms.length > 0 && ms.every((m) => vo.comReal.has(m));
  const temProjetado = (ms: number[]) => !!orc && orc.some((r) => ms.includes(r.mes) && Math.abs(r.projetado) >= 0.005);
  const previstoDe = (re: RegExp, ms: number[]) => (vo ? vo.soma(grupo(re), ms).previsto : null);
  const fmt = (v: number | null) => (v === null ? DADO_INDISPONIVEL : valorDre(v));

  // 1. Orçamento e Resultado
  const cap1 = bloco("orcamento-resultado", "1. Orçamento e Resultado", "CONTROL", "Control › Orçamento 2026 › DRE (previsto e projetado) e Control › Demonstrações (realizado do balancete MV)",
    `Contas gerenciais de ${ref.rotulo}: previsto, realizado e projetado, com as visões acumulada e de fechamento anual.`);
  if (!orc || !vo) {
    cap1.status = "unavailable"; cap1.notice = `Não há orçamento cadastrado para o exercício de ${ano}; origem afetada: Control › Orçamento.`;
  } else {
    type Campo = "previsto" | "realizado" | "projetado";
    const linhas = (ms: number[], campo: Campo): number[] => {
      const g = (re: RegExp) => vo.soma(grupo(re), ms)[campo];
      const rec = g(ITENS.rec), assist = g(ITENS.assist), demais = g(ITENS.demais), adm = g(ITENS.adm), fin = g(ITENS.fin);
      const ebitda = rec + assist + demais + adm, rai = ebitda + fin;
      return [rec, assist, demais, adm, ebitda, fin, rai, impostosFederais(rai), resultadoLiquido(rai)];
    };
    const NOMES = ["Receitas operacionais", "(−) Despesas assistenciais", "(−) Demais operacionais", "(−) Despesas administrativas", "(=) EBITDA", "(+) Resultado financeiro", "(=) Resultado antes dos impostos", "(−) Impostos Federais", "(=) Resultado Líquido"].map((n) => n.replace(/−/g, "-"));
    const quadro = (ms: number[], comProjetado: boolean): ReportTable => {
      const prev = linhas(ms, "previsto"), real = temRealizado(ms) ? linhas(ms, "realizado") : null, proj = temProjetado(ms) ? linhas(ms, "projetado") : null;
      return {
        headers: ["Conta (R$)", "Previsto", "Realizado", ...(comProjetado ? ["Projetado"] : []), "Desvio", "Desvio %"], numeric: true,
        rows: NOMES.map((n, i) => [n, valorDre(prev[i]), real ? valorDre(real[i]) : DADO_INDISPONIVEL, ...(comProjetado ? [proj ? valorDre(proj[i]) : DADO_INDISPONIVEL] : []),
          real ? valorDre(real[i] - prev[i]) : DADO_INDISPONIVEL, real ? desvioPct(prev[i], real[i]) : "—"]),
      };
    };
    const RAI = 6;
    const pRef = linhas(mesesRef, "previsto"), rRef = temRealizado(mesesRef) ? linhas(mesesRef, "realizado") : null;
    cap1.cards = [
      { label: `Previsto · Resultado antes dos impostos · ${ref.rotulo}`, value: valorDre(pRef[RAI]) },
      { label: `Realizado · Resultado antes dos impostos · ${ref.rotulo}`, value: rRef ? valorDre(rRef[RAI]) : DADO_INDISPONIVEL },
      { label: "Desvio (Realizado - Previsto)", value: rRef ? `${valorDre(rRef[RAI] - pRef[RAI])} · ${desvioPct(pRef[RAI], rRef[RAI])}` : DADO_INDISPONIVEL },
    ];
    cap1.table = quadro(mesesRef, true);
    const comReal = mesesAcum.filter((m) => vo.comReal.has(m));
    if (comReal.length > 1) cap1.chart = { title: "Resultado antes dos impostos por mês | Previsto x Realizado (R$)", labels: comReal.map(rotuloMes),
      series: [{ label: "Realizado", values: comReal.map((m) => linhas([m], "realizado")[RAI]) }, { label: "Previsto", values: comReal.map((m) => linhas([m], "previsto")[RAI]) }] };
    const acum = bloco("orcamento-acumulado", `1.1 Acumulado | ${rotuloAcum}`, "CONTROL", cap1.origem!, "Previsto e realizado acumulados até a competência do relatório.");
    acum.table = quadro(mesesAcum, false);
    const anual = bloco("orcamento-anual", `1.2 Fechamento anual | ${ano}`, "CONTROL", cap1.origem!,
      "Previsto anual, realizado acumulado e projetado anual. O projetado anual segue a regra da tela do orçamento: realizado nos meses fechados e projetado nos demais.");
    const todos = [...new Set(orc.map((r) => r.mes))].sort((a, b) => a - b);
    const prevAno = linhas(todos, "previsto"), realAcum = temRealizado(mesesAcum) ? linhas(mesesAcum, "realizado") : null;
    const abertos = todos.filter((m) => !vo.comReal.has(m));
    // Em valoresOrcamento, "realizado" já troca os meses sem realizado pelo projetado (padrão da tela).
    const projAno = !abertos.length || temProjetado(abertos) ? linhas(todos, "realizado") : null;
    anual.table = { headers: ["Conta (R$)", "Previsto anual", `Realizado ${rotuloAcum}`, "Projetado anual"], numeric: true,
      rows: NOMES.map((n, i) => [n, valorDre(prevAno[i]), realAcum ? valorDre(realAcum[i]) : DADO_INDISPONIVEL, projAno ? valorDre(projAno[i]) : DADO_INDISPONIVEL]) };
    cap1.children = [acum, anual];
  }

  // 2. Carteira de vidas
  const origemMov = "Carteira › Movimentação (totais mensais e vidas ativas no último dia do mês)";
  const cap2 = bloco("carteira", "2. Carteira de vidas", "AXIS", origemMov, "Indicadores e evolução da carteira conforme o módulo Carteira do AXIS. Suspensos permanecem nas vidas ativas.");
  const n = mesesRef.length;
  if (!carteira || carteira.fluxos.length < n || carteira.fechamentos.length !== carteira.fluxos.length + 1) {
    cap2.status = "unavailable"; cap2.notice = "Não foi possível consultar a Carteira; origem afetada: Carteira › Movimentação.";
  } else {
    const { fechamentos, fluxos } = carteira;
    const doRef = fluxos.slice(-n), t = (k: keyof Omit<CarteiraFluxo, "mes">) => doRef.reduce((s, f) => s + f[k], 0);
    const final = fechamentos[fechamentos.length - 1].vidas, anterior = fechamentos[fechamentos.length - 1 - n].vidas;
    const base12 = fluxos.length >= 12 ? fechamentos[fechamentos.length - 13].vidas : null;
    cap2.cards = [
      { label: "Vidas anteriores", value: numero(anterior) }, { label: "Vendas / entradas", value: numero(t("vendas")) }, { label: "Cancelamentos", value: numero(-t("cancelamentos")) },
      { label: "Reativações", value: numero(t("reativacoes")) }, { label: "Transferências líquidas", value: assinado(t("transferenciasLiquidas")) }, { label: "Vidas finais", value: numero(final) },
      { label: `Crescimento ${noPeriodo}`, value: assinado(t("crescimento")) },
      { label: "Crescimento 12 meses", value: base12 ? `${assinado(final - base12)} (${percentual((final - base12) / base12)})` : DADO_INDISPONIVEL },
    ];
    cap2.table = { headers: ["Competência", "Entradas", "Cancelamentos", "Reativações", "Transf. líq.", "Crescimento", "Vidas ativas"], numeric: true,
      rows: fluxos.map((f, i) => [competencia(f.mes), numero(f.vendas), numero(-f.cancelamentos), numero(f.reativacoes), assinado(f.transferenciasLiquidas), assinado(f.crescimento), numero(fechamentos[i + 1].vidas)]) };
    cap2.chart = { title: `Evolução de vidas ativas | Últimos ${fluxos.length} meses`, labels: fluxos.map((f) => competencia(f.mes)), series: [{ label: "Vidas ativas", values: fechamentos.slice(1).map((f) => f.vidas) }] };
    const contr = bloco("carteira-contratacao", "2.1 Vidas por contratação", "AXIS", `Carteira (vidas ativas por contratação em ${ref.fim.split("-").reverse().join("/")})`, "PIF = Individual/Familiar; PCA = Coletivo por Adesão; PCE = Coletivo Empresarial.");
    const totalContr = carteira.contratacao.reduce((s, c) => s + c.vidas, 0);
    if (!carteira.contratacao.length) { contr.status = "unavailable"; contr.notice = "Origem afetada: Carteira (vidas por contratação)."; }
    else contr.table = { headers: ["Contratação", "Vidas", "Participação"], numeric: true,
      rows: [...carteira.contratacao.map((c) => [c.sigla, numero(c.vidas), percentual(totalContr ? c.vidas / totalContr : null)]), ["Total", numero(totalContr), percentual(totalContr ? 1 : null)]] };
    cap2.children = [contr,
      pendente("carteira-motivos", "2.2 Cinco maiores motivos de cancelamento", "AXIS", "Carteira › Saídas", "", "Quadro ainda não integrado nesta etapa; origem prevista: Carteira › Saídas."),
      pendente("carteira-mercado", "2.3 Comparativo de crescimento com outras operadoras", "AXIS", "Bench › Vidas (ANS)", "", "Aguarda a lista de operadoras selecionadas pela Controladoria; origem prevista: Bench › Vidas.")];
  }

  // 3 e 4: Sinistralidade (view_eard_mensal, até a última competência válida) e vidas da Carteira no último dia de cada mês.
  const sin = o.sinistralidade ?? null;
  const origemFat = "Sinistralidade (receitas da view_eard_mensal por contratação) e Carteira (vidas ativas por contratação no último dia do mês)";
  const origemAssist = "Sinistralidade › Períodos (receitas e despesas da view_eard_mensal) e Carteira (vidas ativas no último dia do mês)";
  const cap3 = bloco("faturamento", "3. Faturamento efetivo e ticket médio", "AXIS", origemFat);
  const cap4 = bloco("assistencial", "4. Despesas assistenciais", "AXIS", origemAssist);
  const pendentes4 = pendente("assistencial-grupos", "4.2 Grupos assistenciais e concentração por prestadores", "AXIS", "Assistencial › Desp. Assistencial", "",
    "Quadro ainda não integrado nesta etapa, assim como o ticket assistencial; origem prevista: Assistencial › Desp. Assistencial.");
  if (!sin || sin.meses.length < n) {
    for (const c of [cap3, cap4]) { c.status = "unavailable"; c.notice = "Não foi possível consultar a Sinistralidade; origem afetada: Sinistralidade › Períodos."; }
  } else {
    const doSin = sin.meses.slice(-n), fimSin = doSin[doSin.length - 1].mes;
    const rotuloSin = n === 1 ? competencia(fimSin) : `${competencia(doSin[0].mes)} a ${competencia(fimSin)}`;
    const defasagem = fimSin < `${ano}-${String(ultimoMes).padStart(2, "0")}`
      ? ` A competência do relatório (${ref.rotulo}) ainda não tem despesas completas na Sinistralidade; por isso os quadros vão até a última competência válida, ${competencia(sin.ultimaValida)}.` : "";
    const siglas = [...new Set(sin.meses.flatMap((m) => [...Object.keys(m.porSigla), ...Object.keys(m.vidas ?? {})]))]
      .sort((a, b) => ((ORDEM_SIGLAS.indexOf(a) + 1) || 9) - ((ORDEM_SIGLAS.indexOf(b) + 1) || 9) || a.localeCompare(b, "pt-BR"));
    const total = somaSinistralidade(doSin), ultimo = doSin[doSin.length - 1];
    const vidasFim = ultimo.vidas ? Object.values(ultimo.vidas).reduce((t, v) => t + v, 0) : null;
    const reais = (v: number | null) => (v === null ? DADO_INDISPONIVEL : valorDre(v));
    const sinPct = (s: { rec: number; desp: number }) => percentual(sinDe({ ...somaVazia(), recTotal: s.rec, despTotal: s.desp }));
    const saldo = (s: { rec: number; desp: number }) => saldoCompetencia({ ...somaVazia(), recTotal: s.rec, despTotal: s.desp });
    const porMes = n > 1 ? " (média mensal)" : "";

    cap3.introduction = `Faturamento efetivo = receita total da Sinistralidade (contraprestação, coparticipação e outras receitas). Ticket médio = faturamento ÷ vidas ativas no último dia de cada mês.${defasagem}`;
    cap3.cards = [{ label: `Faturamento efetivo · ${rotuloSin}`, value: valorDre(total.rec) }, { label: `Ticket médio${porMes} · ${rotuloSin}`, value: reais(total.porVida(total.rec)) },
      { label: `Vidas ativas · fim de ${competencia(fimSin)}`, value: vidasFim === null ? DADO_INDISPONIVEL : numero(vidasFim) }];
    cap3.table = { headers: ["Contratação", "Faturamento (R$)", "Participação", "Vidas (fim do período)", `Ticket médio${porMes} (R$)`], numeric: true,
      rows: [...siglas.map((k) => { const s = somaSinistralidade(doSin, k); return [k, valorDre(s.rec), percentual(Math.abs(total.rec) >= 0.005 ? s.rec / total.rec : null), ultimo.vidas ? numero(ultimo.vidas[k] ?? 0) : DADO_INDISPONIVEL, reais(s.porVida(s.rec))]; }),
        ["Total", valorDre(total.rec), percentual(Math.abs(total.rec) >= 0.005 ? 1 : null), vidasFim === null ? DADO_INDISPONIVEL : numero(vidasFim), reais(total.porVida(total.rec))]] };
    const tickets = ORDEM_SIGLAS.filter((k) => siglas.includes(k));
    const evol3 = bloco("faturamento-evolucao", `3.1 Evolução | Últimos ${sin.meses.length} meses`, "AXIS", origemFat);
    evol3.table = { headers: ["Competência", "Faturamento (R$)", "Vidas", "Ticket médio (R$)", ...tickets.map((k) => `Ticket ${k} (R$)`)], numeric: true,
      rows: sin.meses.map((m) => { const s = somaSinistralidade([m]); return [competencia(m.mes), valorDre(s.rec), s.vidasMes === null ? DADO_INDISPONIVEL : numero(s.vidasMes), reais(s.porVida(s.rec)),
        ...tickets.map((k) => { const x = somaSinistralidade([m], k); return reais(x.porVida(x.rec)); })]; }) };
    const comVidas = sin.meses.filter((m) => somaSinistralidade([m]).vidasMes);
    if (comVidas.length > 1) evol3.chart = { title: "Ticket médio por mês (R$)", labels: comVidas.map((m) => competencia(m.mes)),
      series: [{ label: "Ticket médio", values: comVidas.map((m) => { const s = somaSinistralidade([m]); return s.porVida(s.rec) ?? 0; }) }] };
    cap3.children = [evol3];

    cap4.introduction = `Receitas, despesas assistenciais, saldo e sinistralidade (despesas ÷ receitas) conforme Sinistralidade › Períodos. PMPM = despesas assistenciais ÷ vidas ativas no último dia de cada mês.${defasagem}`;
    cap4.cards = [{ label: `Receitas · ${rotuloSin}`, value: valorDre(total.rec) }, { label: `Despesas assistenciais · ${rotuloSin}`, value: valorDre(total.desp) }, { label: "Saldo", value: valorDre(saldo(total)) },
      { label: "Sinistralidade", value: sinPct(total) }, { label: `PMPM${porMes}`, value: reais(total.porVida(total.desp)) }];
    cap4.table = { headers: ["Contratação", "Receitas (R$)", "Despesas (R$)", "Saldo (R$)", "Sinistralidade", `PMPM${porMes} (R$)`], numeric: true,
      rows: [...siglas.map((k) => { const s = somaSinistralidade(doSin, k); return [k, valorDre(s.rec), valorDre(s.desp), valorDre(saldo(s)), sinPct(s), reais(s.porVida(s.desp))]; }),
        ["Total", valorDre(total.rec), valorDre(total.desp), valorDre(saldo(total)), sinPct(total), reais(total.porVida(total.desp))]] };
    const evol4 = bloco("assistencial-evolucao", `4.1 Evolução | Últimos ${sin.meses.length} meses`, "AXIS", origemAssist);
    evol4.table = { headers: ["Competência", "Receitas (R$)", "Despesas (R$)", "Saldo (R$)", "Sinistralidade", "PMPM (R$)"], numeric: true,
      rows: sin.meses.map((m) => { const s = somaSinistralidade([m]); return [competencia(m.mes), valorDre(s.rec), valorDre(s.desp), valorDre(saldo(s)), sinPct(s), reais(s.porVida(s.desp))]; }) };
    if (sin.meses.length > 1) evol4.chart = { title: "Receitas x Despesas assistenciais por mês (R$)", labels: sin.meses.map((m) => competencia(m.mes)),
      series: [{ label: "Receitas", values: sin.meses.map((m) => somaSinistralidade([m]).rec) }, { label: "Despesas", values: sin.meses.map((m) => somaSinistralidade([m]).desp) }] };
    cap4.children = [evol4, pendentes4];
  }

  const origemDre = "Control › Demonstrações › DRE (balancete MV e plano de contas 9D)";
  const mensal = (linhasMes: (m: number) => string[], headers: string[]): ReportTable => ({ headers, numeric: true, rows: mesesAcum.map((m) => [rotuloMes(m), ...linhasMes(m)]) });

  // 5. Outras Operações
  const outras = doAno.filter((r) => itemDe(r) === "04|OUTRAS RECEITAS OPERACIONAIS");
  const cap5 = bloco("outras-operacoes", "5. Outras Operações", "CONTROL", origemDre,
    "Visão consolidada das operações secundárias, sem abertura individual por atividade. O plano de contas reúne essas operações em um único grupo, sem separar receitas e despesas; por isso é apresentado o resultado consolidado.");
  if (!outras.length) { cap5.status = "unavailable"; cap5.notice = "Sem movimento no grupo de operações secundárias; origem afetada: Control › Demonstrações."; }
  else {
    cap5.cards = [{ label: `Resultado consolidado · ${ref.rotulo}`, value: valorDre(somaRows(outras, mesesRef)) }, { label: `Resultado acumulado · ${rotuloAcum}`, value: valorDre(somaRows(outras, mesesAcum)) }];
    let ac = 0;
    cap5.table = mensal((m) => { const v = somaRows(outras, [m]); ac += v; return [valorDre(v), valorDre(ac)]; }, ["Competência", "Resultado do mês (R$)", "Acumulado no exercício (R$)"]);
    if (mesesAcum.length > 1) cap5.chart = { title: "Evolução mensal do resultado (R$)", labels: mesesAcum.map(rotuloMes), series: [{ label: "Resultado", values: mesesAcum.map((m) => somaRows(outras, [m])) }] };
  }

  // Quadro Previsto x Realizado de um grupo: período do relatório e acumulado.
  const previstoRealizado = (grupoRows: DreHRow[], re: RegExp, rotulo: string): ReportTable => ({
    headers: [rotulo, "Previsto", "Realizado", "Desvio", "Desvio %"], numeric: true,
    rows: ([[ref.rotulo, mesesRef], [rotuloAcum, mesesAcum]] as [string, number[]][]).map(([r, ms]) => {
      const p = previstoDe(re, ms), real = somaRows(grupoRows, ms);
      return [r, fmt(p), valorDre(real), p === null ? DADO_INDISPONIVEL : valorDre(real - p), p === null ? "—" : desvioPct(p, real)];
    }),
  });

  // 6. Comercialização
  const comercial = doAno.filter((r) => itemDe(r) === "05|COMERCIALIZAÇÃO");
  const cap6 = bloco("comercializacao", "6. Comercialização", "CONTROL", `${origemDre}; previsto de Control › Orçamento 2026`,
    "Despesas comerciais registradas na DRE. O plano de contas classifica a comercialização em um único grupo, sem abertura em comissões e corretagens.");
  if (!comercial.length) { cap6.status = "unavailable"; cap6.notice = "Sem movimento no grupo de comercialização; origem afetada: Control › Demonstrações."; }
  else {
    cap6.cards = [{ label: `Realizado · ${ref.rotulo}`, value: valorDre(somaRows(comercial, mesesRef)) }, { label: `Previsto · ${ref.rotulo}`, value: fmt(previstoDe(ITENS.comercial, mesesRef)) }, { label: `Realizado · ${rotuloAcum}`, value: valorDre(somaRows(comercial, mesesAcum)) }];
    cap6.table = previstoRealizado(comercial, ITENS.comercial, "Comercialização (R$)");
    const evol = bloco("comercializacao-evolucao", "6.1 Evolução mensal", "CONTROL", cap6.origem!);
    evol.table = mensal((m) => [fmt(previstoDe(ITENS.comercial, [m])), valorDre(somaRows(comercial, [m]))], ["Competência", "Previsto (R$)", "Realizado (R$)"]);
    if (mesesAcum.length > 1) evol.chart = { title: "Despesas de comercialização por mês (R$)", labels: mesesAcum.map(rotuloMes), series: [{ label: "Realizado", values: mesesAcum.map((m) => somaRows(comercial, [m])) }] };
    cap6.children = [evol];
  }

  // 7. Provisões
  const cap7 = pendente("provisoes", "7. Provisões", "CONTROL", "Control › Balanço", "Acompanhamento dos saldos de PEONA, PIC, PPSC e provisão para contingências.",
    "Aguarda a indicação das contas contábeis de cada provisão; origem prevista: Control › Balanço.");

  // 8. Despesas administrativas (grupo Administrativo da DRE, mesmos itens 08 a 11 do orçamento)
  const adm = doAno.filter((r) => /^(08|09|10|11)\|/.test(itemDe(r) ?? ""));
  const cap8 = bloco("administrativas", "8. Despesas administrativas", "CONTROL", `${origemDre}; previsto de Control › Orçamento 2026`,
    "Visão consolidada da empresa por grupo gerencial, sem abertura por departamento ou centro de custo.");
  if (!adm.length) { cap8.status = "unavailable"; cap8.notice = "Sem movimento no grupo administrativo; origem afetada: Control › Demonstrações."; }
  else {
    const fat = (ms: number[]) => resumoPainelDre(doAno.filter((r) => ms.includes(r.mes))).fat;
    const sobreFat = (ms: number[]) => { const f = fat(ms); return percentual(Math.abs(f) >= 0.005 ? Math.abs(somaRows(adm, ms)) / Math.abs(f) : null); };
    cap8.cards = [{ label: `Realizado · ${ref.rotulo}`, value: valorDre(somaRows(adm, mesesRef)) }, { label: `Previsto · ${ref.rotulo}`, value: fmt(previstoDe(ITENS.adm, mesesRef)) }, { label: `Despesa / faturamento · ${ref.rotulo}`, value: sobreFat(mesesRef) }];
    cap8.table = previstoRealizado(adm, ITENS.adm, "Despesas administrativas (R$)");
    const grupos = [...new Set(adm.map((r) => r.g3))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    const totRef = somaRows(adm, mesesRef);
    const porGrupo = bloco("administrativas-grupos", "8.1 Despesas por grupo gerencial", "CONTROL", origemDre, "Grupos gerenciais do plano de contas dentro do Administrativo.");
    porGrupo.table = { headers: ["Grupo gerencial", `${ref.rotulo} (R$)`, "Participação", `${rotuloAcum} (R$)`], numeric: true,
      rows: [...grupos.map((g) => { const gr = adm.filter((r) => r.g3 === g), v = somaRows(gr, mesesRef); return [semPrefixo(g), valorDre(v), percentual(Math.abs(totRef) >= 0.005 ? v / totRef : null), valorDre(somaRows(gr, mesesAcum))]; }),
        ["Total", valorDre(totRef), percentual(Math.abs(totRef) >= 0.005 ? 1 : null), valorDre(somaRows(adm, mesesAcum))]] };
    const evol = bloco("administrativas-evolucao", "8.2 Evolução mensal", "CONTROL", cap8.origem!, "Relação despesa/faturamento calculada sobre o faturamento de cada mês.");
    evol.table = mensal((m) => [fmt(previstoDe(ITENS.adm, [m])), valorDre(somaRows(adm, [m])), sobreFat([m])], ["Competência", "Previsto (R$)", "Realizado (R$)", "Despesa / faturamento"]);
    if (mesesAcum.length > 1) evol.chart = { title: "Despesas administrativas por mês (R$)", labels: mesesAcum.map(rotuloMes), series: [{ label: "Realizado", values: mesesAcum.map((m) => somaRows(adm, [m])) }] };
    cap8.children = [porGrupo, evol];
  }

  // 9. Análises e considerações gerenciais: texto exclusivo da Controladoria (edição prevista na Etapa 3).
  const cap9 = bloco("analises", "9. Análises e considerações gerenciais", "CONTROL", "Controladoria", "Seção reservada à síntese, aos pontos de atenção e às considerações finais da Controladoria.");

  return {
    period, generatedAt, blocks: [cap1, cap2, cap3, cap4, cap5, cap6, cap7, cap8, cap9], conclusions: [], semConclusao: true, textoIndisponivel: `${DADO_INDISPONIVEL}.`,
    capa: { subtitulo: ["Visão econômica, assistencial", "e administrativa"], topicos: `Relatório ${visao.toLowerCase()} · ${ref.rotulo} · Exercício ${ano}` },
  };
}
