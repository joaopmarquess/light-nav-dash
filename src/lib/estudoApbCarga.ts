import { hostinger } from "./hostingerClient";
import { planoOrFilter } from "./carteiraTabelas";
import { novaPropostaApb } from "./estudoApbNovaProposta";
import { PLANOS_ESTUDO_APB, beneficiariosAtivosEstudoApb, mensalidadesEstudoApb, dataPosicaoEstudoApb, resumoCarteiraEstudoApb, resumoSinistralidadeApb, type MovimentoSinistralidadeApb, type CarteiraEstudoApb, type CadastroEstudoApb } from "./estudoApb";

export async function carregarCarteiraEstudoApb(ate: number, signal: AbortSignal) {
  const ref = dataPosicaoEstudoApb(ate);
  const grupos = await Promise.all(PLANOS_ESTUDO_APB.map(async plano => {
    const rows: CarteiraEstudoApb[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await hostinger.from("view_ecarteira").select("cd_matricula,nr_cpf,cd_mat_alternativa,tp_linha,tp_plano,dt_vigencia_beneficiario,dt_desligamento,dt_reativacao,dt_nascimento,tp_acomodacao,tp_relacionamento,vl_tmm").eq("tp_plano", "SAUDE").or(planoOrFilter(plano)).order("cd_matricula").order("dt_vigencia_beneficiario").order("cd_mat_alternativa").range(offset, offset + 999).abortSignal(signal);
      if (error) throw error;
      rows.push(...(data ?? []) as CarteiraEstudoApb[]);
      if ((data ?? []).length < 1000) break;
    }
    return rows;
  }));
  const rows = grupos.flat();
  const ids = [...new Set(rows.map(r => r.cd_matricula))];
  const cad: CadastroEstudoApb[] = [];
  for (let offset = 0; offset < ids.length; offset += 300) {
    const { data, error } = await hostinger.from("beneficiarios").select("cd_matricula,nr_cpf,nm_beneficiario,dt_nascimento,tp_relacionamento").in("cd_matricula", ids.slice(offset, offset + 300)).abortSignal(signal);
    if (error) throw error;
    cad.push(...(data ?? []) as CadastroEstudoApb[]);
  }
  const planosPorMatricula: Record<string, string> = {};
  const matriculasPorId: Record<string, string> = {};
  for (const r of [...rows].sort((a, b) => String(a.dt_vigencia_beneficiario ?? "").localeCompare(String(b.dt_vigencia_beneficiario ?? "")))) {
    if (r.dt_vigencia_beneficiario && r.dt_vigencia_beneficiario.slice(0, 10) <= ref) planosPorMatricula[String(r.cd_matricula)] = String(r.cd_mat_alternativa).slice(0, 4);
    matriculasPorId[String(r.cd_matricula)] = String(r.cd_mat_alternativa);
  }
  return { ref, resumo: resumoCarteiraEstudoApb(rows, cad, ref), planosPorMatricula, matriculasPorId, beneficiarios: beneficiariosAtivosEstudoApb(rows, cad, ref), novaProposta: novaPropostaApb(rows, cad, ref), propostaAtual: novaPropostaApb(rows, cad, ref, "atual") };
}

export async function carregarSinistralidadeEstudoApb(de: number, ate: number, planosPorMatricula: Record<string, string>, signal: AbortSignal, matriculasPorId: Record<string, string>) {
  const ids = Object.keys(planosPorMatricula).map(Number);
  const rows: MovimentoSinistralidadeApb[] = [];
  for (let i = 0; i < ids.length; i += 300) {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await hostinger.from("view_eard_mensal").select("cd_matricula,vl_rec_cpp,vl_rec_copart,vl_rec_outros,vl_desp_consulta,vl_desp_urgencia,vl_desp_internacao,vl_desp_terapia,vl_desp_exame,vl_desp_outros").in("cd_matricula", ids.slice(i, i + 300)).gte("dt_competencia", de).lte("dt_competencia", ate).order("cd_matricula").order("dt_competencia").range(offset, offset + 999).abortSignal(signal);
      if (error) throw error;
      rows.push(...(data ?? []) as MovimentoSinistralidadeApb[]);
      if ((data ?? []).length < 1000) break;
    }
  }
  return { ...resumoSinistralidadeApb(rows, planosPorMatricula, matriculasPorId), mensalidades: mensalidadesEstudoApb(rows, matriculasPorId) };
}