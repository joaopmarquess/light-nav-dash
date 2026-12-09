import { dataPosicaoEstudoApb } from "../estudoApb";

export const PERIODO_PADRAO_FACCHINI = { de: 202510, ate: 202609, label: "10/2025 a 09/2026" };
export type ModoVidasFacchini = "hoje" | "periodo";

export function mesFacchini(competencia: number) {
  return `${String(competencia % 100).padStart(2, "0")}/${Math.floor(competencia / 100)}`;
}

export function periodoFacchini(de: string, ate: string, limite?: number) {
  const converter = (v: string) => {
    const match = /^(0[1-9]|1[0-2])\/([1-9]\d{3})$/.exec(v.trim());
    if (!match) throw new Error("Informe De e Até no formato MM/AAAA.");
    return Number(match[2]) * 100 + Number(match[1]);
  };
  const inicio = converter(de), fim = converter(ate);
  if (inicio > fim) throw new Error("De deve ser anterior ou igual a Até.");
  if (limite != null && fim > limite) throw new Error(`Até não pode ultrapassar ${mesFacchini(limite)}, último mês fechado.`);
  return { de: inicio, ate: fim, label: `${mesFacchini(inicio)} a ${mesFacchini(fim)}` };
}

/** No Período = posição inclusiva no último dia do mês Até; Hoje = data atual. */
export function dataVidasFacchini(modo: ModoVidasFacchini, ate: number, hoje: string) {
  return modo === "hoje" ? hoje : dataPosicaoEstudoApb(ate);
}