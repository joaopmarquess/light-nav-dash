/** Posições patrimoniais MV; o plano existente usa 23 (PNC) e 25 (PL). */
export const GRUPOS_BALANCO = [
  { codigo: "12", nome: "Ativo Circulante", lado: "ativo" },
  { codigo: "13", nome: "Ativo Não Circulante", lado: "ativo" },
  { codigo: "21", nome: "Passivo Circulante", lado: "passivo" },
  { codigo: "23", nome: "Passivo Não Circulante", lado: "passivo" },
  { codigo: "25", nome: "Patrimônio Líquido", lado: "passivo" },
] as const;
export type PlanoBalanco = { _9d: number | string; conta: string; n2: string | null; n3: string | null; n4: string | null; n5: string | null; n6: string | null; n7: string | null; n8: string | null; n9: string | null };
export type SaldoBalanco = { cd_conta_contabil: number | string; vl_saldo_final: number | string | null; nr_ano: number; nr_mes: number };
export type NoBalanco = { codigo: string; nome: string; saldo: number | null; filhos: NoBalanco[] };
export type ResumoBalanco = ReturnType<typeof resumirBalanco>;
export const moedaBalanco = (v: number | null) => v === null ? "—" : `${v < 0 ? "-" : ""}R$ ${Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const numeroBalanco = (v: number | null) => v === null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const percentualBalanco = (v: number | null) => v === null ? "—" : `${numeroBalanco(v * 100)}%`;
export const rotuloCompetenciaBalanco = (c: string) => `${c.slice(5, 7)}/${c.slice(0, 4)}`;
const centavos = (v: number) => Math.round(v * 100);
const valorSaldo = (v: SaldoBalanco["vl_saldo_final"]) => v === null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
const soma = (...valores: (number | null)[]) => valores.some(v => v === null) ? null : valores.reduce<number>((s, v) => s + centavos(v ?? 0), 0) / 100;
const dividir = (a: number | null, b: number | null) => a === null || b === null || b === 0 ? null : a / b;

export function validarPlanoBalanco(plano: PlanoBalanco[]) {
  for (const grupo of GRUPOS_BALANCO) {
    if (!plano.some(p => p.n2?.split("|")[0] === grupo.codigo)) throw new Error(`Grupo ${grupo.codigo} – ${grupo.nome} não encontrado no plano de contas.`);
  }
}

/** Cada linha 9D é somada uma única vez em cada ancestral; contas sintéticas e de resultado são excluídas. */
export function montarBalanco(plano: PlanoBalanco[], linhas: SaldoBalanco[]): NoBalanco[] {
  validarPlanoBalanco(plano);
  const contas = new Map(plano.map(p => [String(p._9d), p]));
  const raizes: NoBalanco[] = GRUPOS_BALANCO.map(g => ({ codigo: g.codigo, nome: g.nome, saldo: null, filhos: [] }));
  const nos = new Map(raizes.map(n => [n.codigo, n]));
  for (const linha of linhas) {
    const codigo = String(linha.cd_conta_contabil);
    if (codigo.length !== 9 || !GRUPOS_BALANCO.some(g => codigo.startsWith(g.codigo))) continue;
    const p = contas.get(codigo);
    if (!p) throw new Error(`Conta ${codigo} sem correspondência no plano de contas; balanço não agregado.`);
    const saldo = valorSaldo(linha.vl_saldo_final);
    if (saldo === null) throw new Error(`Saldo final ausente ou inválido na conta ${codigo}.`);
    const raiz = nos.get(codigo.slice(0, 2));
    if (!raiz) continue;
    raiz.saldo = soma(raiz.saldo ?? 0, saldo);
    let pai = raiz;
    const caminho = [p.n3, p.n4, p.n5, p.n6, p.n7, p.n8, p.n9]
      .flatMap(v => {
        if (!v || !v.includes("|")) return [];
        const [c, ...nome] = v.split("|");
        return /^\d{3,9}$/.test(c) && codigo.startsWith(c) ? [{ codigo: c, nome: nome.join("|") }] : [];
      });
    if (!caminho.some(n => n.codigo === codigo)) caminho.push({ codigo, nome: p.conta });
    const vistos = new Set([raiz.codigo]);
    for (const item of caminho.sort((a, b) => a.codigo.length - b.codigo.length)) {
      if (vistos.has(item.codigo)) continue;
      vistos.add(item.codigo);
      let no = nos.get(item.codigo);
      if (!no) { no = { ...item, saldo: null, filhos: [] }; nos.set(item.codigo, no); pai.filhos.push(no); }
      no.saldo = soma(no.saldo ?? 0, saldo);
      pai = no;
    }
  }
  const ordenar = (ns: NoBalanco[]) => { ns.sort((a, b) => a.codigo.localeCompare(b.codigo)); ns.forEach(n => ordenar(n.filhos)); };
  ordenar(raizes);
  return raizes;
}

export function resumirBalanco(grupos: Pick<NoBalanco, "codigo" | "saldo">[]) {
  const valor = (codigo: string) => grupos.find(g => g.codigo === codigo)?.saldo ?? null;
  const ac = valor("12"), anc = valor("13"), pc = valor("21"), pnc = valor("23"), pl = valor("25");
  const ativo = soma(ac, anc), exigivel = soma(pc, pnc), passivoPL = soma(pc, pnc, pl);
  return { ac, anc, pc, pnc, pl, ativo, exigivel, passivoPL, diferenca: ativo === null || passivoPL === null ? null : soma(ativo, -passivoPL), liquidez: dividir(ac, pc), capitalGiro: ac === null || pc === null ? null : soma(ac, -pc), participacaoPL: dividir(pl, ativo), endividamento: dividir(exigivel, ativo), curtoPrazo: dividir(pc, ativo) };
}

export function variacaoBalanco(atual: number | null, anterior: number | null) {
  const valor = atual === null || anterior === null ? null : soma(atual, -anterior);
  return { valor, percentual: valor === null || anterior === null || anterior === 0 ? null : valor / Math.abs(anterior) };
}

/** Histórico usa exclusivamente as cinco posições 2D reais, nunca soma saldos entre competências. */
export function historicoBalanco(linhas: SaldoBalanco[]) {
  const porMes = new Map<string, Map<string, number>>();
  for (const r of linhas) {
    const codigo = String(r.cd_conta_contabil);
    if (!GRUPOS_BALANCO.some(g => g.codigo === codigo)) continue;
    const valor = valorSaldo(r.vl_saldo_final);
    if (valor === null) throw new Error(`Saldo final ausente na conta ${codigo}, ${r.nr_mes}/${r.nr_ano}.`);
    const key = `${r.nr_ano}-${String(r.nr_mes).padStart(2, "0")}`;
    const grupos = porMes.get(key) ?? new Map<string, number>();
    if (grupos.has(codigo)) throw new Error(`Mais de uma posição 2D para a conta ${codigo} em ${rotuloCompetenciaBalanco(key)}; empresa não identificável na fonte.`);
    grupos.set(codigo, valor); porMes.set(key, grupos);
  }
  return [...porMes].sort(([a], [b]) => a.localeCompare(b)).map(([competencia, grupos]) => ({ competencia, ...resumirBalanco([...grupos].map(([codigo, saldo]) => ({ codigo, saldo }))) }));
}

export function analiseBalanco(r: ResumoBalanco): string[] {
  const observacoes: string[] = [];
  if (r.participacaoPL !== null) observacoes.push(`O Patrimônio Líquido representa ${percentualBalanco(r.participacaoPL)} do Ativo Total.`);
  if (r.liquidez !== null) observacoes.push(`O Ativo Circulante equivale a ${numeroBalanco(r.liquidez)} vez(es) o Passivo Circulante.`);
  if (r.capitalGiro !== null) observacoes.push(`O Capital de Giro Líquido é ${r.capitalGiro > 0 ? "positivo" : r.capitalGiro < 0 ? "negativo" : "nulo"} em ${moedaBalanco(r.capitalGiro)}.`);
  if (r.curtoPrazo !== null) observacoes.push(`${percentualBalanco(r.curtoPrazo)} do Ativo Total corresponde, em valor, às obrigações classificadas no curto prazo.`);
  if (r.endividamento !== null) observacoes.push(`O Passivo Exigível corresponde a ${percentualBalanco(r.endividamento)} do Ativo Total.`);
  return observacoes;
}