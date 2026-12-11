/** Textos executivos determinísticos (tela e Word) montados só com os resultados calculados. */
import { br, moeda, nomeMes, pct, ranking, taxa, type ResultadoFundos } from "./calculo";
import { fantasia } from "./extrato";

export function comparacaoFundos(r: ResultadoFundos) {
  const eq = r.equivalente; if (!eq) return [];
  return r.meses.map((m) => {
    const linhas = eq.porFundo.map((p) => {
      const pm = p.porMes.find((x) => x.mes === m)!; const ind = r.porFundo.find((x) => x.fundo.codigo === p.codigo)?.meses.find((x) => x.mes === m)?.ind;
      return { codigo: p.codigo, fantasia: fantasia(p.codigo), dias: pm.dias, efetivo: ind?.rendimento ?? null, equivalente: pm.dias ? pm.equivalente : null, rentabilidade: ind?.rentabilidade ?? null };
    }).filter((l) => l.efetivo !== null);
    const ref = linhas.find((l) => l.codigo === eq.referencia);
    const rk = ranking(linhas.map((l) => ({ codigo: l.codigo, valor: l.equivalente })));
    return { mes: m, linhas: linhas.map((l) => ({ ...l, diferenca: l.equivalente !== null && ref?.equivalente != null ? l.equivalente - ref.equivalente : null, posicao: linhas.filter((x) => x.equivalente !== null).length > 1 ? rk[l.codigo] ?? null : null })) };
  }).filter((m) => m.linhas.length);
}

export function textosFundos(r: ResultadoFundos) {
  const g = r.global; const red = r.redistribuicao; const eq = r.equivalente;
  const novos = r.fundos.filter((f) => f.codigo !== "7");
  const introducao = [
    "Este acompanhamento reúne, a partir dos extratos importados do sistema MV, os saldos e rendimentos dos Fundos ANS do Bensaúde, isto é, das aplicações vinculadas às garantias financeiras exigidas pela ANS, para permitir sua análise e comparação periódicas.",
    `Entre ${br(r.periodo[0])} e ${red ? br(red.data) : br(r.periodo[1])}, os recursos estiveram concentrados no Santander ANS #1.` +
      (red ? ` Em ${br(red.data)}, os extratos registram o resgate de ${moeda(-red.resgate)} nesse fundo, com IR de ${moeda(-red.ir)} no mesmo dia, e as primeiras movimentações de ${novos.map((f) => `${f.fantasia} em ${br(f.primeiraData!)}`).join(" e ")}.` : ""),
    "Como os fundos passaram a ter capitais diferentes, a comparação direta dos rendimentos em reais não basta; por isso, além dos rendimentos efetivos, a análise apresenta rendimentos por capital equivalente, que são uma medida comparativa e não valores recebidos.",
    "A mesma matriz de cálculo é reaplicada sempre que novos extratos são importados, de modo que cada versão do relatório registre os arquivos, critérios e resultados utilizados.",
  ];
  const fatos: string[] = []; const hipoteses: string[] = [];
  if (eq && eq.comparaveis > 1) {
    const ps = eq.porFundo.filter((p) => p.dias.length);
    const porEf = [...ps].sort((a, b) => b.acumuladoEfetivo - a.acumuladoEfetivo); const porEq = [...ps].sort((a, b) => b.acumulado - a.acumulado);
    fatos.push(`Desde ${br(eq.desde!)}, quando há saldo de referência, o maior rendimento efetivo foi do ${fantasia(porEf[0].codigo)} (${moeda(porEf[0].acumuladoEfetivo)}), resultado também influenciado pelo capital aplicado.`);
    fatos.push(`Por capital equivalente ao ${fantasia(eq.referencia)}, a maior rentabilidade foi do ${fantasia(porEq[0].codigo)} (${moeda(porEq[0].acumulado)}) e o menor desempenho do ${fantasia(porEq.at(-1)!.codigo)} (${moeda(porEq.at(-1)!.acumulado)}), diferença de ${moeda(porEq[0].acumulado - porEq.at(-1)!.acumulado)} no período comparável.`);
  }
  const meses = r.historico.filter((h) => h.tipo !== "detalhe" && !h.parcial && h.rentabilidade !== null);
  if (meses.length > 1) {
    const s = [...meses].sort((a, b) => b.rentabilidade! - a.rentabilidade!);
    fatos.push(`Entre os meses completos, a maior rentabilidade simples consolidada foi em ${s[0].rotulo.replace("D) Subtotal de ", "")} (${pct(s[0].rentabilidade)}) e a menor em ${s.at(-1)!.rotulo.replace("D) Subtotal de ", "")} (${pct(s.at(-1)!.rentabilidade)}).`);
  }
  if (red) fatos.push(`Evento extraordinário: em ${br(red.data)} o Santander ANS #1 teve resgate de ${moeda(-red.resgate)}, IR de ${moeda(-red.ir)} e rendimento de ${moeda(red.rendimentoDia)}; a partir daí seu saldo e, portanto, seus rendimentos diários em reais são menores.`);
  const irMeses = [...new Set(r.fundos.flatMap((f) => f.lancamentos.filter((l) => l.tipo === "ir").map((l) => l.data.slice(0, 7))))].sort();
  if (irMeses.length) {
    fatos.push(`Houve débitos de IR em ${irMeses.map(nomeMes).join(", ")}; eles reduzem os saldos, mas não entram no rendimento.`);
    hipoteses.push("Hipótese, não confirmada pelos extratos: parte dos débitos de IR pode decorrer da tributação periódica dos fundos; a confirmação depende dos informes dos bancos.");
  }
  const est = r.fundos.flatMap((f) => f.lancamentos.filter((l) => l.tipo === "estorno").map((l) => ({ f, l })));
  if (est.length) fatos.push(`Foram registrados ${est.length} estornos de rendimento (${est.map(({ f, l }) => `${f.fantasia} ${br(l.data)} ${moeda(l.valor)}`).join("; ")}), já descontados dos rendimentos.`);
  hipoteses.push("As oscilações mensais também refletem a quantidade de datas com rendimento em cada mês; o relatório não atribui outras causas sem evidência nos extratos.");
  const conclusao = [
    `No período de ${br(r.periodo[0])} a ${br(r.periodo[1])}, o rendimento efetivo total foi de ${moeda(g.rendimento)}, com saldo consolidado passando de ${moeda(g.saldoInicial)} para ${moeda(g.saldoFinal)} (rentabilidade simples de ${pct(g.rentabilidade)} sobre o saldo inicial, não anualizada nem composta).`,
    `A evolução mensal mostra ${r.historico.filter((h) => h.tipo !== "detalhe").length} competências com dados${r.historico.some((h) => h.parcial) ? ", algumas parciais por cobertura dos extratos" : ""}.`,
    ...(eq && eq.comparaveis > 1 ? [`Na comparação por capital equivalente ao ${fantasia(eq.referencia)}, o desempenho deve ser lido pelos valores equivalentes acumulados, que não representam rendimentos recebidos.`] : []),
    `Pontos críticos: ${r.alertas.filter((a) => a.tipo !== "ignorado").length} alertas de conferência, incluindo lançamentos com descrição a conferir e sobreposição de extratos.`,
    "Recomenda-se importar mensalmente os extratos completos de cada fundo, conferir os lançamentos marcados e gerar nova versão do relatório; esta análise não recomenda transferências de recursos.",
  ];
  return { introducao, fatos, hipoteses, conclusao };
}
export { taxa };
