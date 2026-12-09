import { REFERENCIA_FACCHINI as R } from "./referenciaExcel";
import { margemPlanilha, PREMISSAS_PADRAO, projecao } from "./engine";

/** Prova datada do Excel, independente de simulações salvas e de consultas de carteira. */
export function provaFacchini() {
  const premissas = { ...PREMISSAS_PADRAO, taxaAdesaoAtiva: false };
  const faixas = R.faixas.map(f => ({ ...f }));
  const resultado = projecao(faixas, [...R.precos], premissas);
  const margem = margemPlanilha(resultado.producao.ticketGrupo, [...R.precos], [...R.cheia], R.idadeMedia);
  if (!margem) throw new Error("Referência de margem incompleta no Excel Facchini.");
  const e = R.esperados;
  const linhas = [
    { indicador: "Titulares", celula: "C26", excel: e.titulares, calculado: resultado.producao.titulares, tipo: "quantidade" },
    { indicador: "Dependentes", celula: "D26", excel: e.dependentes, calculado: resultado.producao.dependentes, tipo: "quantidade" },
    { indicador: "Vidas", celula: "E26", excel: e.vidas, calculado: resultado.producao.vidas, tipo: "quantidade" },
    { indicador: "Produção mensal", celula: "F26", excel: e.producao, calculado: resultado.producao.total, tipo: "valor" },
    { indicador: "Ticket médio", celula: "F43", excel: e.ticket, calculado: resultado.producao.ticketGrupo, tipo: "valor" },
    { indicador: "Patrocínio da empresa", celula: "F29", excel: e.empresa, calculado: resultado.patrocinio.empresa, tipo: "valor" },
    { indicador: "Participação dos beneficiários", celula: "F30", excel: e.beneficiarios, calculado: resultado.patrocinio.beneficiarios, tipo: "valor" },
    { indicador: "Fator do produto", celula: "F10", excel: e.fatorProduto, calculado: margem.fatorProduto, tipo: "fator" },
    { indicador: "Preço cheio da faixa da idade média", celula: "F58", excel: e.precoCheio, calculado: margem.ticketCheia, tipo: "valor" },
    { indicador: "Margem mínima", celula: "E62", excel: e.minimo, calculado: margem.minimo, tipo: "valor" },
    { indicador: "Margem máxima", celula: "F62", excel: e.maximo, calculado: margem.maximo, tipo: "valor" },
    { indicador: "Desconto efetivo (%)", celula: "F59", excel: e.desconto, calculado: margem.descontoEfetivo, tipo: "percentual" },
    { indicador: "Saldo do 1º mês", celula: "D55", excel: e.saldoMes1, calculado: resultado.colunas.mes1.saldo, tipo: "valor" },
    { indicador: "Saldo do 1º ano", celula: "E55", excel: e.saldoAno1, calculado: resultado.colunas.ano1.saldo, tipo: "valor" },
    { indicador: "Saldo do 2º ano", celula: "F55", excel: e.saldoAno2, calculado: resultado.colunas.ano2.saldo, tipo: "valor" },
  ].map(l => ({ ...l, diferenca: l.calculado - l.excel, confere: Math.abs(l.calculado - l.excel) < (l.tipo === "fator" ? 1e-10 : 0.005) }));
  return { referencia: R, premissas, resultado, margem, linhas, confere: linhas.every(l => l.confere) };
}
export const PENDENCIAS_FACCHINI = [
  "Indicação provisória escolhida: sinistralidade líquida de 76,50% (90% menos 15% da despesa). A projeção financeira conserva a fórmula do Excel: coparticipação de 15% sobre a receita, com 8 meses no 1º ano e 12 no 2º; por isso, o 2º ano equivale a 75%. Os 75,65% da aba de tabelas usam base de 89%. Não são a mesma fórmula.",
];