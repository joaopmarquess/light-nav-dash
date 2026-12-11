/** Vidas da aba "!Target" de Estudo_Facchini_F30.xlsx (5.412 linhas), contadas por Carteira, Faixa e Relacionamento. Cópia literal. Sem Plano (SESM) dividido por faixa na proporção 574/592 informada pelo usuário (estimativa, maiores restos). */
export type LinhaPropostaVidas = { faixa: string; tit: number; dep: number };

export const CARTEIRAS_PROPOSTA_FACCHINI = ["HB - Rio Preto e Região", "Sansaúde - Votuporanga e Região", "Sem Plano - Rio Preto e Região", "Sem Plano - Votuporanga e Região"] as const;
export type CarteiraPropostaFacchini = (typeof CARTEIRAS_PROPOSTA_FACCHINI)[number];
export type FiltroCarteiraProposta = "todas" | CarteiraPropostaFacchini;
export const CARTEIRA_PADRAO_PROPOSTA: FiltroCarteiraProposta = "HB - Rio Preto e Região";

const FAIXAS = [
  "00 a 18", "19 a 23", "24 a 28", "29 a 33", "34 a 38",
  "39 a 43", "44 a 48", "49 a 53", "54 a 58", "59 ou mais",
] as const;

export const VIDAS_PROPOSTA_POR_CARTEIRA: Record<CarteiraPropostaFacchini, LinhaPropostaVidas[]> = {
  "HB - Rio Preto e Região": [
    { faixa: "00 a 18", tit: 0, dep: 131 },
    { faixa: "19 a 23", tit: 15, dep: 21 },
    { faixa: "24 a 28", tit: 50, dep: 28 },
    { faixa: "29 a 33", tit: 58, dep: 25 },
    { faixa: "34 a 38", tit: 86, dep: 21 },
    { faixa: "39 a 43", tit: 113, dep: 32 },
    { faixa: "44 a 48", tit: 116, dep: 46 },
    { faixa: "49 a 53", tit: 145, dep: 53 },
    { faixa: "54 a 58", tit: 116, dep: 49 },
    { faixa: "59 ou mais", tit: 89, dep: 55 },
  ],
  "Sansaúde - Votuporanga e Região": [
    { faixa: "00 a 18", tit: 6, dep: 411 },
    { faixa: "19 a 23", tit: 143, dep: 41 },
    { faixa: "24 a 28", tit: 310, dep: 27 },
    { faixa: "29 a 33", tit: 317, dep: 51 },
    { faixa: "34 a 38", tit: 308, dep: 49 },
    { faixa: "39 a 43", tit: 324, dep: 58 },
    { faixa: "44 a 48", tit: 285, dep: 70 },
    { faixa: "49 a 53", tit: 180, dep: 69 },
    { faixa: "54 a 58", tit: 161, dep: 42 },
    { faixa: "59 ou mais", tit: 98, dep: 47 },
  ],
  "Sem Plano - Rio Preto e Região": [
    { faixa: "00 a 18", tit: 7, dep: 0 },
    { faixa: "19 a 23", tit: 65, dep: 0 },
    { faixa: "24 a 28", tit: 92, dep: 0 },
    { faixa: "29 a 33", tit: 89, dep: 0 },
    { faixa: "34 a 38", tit: 86, dep: 0 },
    { faixa: "39 a 43", tit: 86, dep: 0 },
    { faixa: "44 a 48", tit: 61, dep: 0 },
    { faixa: "49 a 53", tit: 40, dep: 0 },
    { faixa: "54 a 58", tit: 29, dep: 0 },
    { faixa: "59 ou mais", tit: 19, dep: 0 },
  ],
  "Sem Plano - Votuporanga e Região": [
    { faixa: "00 a 18", tit: 7, dep: 0 },
    { faixa: "19 a 23", tit: 68, dep: 0 },
    { faixa: "24 a 28", tit: 94, dep: 0 },
    { faixa: "29 a 33", tit: 92, dep: 0 },
    { faixa: "34 a 38", tit: 88, dep: 0 },
    { faixa: "39 a 43", tit: 88, dep: 0 },
    { faixa: "44 a 48", tit: 64, dep: 0 },
    { faixa: "49 a 53", tit: 42, dep: 0 },
    { faixa: "54 a 58", tit: 29, dep: 0 },
    { faixa: "59 ou mais", tit: 20, dep: 0 },
  ],
};

export function vidasPropostaPorCarteira(filtro: FiltroCarteiraProposta): LinhaPropostaVidas[] {
  if (filtro !== "todas") return VIDAS_PROPOSTA_POR_CARTEIRA[filtro];
  return FAIXAS.map((faixa, i) => ({
    faixa,
    tit: CARTEIRAS_PROPOSTA_FACCHINI.reduce((s, c) => s + (VIDAS_PROPOSTA_POR_CARTEIRA[c][i]?.tit ?? 0), 0),
    dep: CARTEIRAS_PROPOSTA_FACCHINI.reduce((s, c) => s + (VIDAS_PROPOSTA_POR_CARTEIRA[c][i]?.dep ?? 0), 0),
  }));
}

