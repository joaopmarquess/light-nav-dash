import { fetchAll, loadMesesDemonstracoes } from "./dreHostinger";
import { GRUPOS_BALANCO, historicoBalanco, montarBalanco, validarPlanoBalanco, type PlanoBalanco, type SaldoBalanco } from "./balancoPatrimonial";
export const FONTE_BALANCO = "demonstracoes_contabeis_oracle_mv";
const ordemSaldo = (q: any) => q.order("nr_ano").order("nr_mes").order("cd_conta_contabil").order("vl_saldo_final").order("vl_debito").order("vl_credito");
export async function carregarCatalogoBalanco() {
  const anoAtual = new Date().getUTCFullYear();
  const [plano, saldos, mesesFechados]: [PlanoBalanco[], SaldoBalanco[], number[]] = await Promise.all([
    fetchAll("plano_contas_icontabil", q => q.select("_9d,conta,n2,n3,n4,n5,n6,n7,n8,n9").order("_9d").order("conta")),
    fetchAll(FONTE_BALANCO, q => ordemSaldo(q.select("cd_conta_contabil,nr_ano,nr_mes,vl_saldo_final,vl_debito,vl_credito").in("cd_conta_contabil", GRUPOS_BALANCO.map(g => Number(g.codigo))))),
    loadMesesDemonstracoes(anoAtual),
  ]);
  validarPlanoBalanco(plano);
  const historico = historicoBalanco(saldos);
  if (!historico.length) throw new Error("Não há competências patrimoniais disponíveis no balancete MV.");
  const corte = mesesFechados.length ? `${anoAtual}-${String(Math.max(...mesesFechados)).padStart(2, "0")}` : `${anoAtual - 1}-12`;
  const competenciaInicial = historico.filter(h => h.competencia <= corte).at(-1)?.competencia ?? historico[0].competencia;
  return { plano, historico, competenciaInicial, corte };
}
export async function carregarPosicaoBalanco(plano: PlanoBalanco[], competencia: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) throw new Error("Selecione uma competência válida.");
  const [ano, mes] = competencia.split("-").map(Number);
  const linhas: SaldoBalanco[] = await fetchAll(FONTE_BALANCO, q => ordemSaldo(q.select("cd_conta_contabil,nr_ano,nr_mes,vl_saldo_final,vl_debito,vl_credito")
    .eq("nr_ano", ano).eq("nr_mes", mes).gte("cd_conta_contabil", 100000000).lt("cd_conta_contabil", 300000000)));
  if (!linhas.length) throw new Error(`Não há contas patrimoniais 9D disponíveis para ${mes}/${ano}.`);
  return montarBalanco(plano, linhas);
}

/** Contas 13D somente no detalhe; nunca incorporadas novamente aos totais 9D. */
export async function carregarAnaliticasBalanco(conta9: string, competencia: string) {
  if (!/^\d{9}$/.test(conta9) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) throw new Error("Conta ou competência inválida.");
  const [ano, mes] = competencia.split("-").map(Number);
  const inicio = Number(`${conta9}0000`), fim = Number(`${conta9}9999`);
  const [saldos, plano] = await Promise.all([
    fetchAll(FONTE_BALANCO, q => ordemSaldo(q.select("cd_conta_contabil,nr_ano,nr_mes,vl_saldo_final,vl_debito,vl_credito").eq("nr_ano", ano).eq("nr_mes", mes).gte("cd_conta_contabil", inicio).lte("cd_conta_contabil", fim))),
    fetchAll("plano_contas_contabeis", q => q.select("cd_conta_contabil,ds_conta_contabil,tp_conta").gte("cd_conta_contabil", inicio).lte("cd_conta_contabil", fim).order("cd_conta_contabil").order("ds_conta_contabil").order("tp_conta")),
  ]);
  const nomes = new Map(plano.map(p => [String(p.cd_conta_contabil), p]));
  return saldos.map(r => {
    const p = nomes.get(String(r.cd_conta_contabil));
    if (r.vl_saldo_final === null || !Number.isFinite(Number(r.vl_saldo_final))) throw new Error(`Saldo analítico ausente na conta ${r.cd_conta_contabil}.`);
    return { codigo: String(r.cd_conta_contabil), nome: p?.ds_conta_contabil ?? "Descrição não disponível", saldo: Number(r.vl_saldo_final), filhos: [] };
  });
}