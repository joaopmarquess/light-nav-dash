/** Relatório Executivo (.docx) com exatamente os resultados exibidos na tela (nada é recalculado aqui). */
import { AlignmentType, BorderStyle, Document, Footer, Header, Packer, PageNumber, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { br, dias2, moeda, pct, type ResultadoFundos } from "./calculo";
import { fantasia } from "./extrato";
import type { comparacaoFundos, textosFundos } from "./textos";

const AZUL = "1F3A5F"; const FONTE = "Aptos"; const CORPO = 24; // 12 pt
const p = (t: string, o: { negrito?: boolean; cor?: string; tam?: number; alinhar?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) =>
  new Paragraph({ alignment: o.alinhar ?? AlignmentType.JUSTIFIED, spacing: { after: 120 }, children: [new TextRun({ text: t, bold: o.negrito, color: o.cor ?? "1A1A1A", size: o.tam ?? CORPO, font: FONTE })] });
const titulo = (t: string) => new Paragraph({ spacing: { before: 240, after: 120 }, keepNext: true, children: [new TextRun({ text: t, bold: true, color: AZUL, size: 28, font: FONTE })] });
const borda = { style: BorderStyle.SINGLE, size: 4, color: "B8C4D6" };
function tabela(cab: string[], linhas: string[][], destaque: number[] = []) {
  const cel = (t: string, i: number, h: boolean, d: boolean) => new TableCell({
    borders: { top: borda, bottom: borda, left: borda, right: borda }, shading: h ? { fill: AZUL } : d ? { fill: "E8EEF6" } : undefined,
    children: [new Paragraph({ alignment: i === 0 ? AlignmentType.LEFT : AlignmentType.RIGHT, children: [new TextRun({ text: t, bold: h || d, color: h ? "FFFFFF" : "1A1A1A", size: 18, font: FONTE })] })],
  });
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
    new TableRow({ tableHeader: true, children: cab.map((c, i) => cel(c, i, true, false)) }),
    ...linhas.map((l, j) => new TableRow({ cantSplit: true, children: l.map((c, i) => cel(c, i, false, destaque.includes(j))) })),
  ] });
}

export interface DadosRelatorio { r: ResultadoFundos; textos: ReturnType<typeof textosFundos>; comparacao: ReturnType<typeof comparacaoFundos>; versao: number; usuario: string; geradoEm: string; arquivos: string[] }

export function documentoFundos({ r, textos, comparacao, versao, usuario, geradoEm, arquivos }: DadosRelatorio) {
  const nome = `Desempenho_Fundos_ANS_v${versao}`;
  const hist = r.historico;
  const filhos = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: "Desempenho dos Fundos ANS", bold: true, color: AZUL, size: 40, font: FONTE })] }),
    p(`${nome} · Período ${br(r.periodo[0])} a ${br(r.periodo[1])} · Gerado em ${geradoEm} por ${usuario}`, { alinhar: AlignmentType.CENTER, cor: "4A5568", tam: 20 }),
    titulo("1. Introdução"), p(textos.introducao[0]),
    titulo("2. Contexto histórico"), ...textos.introducao.slice(1).map((t) => p(t)),
    titulo("3. Resultado financeiro global"),
    tabela(["Indicador", "Valor"], [["Saldo inicial consolidado", moeda(r.global.saldoInicial)], ["Saldo final consolidado", moeda(r.global.saldoFinal)], ["Rendimento efetivo total", moeda(r.global.rendimento)], ["Rentabilidade simples", pct(r.global.rentabilidade)], ["Dias com rendimento", dias2(r.global.dias)], ["Impostos (IR)", moeda(r.global.ir)], ["Resgates", moeda(r.global.resgates)]]),
    titulo("4. Evolução mensal"),
    tabela(["Competência", "Dias", "Saldo inicial", "Rendimento", "Saldo final", "Rentab."], hist.map((h) => [h.rotulo + (h.parcial ? " (parcial)" : ""), dias2(h.dias), moeda(h.saldoInicial), moeda(h.rendimento), moeda(h.saldoFinal), pct(h.rentabilidade)]), hist.map((h, i) => (h.tipo === "subtotal" ? i : -1)).filter((i) => i >= 0)),
    titulo("5. Metodologia de capital equivalente"),
    p(`Fundo de referência: ${r.equivalente ? fantasia(r.equivalente.referencia) : "—"}. Para cada data com rendimento, rendimento equivalente = (rendimento do fundo ÷ saldo inicial do fundo na data) × saldo inicial do fundo de referência na mesma data. Datas em que a referência ainda não tinha movimentação documentada ficam fora da comparação. Os valores equivalentes não são rendimentos recebidos.`),
    titulo("6. Desempenho individual dos fundos"),
    tabela(["Fundo", "Período", "Dias", "Saldo inicial", "Rendimento", "Saldo final", "Rentab."], r.individuais.map(({ fundo, ind }) => [fundo.fantasia, `${br(ind.inicio)} a ${br(ind.fim)}`, dias2(ind.dias), moeda(ind.saldoInicial), moeda(ind.rendimento), moeda(ind.saldoFinal), pct(ind.rentabilidade)])),
    titulo("7. Comparativo consolidado"),
    tabela(["Competência / Fundo", "Efetivo", "Equivalente", "Rentab.", "Dif. referência", "Posição"], comparacao.flatMap((c) => c.linhas.map((l, i) => [`${i === 0 ? c.mes.slice(5) + "/" + c.mes.slice(0, 4) + " · " : ""}${l.fantasia}`, moeda(l.efetivo), moeda(l.equivalente), pct(l.rentabilidade), moeda(l.diferenca), l.posicao ? `${l.posicao}º` : "—"]))),
    titulo("8. Análise crítica"), p("Fatos calculados", { negrito: true, cor: AZUL }), ...textos.fatos.map((t) => p("• " + t)), p("Hipóteses explicativas (não comprovadas)", { negrito: true, cor: AZUL }), ...textos.hipoteses.map((t) => p("• " + t)),
    titulo("9. Conclusão gerencial"), ...textos.conclusao.map((t) => p(t)),
    titulo("10. Fontes e critérios metodológicos"),
    p(`Arquivos: ${arquivos.join("; ")}.`),
    p("Valores em centavos inteiros, sem ponto flutuante. Rendimento efetivo = rendimentos + estornos; IR e resgates alteram saldos e não são rendimentos. Saldo inicial = saldo imediatamente anterior à primeira movimentação do período; saldo final = saldo após a última. Rentabilidade simples = rendimento ÷ saldo inicial × 100, não composta nem anualizada. Dias com rendimento = datas distintas com rendimento; dias úteis consideram segunda a sexta, sem feriados. Lançamentos repetidos em extratos sobrepostos contam uma vez. O saldo de partida de cada fundo é o Vl. Aplicado informado no extrato mais antigo."),
    ...r.alertas.map((a) => p("• " + a.texto, { tam: 20 })),
  ];
  return new Document({
    creator: usuario, title: nome,
    styles: { default: { document: { run: { font: FONTE, size: CORPO } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1021, right: 1021, header: 567, footer: 567 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Bensaúde · Desempenho dos Fundos ANS", color: AZUL, size: 18, font: FONTE, bold: true })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: ["Pág. ", PageNumber.CURRENT, " de ", PageNumber.TOTAL_PAGES], size: 18, color: "4A5568", font: FONTE })] })] }) },
      children: filhos,
    }],
  });
}
export const blobRelatorioFundos = (d: DadosRelatorio) => Packer.toBlob(documentoFundos(d));
