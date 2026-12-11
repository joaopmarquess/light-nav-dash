/** Vidas da aba "!Target" de Estudo_Facchini_F30.xlsx (5.412 linhas), contadas por Carteira, Faixa e Relacionamento. Cópia literal. */
export type LinhaPropostaVidas = { faixa: string; tit: number; dep: number };

export const CARTEIRAS_PROPOSTA_FACCHINI = ["HB", "Sansaúde", "SESM Plano"] as const;
export type CarteiraPropostaFacchini = (typeof CARTEIRAS_PROPOSTA_FACCHINI)[number];
export type FiltroCarteiraProposta = "todas" | CarteiraPropostaFacchini;
export const CARTEIRA_PADRAO_PROPOSTA: FiltroCarteiraProposta = "HB";

const FAIXAS = [
  "00 a 18", "19 a 23", "24 a 28", "29 a 33", "34 a 38",
  "39 a 43", "44 a 48", "49 a 53", "54 a 58", "59 ou mais",
] as const;

export const VIDAS_PROPOSTA_POR_CARTEIRA: Record<CarteiraPropostaFacchini, LinhaPropostaVidas[]> = {
  HB: [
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
  "Sansaúde": [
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
  "SESM Plano": [
    { faixa: "00 a 18", tit: 14, dep: 0 },
    { faixa: "19 a 23", tit: 133, dep: 0 },
    { faixa: "24 a 28", tit: 186, dep: 0 },
    { faixa: "29 a 33", tit: 181, dep: 0 },
    { faixa: "34 a 38", tit: 174, dep: 0 },
    { faixa: "39 a 43", tit: 174, dep: 0 },
    { faixa: "44 a 48", tit: 125, dep: 0 },
    { faixa: "49 a 53", tit: 82, dep: 0 },
    { faixa: "54 a 58", tit: 58, dep: 0 },
    { faixa: "59 ou mais", tit: 39, dep: 0 },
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