export type FiltroPlanoProposta = "Com Plano" | "Sem Plano";
export const FILTROS_PLANO_PROPOSTA: FiltroPlanoProposta[] = ["Com Plano", "Sem Plano"];
export type LinhaRegiaoProposta = { faixa: string; votTit: number; votDep: number; rpTit: number; rpDep: number };

/** Com Plano: Sansaúde = Votuporanga e Região, HB = Rio Preto e Região. Sem Plano: SESM dividido 574/592. */
export function vidasPropostaPorRegiao(filtro: FiltroPlanoProposta): LinhaRegiaoProposta[] {
  const [vot, rp]: CarteiraPropostaFacchini[] = filtro === "Com Plano"
    ? ["Sansaúde - Votuporanga e Região", "HB - Rio Preto e Região"]
    : ["Sem Plano - Votuporanga e Região", "Sem Plano - Rio Preto e Região"];
  return FAIXAS.map((faixa, i) => {
    const v = VIDAS_PROPOSTA_POR_CARTEIRA[vot][i], r = VIDAS_PROPOSTA_POR_CARTEIRA[rp][i];
    return { faixa, votTit: v?.tit ?? 0, votDep: v?.dep ?? 0, rpTit: r?.tit ?? 0, rpDep: r?.dep ?? 0 };
  });
}

/** Público Alvo: Rio Preto e Região com plano (HB) e sem plano (SESM 574), no mesmo formato de duas colunas-grupo. */
export function vidasPublicoAlvo(): LinhaRegiaoProposta[] {
  return FAIXAS.map((faixa, i) => {
    const c = VIDAS_PROPOSTA_POR_CARTEIRA["HB - Rio Preto e Região"][i], sp = VIDAS_PROPOSTA_POR_CARTEIRA["Sem Plano - Rio Preto e Região"][i];
    return { faixa, votTit: c?.tit ?? 0, votDep: c?.dep ?? 0, rpTit: sp?.tit ?? 0, rpDep: sp?.dep ?? 0 };
  });
}

/** Tabela Referência Dependente da Proposta (TABELA FÁCIL30), cópia literal fornecida pelo usuário, na ordem de FAIXAS. */
export const TABELA_REF_DEPENDENTE_FACIL30 = [111.52, 130.14, 151.87, 167.35, 195.29, 223.22, 273.43, 340.97, 452.47, 668.97] as const;

/** Recalcula a tabela a partir da 1ª faixa, preservando a variação entre faixas consecutivas (faixa i / faixa i−1), arredondando cada faixa a centavos. */
export function tabelaDependentePorPrimeira(primeira: number): number[] {
  const r = TABELA_REF_DEPENDENTE_FACIL30;
  const out = [Math.round(primeira * 100) / 100];
  for (let i = 1; i < r.length; i++) out.push(Math.round(out[i - 1] * (r[i] / r[i - 1]) * 100) / 100);
  return out;
}

export type CalculosProposta = { fatDep: number; fatTit: number; fatTotal: number; recuperacao: number; despesas: number; saldo: number; sinistralidadeLiquida: number | null };
/** Valor de coparticipação após a redução percentual; preserva a referência original. */
export function valorCoparticipacaoProposta(valor: number, variavelPct = 0): number {
  return Math.round(valor * (1 - variavelPct / 100) * 100) / 100;
}

/** Cálculos da Proposta: titular a valor linear, dependente pela tabela por faixa; anual = mensal × 12. Percentuais em fração (0,10 = 10%). */
export function calculosProposta(linhas: LinhaRegiaoProposta[], tabelaDep: number[], valorTitular: number, recuperacaoPct: number, sinistralidadePct: number, anual = false): CalculosProposta {
  const k = anual ? 12 : 1;
  const fatDep = linhas.reduce((s, x, i) => s + (x.votDep + x.rpDep) * (tabelaDep[i] ?? 0), 0) * k;
  const fatTit = linhas.reduce((s, x) => s + (x.votTit + x.rpTit), 0) * valorTitular * k;
  const fatTotal = fatDep + fatTit;
  const despesas = fatTotal * sinistralidadePct;
  const recuperacao = despesas * recuperacaoPct;
  const base = fatTotal + recuperacao;
  return { fatDep, fatTit, fatTotal, recuperacao, despesas, saldo: fatTotal + recuperacao - despesas, sinistralidadeLiquida: base ? despesas / base : null };
}

/** TkM e TkA da proposta, por vida/mês: TkM = Ticket × (1 + Copart. Receita), com Copart. Receita = recuperação ÷ (faturamento + recuperação); TkA = despesas ÷ vidas. */
export function ticketsProposta(c: CalculosProposta, vidas: number, anual = false): { tkm: number | null; tka: number | null } {
  const k = anual ? 12 : 1;
  if (!vidas) return { tkm: null, tka: null };
  const receitas = c.fatTotal + c.recuperacao;
  const ticket = c.fatTotal / k / vidas;
  return { tkm: ticket * (1 + (receitas ? c.recuperacao / receitas : 0)), tka: c.despesas / k / vidas };
}
