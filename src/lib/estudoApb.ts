import { normFaixa, type LinhaEmp } from "./sinistralidadeEmpresas";

export const PLANOS_ESTUDO_APB = ["2290", "2490", "2890"];
export interface LinhaEstudoRpc { plano: string; faixa: string; vidas: number; rec_cpp: number; rec_copart: number; rec_total: number; desp_total: number }
export function linhasEstudoApb(rows: LinhaEstudoRpc[]): LinhaEmp[] {
  return rows.filter(r => PLANOS_ESTUDO_APB.includes(r.plano)).map(r => ({ plano: r.plano, faixa: normFaixa(r.faixa), vidas: Number(r.vidas), recCpp: Number(r.rec_cpp), recCopart: Number(r.rec_copart), recTotal: Number(r.rec_total), despTotal: Number(r.desp_total) }));
}
export function periodoEstudoApb(ano: number, mes: number) {
  const fim = new Date(Date.UTC(ano, mes - 1, 1));
  const inicio = new Date(Date.UTC(ano - 1, mes - 1, 1));
  const texto = (d: Date) => `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
  return { de: inicio.getUTCFullYear() * 100 + inicio.getUTCMonth() + 1, ate: ano * 100 + mes, label: `${texto(inicio)} a ${texto(fim)}` };
}

export function periodoSelecionadoEstudoApb(de: string, ate: string, limite: string) {
  const valido = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  if (!valido(de) || !valido(ate)) throw new Error("Informe os meses De e Até.");
  if (de > ate) throw new Error("De deve ser anterior ou igual a Até.");
  if (ate > limite) throw new Error("Até não pode ultrapassar o último mês fechado.");
  const label = (v: string) => `${v.slice(5)}/${v.slice(0, 4)}`;
  return { de: Number(de.replace("-", "")), ate: Number(ate.replace("-", "")), label: `${label(de)} a ${label(ate)}` };
}