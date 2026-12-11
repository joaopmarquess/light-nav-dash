import { hostinger } from "../hostingerClient";
import { consolidarCarteiraEstudoApb, ativoEstudoApbEm, type CarteiraEstudoApb } from "../estudoApb";
import { planoOrFilter, idadeEm, faixaIndex, FAIXAS_ANS } from "../carteiraTabelas";
import { despesasPorBeneficiario, ehTitular, type MovimentoDespesa, type CadastroDespesa } from "./despesasBeneficiarios";
import { carregarUltimaCompetenciaValida } from "../sinistralidadeValida";
import { mesFacchini, periodoFacchini } from "./periodo";
import { exposicaoPeriodo, type ExposicaoPeriodo } from "./custoAjustado";
export { ehTitular } from "./despesasBeneficiarios";

/** Cópia literal de 3008.XLS (vigência 202602), por faixa na ordem de FAIXAS_ANS. */
export const PRECOS_3008 = {
  vigencia: "02/2026",
  enf: [88.76, 103.58, 120.87, 133.2, 155.44, 177.66, 206.75, 257.82, 360.12, 532.44],
  apt: [133.13, 155.35, 181.29, 199.77, 233.12, 266.45, 310.07, 386.65, 540.08, 798.5],
};

export type LinhaVidasFaixa = { faixa: string; vlEnf: number | null; vlApt: number | null; enf: number; apt: number; tit: number; dep: number; total: number; somaIdTit: number; somaIdDep: number };

/** Vidas ativas na data por faixa e acomodação (Prata = Enfermaria, Ouro = Apartamento), mesma regra do Estudo APB. */
export type VisaoVinculo = "todos" | "titular" | "dependente";
const VISOES: VisaoVinculo[] = ["todos", "titular", "dependente"];

export function vidasPorFaixa(rows: CarteiraEstudoApb[], plano: string, ref: string, visao: VisaoVinculo = "todos"): LinhaVidasFaixa[] {
  const linhas = [...FAIXAS_ANS, "Sem faixa"].map((faixa, i) => ({ faixa, vlEnf: PRECOS_3008.enf[i] ?? null, vlApt: PRECOS_3008.apt[i] ?? null, enf: 0, apt: 0, tit: 0, dep: 0, total: 0, somaIdTit: 0, somaIdDep: 0 }));
  for (const r of consolidarCarteiraEstudoApb(rows, ref)) {
    if (!String(r.cd_mat_alternativa).startsWith(plano) || !ativoEstudoApbEm(r, ref)) continue;
    if (visao !== "todos" && ehTitular(r.tp_relacionamento) !== (visao === "titular")) continue;
    const l = linhas[r.dt_nascimento ? faixaIndex(idadeEm(r.dt_nascimento, ref)) : FAIXAS_ANS.length];
    const a = (r.tp_acomodacao ?? "").toUpperCase();
    if (a === "PRATA" || a === "ENFERMARIA") l.enf++; else if (a === "OURO" || a === "APARTAMENTO") l.apt++;
    const id = r.dt_nascimento ? idadeEm(r.dt_nascimento, ref) : 0;
    if (ehTitular(r.tp_relacionamento)) { l.tit++; l.somaIdTit += id; } else { l.dep++; l.somaIdDep += id; }
    l.total++;
  }
  return linhas.filter(l => l.faixa !== "Sem faixa" || l.total > 0);
}

async function carregarCarteiraPlano(plano: string, signal?: AbortSignal) {
  const rows: CarteiraEstudoApb[] = [];
  for (let o = 0; ; o += 1000) {
    let q = hostinger.from("view_ecarteira").select("cd_matricula,cd_mat_alternativa,tp_linha,tp_plano,dt_vigencia_beneficiario,dt_desligamento,dt_reativacao,dt_nascimento,tp_acomodacao,tp_relacionamento").eq("tp_plano", "SAUDE").or(planoOrFilter(plano)).order("cd_matricula").order("dt_vigencia_beneficiario").order("cd_mat_alternativa").range(o, o + 999);
    if (signal) q = q.abortSignal(signal);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...(data ?? []) as unknown as CarteiraEstudoApb[]);
    if ((data ?? []).length < 1000) break;
  }
  return rows;
}

export async function carregarVidasPlano(plano: string, ref: string, signal?: AbortSignal) {
  const rows = await carregarCarteiraPlano(plano, signal);
  return Object.fromEntries(VISOES.map(v => [v, vidasPorFaixa(rows, plano, ref, v)])) as Record<VisaoVinculo, LinhaVidasFaixa[]>;
}

