import { hostinger } from "./hostingerClient";
import { planoOrFilter } from "./carteiraTabelas";
import { PLANOS_ESTUDO_APB, dataPosicaoEstudoApb, resumoCarteiraEstudoApb, type CarteiraEstudoApb, type CadastroEstudoApb } from "./estudoApb";

export async function carregarCarteiraEstudoApb(ate: number, signal: AbortSignal) {
  const ref = dataPosicaoEstudoApb(ate);
  const grupos = await Promise.all(PLANOS_ESTUDO_APB.map(async plano => {
    const rows: CarteiraEstudoApb[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await hostinger.from("view_ecarteira").select("cd_matricula,cd_mat_alternativa,dt_momento,dt_vigencia_beneficiario,dt_desligamento,dt_reativacao,dt_nascimento,tp_acomodacao,tp_relacionamento,vl_tmm").eq("tp_plano", "SAUDE").or(planoOrFilter(plano)).lte("dt_vigencia_beneficiario", ref).order("cd_matricula").order("dt_momento").range(offset, offset + 999).abortSignal(signal);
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
    const { data, error } = await hostinger.from("beneficiarios").select("cd_matricula,dt_nascimento,tp_relacionamento").in("cd_matricula", ids.slice(offset, offset + 300)).abortSignal(signal);
    if (error) throw error;
    cad.push(...(data ?? []) as CadastroEstudoApb[]);
  }
  return { ref, resumo: resumoCarteiraEstudoApb(rows, cad, ref) };
}