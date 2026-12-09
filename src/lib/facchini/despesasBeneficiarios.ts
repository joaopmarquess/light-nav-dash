import { idadeEm } from "../carteiraTabelas";

export const ehTitular = (rel: string | null | undefined) => (rel ?? "").toUpperCase().includes("TITULAR");
export type MovimentoDespesa = {
  cd_matricula: number; dt_competencia: number; nm_beneficiario?: string | null;
  tp_relacionamento?: string | null; nr_idade_atual?: number | null;
  vl_rec_cpp?: number | string | null; vl_rec_copart?: number | string | null; vl_rec_outros?: number | string | null;
  vl_desp_internacao?: number | string | null; vl_desp_terapia?: number | string | null;
  vl_desp_exame?: number | string | null; vl_desp_consulta?: number | string | null;
  vl_desp_urgencia?: number | string | null; vl_desp_outros?: number | string | null;
};
export type CadastroDespesa = { cd_matricula: number; cd_mat_alternativa?: string | null; dt_nascimento?: string | null };
export type DespesaBeneficiario = {
  id: number; matricula: string; nome: string; titular: boolean; idade: number | null;
  internacao: number; terapia: number; exames: number; consultas: number; emergencias: number;
  outras: number; total: number; receitas: number; sinistralidade: number | null;
};

export const CAMPOS_DESPESA_FACCHINI = ["internacao", "terapia", "exames", "consultas", "emergencias", "outras", "total"] as const;

/** Top 10 após o filtro de vínculo; somas dos grupos sem médias de percentuais. */
export function gruposDespesasFacchini(linhas: DespesaBeneficiario[], visao: "todos" | "titular" | "dependente") {
  const ordenadas = linhas.filter(l => visao === "todos" || l.titular === (visao === "titular")).slice().sort((a, b) => b.total - a.total || a.matricula.localeCompare(b.matricula));
  return [{ nome: "Top 10", linhas: ordenadas.slice(0, 10) }, { nome: "Demais", linhas: ordenadas.slice(10) }].map(g => {
    const totais = CAMPOS_DESPESA_FACCHINI.map(c => g.linhas.reduce((s, l) => s + l[c], 0));
    const receitas = g.linhas.reduce((s, l) => s + l.receitas, 0);
    return { ...g, totais, sinistralidade: receitas ? totais[6] / receitas * 100 : null };
  });
}

/** Preserva todos os valores mensais e calcula a razão entre as somas por beneficiário. */
export function despesasPorBeneficiario(rows: MovimentoDespesa[], cadastros: CadastroDespesa[], ref: string, visao: "todos" | "titular" | "dependente" = "todos"): DespesaBeneficiario[] {
  const cadastro = new Map(cadastros.map(c => [String(c.cd_matricula), c]));
  const grupos = new Map<number, { linha: DespesaBeneficiario; competencia: number }>();
  for (const r of rows) {
    if (visao !== "todos" && ehTitular(r.tp_relacionamento) !== (visao === "titular")) continue;
    let g = grupos.get(r.cd_matricula);
    if (!g) {
      const c = cadastro.get(String(r.cd_matricula));
      g = { competencia: -1, linha: { id: r.cd_matricula, matricula: c?.cd_mat_alternativa || `MV ${r.cd_matricula}`, nome: "—", titular: false, idade: null, internacao: 0, terapia: 0, exames: 0, consultas: 0, emergencias: 0, outras: 0, total: 0, receitas: 0, sinistralidade: null } };
      grupos.set(r.cd_matricula, g);
    }
    const l = g.linha;
    if (Number(r.dt_competencia) >= g.competencia) {
      const c = cadastro.get(String(r.cd_matricula));
      l.nome = r.nm_beneficiario || "—";
      l.titular = ehTitular(r.tp_relacionamento);
      l.idade = c?.dt_nascimento ? idadeEm(c.dt_nascimento, ref) : r.nr_idade_atual == null ? null : Number(r.nr_idade_atual);
      g.competencia = Number(r.dt_competencia);
    }
    l.internacao += Number(r.vl_desp_internacao ?? 0);
    l.terapia += Number(r.vl_desp_terapia ?? 0);
    l.exames += Number(r.vl_desp_exame ?? 0);
    l.consultas += Number(r.vl_desp_consulta ?? 0);
    l.emergencias += Number(r.vl_desp_urgencia ?? 0);
    l.outras += Number(r.vl_desp_outros ?? 0);
    l.receitas += Number(r.vl_rec_cpp ?? 0) + Number(r.vl_rec_copart ?? 0) + Number(r.vl_rec_outros ?? 0);
  }
  return [...grupos.values()].map(({ linha: l }) => {
    l.total = l.internacao + l.terapia + l.exames + l.consultas + l.emergencias + l.outras;
    l.sinistralidade = l.receitas ? l.total / l.receitas * 100 : null;
    return l;
  }).filter(l => l.total > 0).sort((a, b) => b.total - a.total || a.matricula.localeCompare(b.matricula));
}
