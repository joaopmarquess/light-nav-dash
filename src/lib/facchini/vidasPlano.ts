import { hostinger } from "../hostingerClient";
import { consolidarCarteiraEstudoApb, ativoEstudoApbEm, type CarteiraEstudoApb } from "../estudoApb";
import { planoOrFilter, idadeEm, faixaIndex, FAIXAS_ANS } from "../carteiraTabelas";

export type LinhaVidasFaixa = { faixa: string; enf: number; apt: number; tit: number; dep: number; total: number };

/** Vidas ativas na data por faixa e acomodação (Prata = Enfermaria, Ouro = Apartamento), mesma regra do Estudo APB. */
export function vidasPorFaixa(rows: CarteiraEstudoApb[], plano: string, ref: string): LinhaVidasFaixa[] {
  const linhas = [...FAIXAS_ANS, "Sem faixa"].map(faixa => ({ faixa, enf: 0, apt: 0, tit: 0, dep: 0, total: 0 }));
  for (const r of consolidarCarteiraEstudoApb(rows, ref)) {
    if (!String(r.cd_mat_alternativa).startsWith(plano) || !ativoEstudoApbEm(r, ref)) continue;
    const l = linhas[r.dt_nascimento ? faixaIndex(idadeEm(r.dt_nascimento, ref)) : FAIXAS_ANS.length];
    const a = (r.tp_acomodacao ?? "").toUpperCase();
    if (a === "PRATA" || a === "ENFERMARIA") l.enf++; else if (a === "OURO" || a === "APARTAMENTO") l.apt++;
    if ((r.tp_relacionamento ?? "").toUpperCase().includes("TITULAR")) l.tit++; else l.dep++;
    l.total++;
  }
  return linhas.filter(l => l.faixa !== "Sem faixa" || l.total > 0);
}

export async function carregarVidasPlano(plano: string, ref: string, signal?: AbortSignal) {
  const rows: CarteiraEstudoApb[] = [];
  for (let o = 0; ; o += 1000) {
    let q = hostinger.from("view_ecarteira").select("cd_matricula,cd_mat_alternativa,tp_linha,tp_plano,dt_vigencia_beneficiario,dt_desligamento,dt_reativacao,dt_nascimento,tp_acomodacao,tp_relacionamento").eq("tp_plano", "SAUDE").or(planoOrFilter(plano)).order("cd_matricula").order("dt_vigencia_beneficiario").order("cd_mat_alternativa").range(o, o + 999);
    if (signal) q = q.abortSignal(signal);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...(data ?? []) as unknown as CarteiraEstudoApb[]);
    if ((data ?? []).length < 1000) break;
  }
  return vidasPorFaixa(rows, plano, ref);
}