/** Vidas-mês e matrículas expostas no período (AAAAMM), por vínculo. */
export async function carregarExposicaoPlano(plano: string, de: number, ate: number, signal?: AbortSignal) {
  const rows = await carregarCarteiraPlano(plano, signal);
  return Object.fromEntries(VISOES.map(v => [v, exposicaoPeriodo(rows, plano, de, ate, v)])) as Record<VisaoVinculo, ExposicaoPeriodo>;
}

/** Índice da faixa ANS pela idade inicial de ds_faixa_etaria ("44 a 48 anos" → 44 a 48). */
export function indiceFaixaEard(ds: string | null) {
  const ini = Number(String(ds ?? "").match(/\d+/)?.[0]);
  return Number.isFinite(ini) && ds ? faixaIndex(ini) : FAIXAS_ANS.length;
}

/** Receitas (cpp + copart + outros) e despesas (seis categorias) do plano por faixa em view_eard_mensal, competências de..até (AAAAMM). */
export async function carregarReceitasPlano(plano: number, de: number, ate: number, signal?: AbortSignal, ref = new Date().toISOString().slice(0, 10)) {
  const ultima = await carregarUltimaCompetenciaValida();
  if (!ultima) throw new Error("Não foi possível identificar o último mês fechado da sinistralidade.");
  periodoFacchini(mesFacchini(de), mesFacchini(ate), ultima.ano * 100 + ultima.mes);
  if (signal?.aborted) throw new DOMException("Consulta cancelada", "AbortError");
  const vazio = () => ({ cpp: Array(FAIXAS_ANS.length + 1).fill(0) as number[], copart: Array(FAIXAS_ANS.length + 1).fill(0) as number[], rec: Array(FAIXAS_ANS.length + 1).fill(0) as number[], desp: Array(FAIXAS_ANS.length + 1).fill(0) as number[] });
  const res: Record<VisaoVinculo, { cpp: number[]; copart: number[]; rec: number[]; desp: number[] }> = { todos: vazio(), titular: vazio(), dependente: vazio() };
  const movimentos: MovimentoDespesa[] = [];
  for (let o = 0; ; o += 1000) {
    let q = hostinger.from("view_eard_mensal").select("cd_matricula,dt_competencia,nm_beneficiario,nr_idade_atual,ds_faixa_etaria,tp_relacionamento,vl_rec_cpp,vl_rec_copart,vl_rec_outros,vl_desp_consulta,vl_desp_urgencia,vl_desp_internacao,vl_desp_terapia,vl_desp_exame,vl_desp_outros").eq("cd_plano_alternativo", plano).gte("dt_competencia", de).lte("dt_competencia", ate).order("cd_matricula").order("dt_competencia").range(o, o + 999);
    if (signal) q = q.abortSignal(signal);
    const { data, error } = await q;
    if (error) throw error;
    movimentos.push(...(data ?? []) as MovimentoDespesa[]);
    for (const r of (data ?? []) as any[]) {
      const i = indiceFaixaEard(r.ds_faixa_etaria);
      const d = ["consulta", "urgencia", "internacao", "terapia", "exame", "outros"].reduce((a, c) => a + Number(r[`vl_desp_${c}`] ?? 0), 0);
      const rc = Number(r.vl_rec_cpp ?? 0) + Number(r.vl_rec_copart ?? 0) + Number(r.vl_rec_outros ?? 0);
      for (const v of ["todos", ehTitular(r.tp_relacionamento) ? "titular" : "dependente"] as VisaoVinculo[]) { res[v].cpp[i] += Number(r.vl_rec_cpp ?? 0); res[v].copart[i] += Number(r.vl_rec_copart ?? 0); res[v].rec[i] += rc; res[v].desp[i] += d; }
    }
    if ((data ?? []).length < 1000) break;
  }
  const ids = [...new Set(movimentos.map(r => r.cd_matricula))];
  const cadastros: CadastroDespesa[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    for (let offset = 0; ; offset += 1000) {
      let q = hostinger.from("beneficiarios").select("cd_matricula,cd_mat_alternativa,dt_nascimento").in("cd_matricula", ids.slice(i, i + 200)).order("cd_matricula").order("cd_mat_alternativa").range(offset, offset + 999);
      if (signal) q = q.abortSignal(signal);
      const { data, error } = await q;
      if (error) throw error;
      cadastros.push(...(data ?? []) as CadastroDespesa[]);
      if ((data ?? []).length < 1000) break;
    }
  }
  const beneficiarios = {
    todos: despesasPorBeneficiario(movimentos, cadastros, ref),
    titular: despesasPorBeneficiario(movimentos, cadastros, ref, "titular"),
    dependente: despesasPorBeneficiario(movimentos, cadastros, ref, "dependente"),
  };
  return { porFaixa: res, beneficiarios };
}
