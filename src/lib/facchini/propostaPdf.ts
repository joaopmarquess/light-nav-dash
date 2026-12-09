import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { inserirCapaESumario, mesAnoCapa, numerarPaginasProposta, type LogoCapa } from "@/lib/pdfCapaProposta";
import { attachTimbrado } from "@/lib/pdfTimbrado";
import { baseTableStyles, PDF_COLORS, drawSectionTitle } from "@/lib/pdfTheme";
import { brl, pct, qtd, fator, FAIXAS } from "./engine";
import { PENDENCIAS_FACCHINI, provaFacchini } from "./prova";

/** Mesmo cálculo da prova na tela; não recalcula preços nem consulta dados no exportador. */
export function buildFacchiniPropostaPdf(timbrado?: string | null, logo?: LogoCapa | null) {
  const p = provaFacchini(), r = p.resultado, ref = p.referencia;
  if (!p.confere) throw new Error("Prova Facchini divergente: geração interrompida.");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: "Proposta Facchini — Fácil 30", subject: "Minuta conferida com o Excel", author: "Bensaúde" });
  const papel = attachTimbrado(doc, timbrado);
  const titulos = ["1. Proposta e tabela de preços", "2. Prova e projeção financeira", "3. Coparticipação e condições"];
  const titulo = (i: number) => { drawSectionTitle(doc, titulos[i], 18, 42, 192); };
  const texto = (s: string, y: number, tamanho = 10) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(tamanho); doc.setTextColor(...PDF_COLORS.text);
    const linhas = doc.splitTextToSize(s, 174) as string[];
    doc.text(linhas, 18, y, { lineHeightFactor: 1.35 });
    return y + linhas.length * tamanho * 0.3528 * 1.35 + 3;
  };
  const tabela = (head: string[], body: string[][], y: number, fonte = 9) => {
    autoTable(doc, { ...baseTableStyles(fonte), startY: y, margin: { left: 18, right: 18, top: 42, bottom: 25 },
      head: [head], body, styles: { ...baseTableStyles(fonte).styles, halign: "right", overflow: "linebreak" }, columnStyles: { 0: { halign: "left" } }, rowPageBreak: "avoid" });
    return (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y;
  };
  titulo(0);
  let y = texto(`À ${ref.empresa} — CNPJ ${ref.cnpj}. Agente: ${ref.agente}.`, 53);
  y = texto("Apresentamos a proposta de precificação do Plano Fácil 30, acomodação Enfermaria, para a carteira informada no estudo. Esta minuta incorpora os ajustes aprovados de patrocínio, margem e adesão; a indicação provisória de sinistralidade líquida está destacada ao final.", y);
  y = tabela(["Composição", "Quantidade / valor"], [
    ["Titulares / dependentes", `${qtd(r.producao.titulares)} / ${qtd(r.producao.dependentes)}`],
    ["Total de vidas", qtd(r.producao.vidas)], ["Mensalidade total projetada", brl(r.producao.total)],
    ["Patrocínio mensal da empresa", brl(r.patrocinio.empresa)], ["Participação mensal dos beneficiários", brl(r.patrocinio.beneficiarios)],
  ], y) + 7;
  y = tabela(["Faixa etária", "Titulares", "Dependentes", "Preço (R$)", "Faturamento (R$)"], r.producao.porFaixa.map((l,i) => [FAIXAS[i], qtd(l.titulares), qtd(l.dependentes), brl(l.preco), brl(l.total)]).concat([["Total",qtd(r.producao.titulares),qtd(r.producao.dependentes),"—",brl(r.producao.total)]]), y) + 6;
  texto("Patrocínio aprovado: 50% da mensalidade dos titulares e 100% da mensalidade dos dependentes, mesmo com o campo de dependentes em 0% no Excel. Valores mensais; projeção sem alterações de carteira.", y, 9);

  doc.addPage(); titulo(1);
  y = texto(`Fonte: ${ref.fonte}, aba #ESTUDO. Conferência: ${p.linhas.length} indicadores conciliados. Diferenças monetárias inferiores a meio centavo; cálculos mantêm precisão integral.`, 53, 9);
  y = tabela(["Indicador / célula", "Excel", "Calculado", "Situação"], p.linhas.map(l => {
    const fmt = (n: number) => l.tipo === "fator" ? fator(n) : l.tipo === "quantidade" ? qtd(n) : l.tipo === "percentual" ? pct(n / 100) : brl(n);
    return [`${l.indicador} (${l.celula})`,fmt(l.excel),fmt(l.calculado),l.confere ? "OK" : "Divergente"];
  }), y, 8) + 8;
  y = tabela(["Projeção", "1º mês", "1º ano", "2º ano"], ([
    ["Produção", "producao"], ["Produtividade", "produtividade"], ["Taxa de adesão", "adesao"], ["Despesa assistencial", "despesa"], ["Coparticipação", "coparticipacao"], ["Despesa líquida", "liquida"], ["Saldo", "saldo"],
  ] as const).map(([l,k]) => [l,...(["mes1","ano1","ano2"] as const).map(c => brl(r.colunas[c][k]))]), y, 8.5) + 6;
  texto(`Margem: fator ${fator(p.margem.fatorProduto)} (sem arredondamento no cálculo); referência ${brl(p.margem.ticketCheia)} na faixa 34 a 38, idade média ${qtd(ref.idadeMedia)} anos. Margem de ${brl(p.margem.minimo)} a ${brl(p.margem.maximo)}; desconto efetivo ${pct(p.margem.descontoEfetivo / 100)}. RN 63: ${r.rn63.validacao1} / ${r.rn63.validacao2}, verificação aritmética do estudo.`, y, 9);

  doc.addPage(); titulo(2);
  y = texto("Tabela de coparticipação reproduzida da aba !Coparticipação, coluna Preço (D4:D29), fator 1. Não foram aplicados os valores alternativos da coluna F, sem identificação no arquivo.", 53, 9);
  y = tabela(["Evento", "Coparticipação (R$)"], ref.coparticipacoes.map(c => [c.evento, brl(c.valor)]), y, 8.5) + 7;
  y = texto("Taxa de adesão aprovada: cobrada somente quando a diluição é 0%. Nesta proposta, diluição de 1%, sem cobrança de adesão.", y, 8.5);
  y = texto("INDICAÇÃO PROVISÓRIA E BASES DE CÁLCULO", y, 10);
  for (const pendencia of PENDENCIAS_FACCHINI) y = texto(pendencia, y, 8.5);
  texto("Minuta para análise. A conferência com o Excel comprova os cálculos, não constitui aprovação comercial, contratual ou regulatória. Vigência, reajustes, cobertura e demais condições deverão ser formalizados pelo Bensaúde e pela Facchini.", y, 8.5);
  inserirCapaESumario(doc, { titulo: "Proposta de Plano de Saúde", subtitulo: "Fácil 30 · Minuta para análise", destinatario: ref.empresa, mesAno: mesAnoCapa(), logo }, titulos.map((titulo, i) => ({ titulo, pagina: i + 1 })), { tinta: PDF_COLORS.navy, secundario: PDF_COLORS.muted, timbrado: papel, topoSumario: 50, margem: 18 });
  numerarPaginasProposta(doc, s => { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...PDF_COLORS.muted); doc.text(s, 192, 279, { align: "right" }); });
  return doc;
}