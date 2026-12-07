import { normFaixa, type LinhaEmp } from "./sinistralidadeEmpresas";
import { idadeEm, faixaIndex, FAIXAS_ANS } from "./carteiraTabelas";

export const PLANOS_ESTUDO_APB = ["2290", "2490", "2890"];
export const PERIODO_PADRAO_ESTUDO_APB = { de: 202609, ate: 202609, label: "09/2026 a 09/2026" };
export type MovimentoSinistralidadeApb = {
  cd_matricula: number; vl_rec_cpp: number | null; vl_rec_copart: number | null; vl_rec_outros: number | null;
  vl_desp_consulta: number | null; vl_desp_urgencia: number | null; vl_desp_internacao: number | null;
  vl_desp_terapia: number | null; vl_desp_exame: number | null; vl_desp_outros: number | null;
};
export function resumoSinistralidadeApb(rows: MovimentoSinistralidadeApb[], planosPorMatricula: Record<string, string>, matriculasPorId: Record<string, string>) {
  const somar = (movimentos: MovimentoSinistralidadeApb[]) => {
    const mensalidades = new Set<string>(), copart = new Set<string>(), despesas = new Set<string>();
    let recMensalidades = 0, recCopart = 0, receitas = 0, desp = 0;
    for (const r of movimentos) {
      const m = Number(r.vl_rec_cpp ?? 0), c = Number(r.vl_rec_copart ?? 0);
      const d = [r.vl_desp_consulta, r.vl_desp_urgencia, r.vl_desp_internacao, r.vl_desp_terapia, r.vl_desp_exame, r.vl_desp_outros].reduce<number>((s, v) => s + Number(v ?? 0), 0);
      const matricula = matriculasPorId[String(r.cd_matricula)];
      if (matricula && m > 0) mensalidades.add(matricula);
      if (matricula && c > 0) copart.add(matricula);
      if (matricula && d > 0) despesas.add(matricula);
      recMensalidades += m; recCopart += c; receitas += m + c + Number(r.vl_rec_outros ?? 0); desp += d;
    }
    return { vidasMensalidades: mensalidades.size, recMensalidades, vidasCopart: copart.size, recCopart, receitas, vidasDespesas: despesas.size, despesas: desp, saldo: receitas - desp, sinistralidade: receitas ? desp / receitas * 100 : null };
  };
  const validas = rows.filter(r => PLANOS_ESTUDO_APB.includes(planosPorMatricula[String(r.cd_matricula)]));
  return { planos: PLANOS_ESTUDO_APB.map(plano => ({ plano, ...somar(validas.filter(r => planosPorMatricula[String(r.cd_matricula)] === plano)) })), total: { plano: "Total", ...somar(validas) } };
}
export interface LinhaEstudoRpc { plano: string; faixa: string; vidas: number; rec_cpp: number; rec_copart: number; rec_total: number; desp_total: number }
export function linhasEstudoApb(rows: LinhaEstudoRpc[]): LinhaEmp[] {
  return rows.filter(r => PLANOS_ESTUDO_APB.includes(r.plano)).map(r => ({ plano: r.plano, faixa: normFaixa(r.faixa), vidas: Number(r.vidas), recCpp: Number(r.rec_cpp), recCopart: Number(r.rec_copart), recTotal: Number(r.rec_total), despTotal: Number(r.desp_total) }));
}
export function periodoEstudoApb(ano: number, mes: number) {
  const fim = new Date(Date.UTC(ano, mes - 1, 1));
  const inicio = new Date(Date.UTC(ano, mes - 12, 1));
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

export type CarteiraEstudoApb = {
  nr_cpf?: string | number | null;
  tp_linha?: string | null; tp_plano?: string | null;
  cd_matricula: number; cd_mat_alternativa: string | number; dt_momento: string | null;
  dt_vigencia_beneficiario: string | null; dt_desligamento: string | null; dt_reativacao: string | null;
  dt_nascimento: string | null; tp_acomodacao: string | null; tp_relacionamento: string | null; vl_tmm: number | null;
};
export type CadastroEstudoApb = { cd_matricula: number; dt_nascimento: string | null; tp_relacionamento: string | null; nm_beneficiario?: string | null; nr_cpf?: string | number | null };
export function cpfEstudoApb(v: unknown) {
  const digits = String(v ?? "").replace(/\D/g, "");
  return digits && digits.length <= 11 && /[1-9]/.test(digits) ? digits.padStart(11, "0") : null;
}
export function dataPosicaoEstudoApb(competencia: number) {
  return new Date(Date.UTC(Math.floor(competencia / 100), competencia % 100, 0)).toISOString().slice(0, 10);
}
/** Datas até a posição e reativação > cancelamento; no APB, cancelamento na posição ainda é ativo. */
export function ativoEstudoApbEm(r: CarteiraEstudoApb, ref: string) {
  const vigencia = r.dt_vigencia_beneficiario?.slice(0, 10);
  if (!vigencia || vigencia > ref) return false;
  const desligamento = r.dt_desligamento?.slice(0, 10);
  if (!desligamento || desligamento >= ref) return true;
  const reativacao = r.dt_reativacao?.slice(0, 10);
  return !!reativacao && reativacao > desligamento && reativacao <= ref;
}
export function consolidarCarteiraEstudoApb(rows: CarteiraEstudoApb[], ref: string) {
  const porMatricula = new Map<string, CarteiraEstudoApb>();
  const ultima = (a: string | null, b: string | null) => !a ? b : !b ? a : a >= b ? a : b;
  const atePosicao = (v: string | null) => v && v.slice(0, 10) <= ref ? v.slice(0, 10) : null;
  for (const original of rows) {
    if (original.tp_linha !== "E" || original.tp_plano !== "SAUDE" || Number(original.cd_mat_alternativa) > 399999999999) continue;
    const r = { ...original, dt_vigencia_beneficiario: atePosicao(original.dt_vigencia_beneficiario), dt_desligamento: atePosicao(original.dt_desligamento), dt_reativacao: atePosicao(original.dt_reativacao) };
    const chave = String(r.cd_mat_alternativa);
    const anterior = porMatricula.get(chave);
    if (!anterior) { porMatricula.set(chave, r); continue; }
    const vigencia = String(r.dt_vigencia_beneficiario ?? ""), anteriorVigencia = String(anterior.dt_vigencia_beneficiario ?? "");
    const representante = vigencia > anteriorVigencia || (vigencia === anteriorVigencia && r.cd_matricula >= anterior.cd_matricula) ? r : anterior;
    porMatricula.set(chave, { ...representante, dt_vigencia_beneficiario: ultima(anterior.dt_vigencia_beneficiario, r.dt_vigencia_beneficiario), dt_desligamento: ultima(anterior.dt_desligamento, r.dt_desligamento), dt_reativacao: ultima(anterior.dt_reativacao, r.dt_reativacao) });
  }
  return [...porMatricula.values()];
}
export function ativosCarteiraEstudoApb(rows: CarteiraEstudoApb[], ref: string) {
  return consolidarCarteiraEstudoApb(rows, ref).filter(r => ativoEstudoApbEm(r, ref) && PLANOS_ESTUDO_APB.includes(String(r.cd_mat_alternativa).slice(0, 4)));
}
export type BeneficiarioAtivoEstudoApb = { cpf: string; plano: string; matricula: number; matriculaAntiga: string; nome: string; vigencia: string | null; cancelamento: string | null; reativacao: string | null };
export function beneficiariosAtivosEstudoApb(rows: CarteiraEstudoApb[], cadastros: CadastroEstudoApb[], ref: string): BeneficiarioAtivoEstudoApb[] {
  const cad = new Map(cadastros.map(c => [c.cd_matricula, c]));
  return ativosCarteiraEstudoApb(rows, ref).map(r => ({ cpf: cpfEstudoApb(cad.get(r.cd_matricula)?.nr_cpf) ?? cpfEstudoApb(r.nr_cpf) ?? "", plano: String(r.cd_mat_alternativa).slice(0, 4), matricula: r.cd_matricula, matriculaAntiga: String(r.cd_mat_alternativa), nome: cad.get(r.cd_matricula)?.nm_beneficiario ?? "Nome não informado", vigencia: r.dt_vigencia_beneficiario, cancelamento: r.dt_desligamento, reativacao: r.dt_reativacao })).sort((a, b) => a.plano.localeCompare(b.plano) || a.nome.localeCompare(b.nome, "pt-BR") || a.matricula - b.matricula);
}
export function mensalidadesEstudoApb(rows: MovimentoSinistralidadeApb[], matriculasPorId: Record<string, string>) {
  const valores: Record<string, number> = {};
  const positivas = new Set<string>();
  for (const r of rows) {
    const key = matriculasPorId[String(r.cd_matricula)], valor = Number(r.vl_rec_cpp ?? 0);
    if (!key) continue;
    valores[key] = (valores[key] ?? 0) + valor;
    if (valor > 0) positivas.add(key);
  }
  return { valores, positivas: [...positivas] };
}
export function filtrarBeneficiariosEstudoApb(rows: BeneficiarioAtivoEstudoApb[], positivas: string[], plano: string, busca: string, somenteSemMensalidade: boolean) {
  const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termo = normalize(busca.trim()), pagantes = new Set(positivas);
  return rows.filter(r => (plano === "todos" || r.plano === plano) && (!somenteSemMensalidade || !pagantes.has(r.matriculaAntiga)) && (!termo || normalize(`${r.nome} ${r.cpf} ${r.matricula} ${r.matriculaAntiga}`).includes(termo)));
}
export function resumoCarteiraEstudoApb(rows: CarteiraEstudoApb[], cadastros: CadastroEstudoApb[], ref: string) {
  const cad = new Map(cadastros.map(c => [String(c.cd_matricula), c]));
  const membros = ativosCarteiraEstudoApb(rows, ref).flatMap(r => {
    const plano = String(r.cd_mat_alternativa).slice(0, 4);
    if (!PLANOS_ESTUDO_APB.includes(plano)) return [];
    const c = cad.get(String(r.cd_matricula));
    const nascimento = c?.dt_nascimento ?? r.dt_nascimento;
    const idade = nascimento ? idadeEm(nascimento, ref) : null;
    const titular = (c?.tp_relacionamento ?? r.tp_relacionamento ?? "").toUpperCase().includes("TITULAR");
    const acomodacao = (r.tp_acomodacao ?? "").toUpperCase();
    return [{ plano, titular, idade, faixa: idade == null ? "Sem faixa" : FAIXAS_ANS[faixaIndex(idade)], enf: acomodacao === "PRATA" || acomodacao === "ENFERMARIA", apt: acomodacao === "OURO" || acomodacao === "APARTAMENTO", mensalidade: r.vl_tmm == null ? null : Number(r.vl_tmm) }];
  });
  const somar = (ls: typeof membros) => {
    const idades = ls.filter(m => m.idade != null);
    return { vidas: ls.length, titulares: ls.filter(m => m.titular).length, dependentes: ls.filter(m => !m.titular).length, enfermaria: ls.filter(m => m.enf).length, apartamento: ls.filter(m => m.apt).length, mensalidade: ls.reduce((t, m) => t + (m.mensalidade ?? 0), 0), semMensalidade: ls.filter(m => m.mensalidade == null).length, idadeMedia: idades.length ? idades.reduce((t, m) => t + (m.idade ?? 0), 0) / idades.length : null };
  };
  return { total: somar(membros), planos: PLANOS_ESTUDO_APB.map(plano => ({ plano, ...somar(membros.filter(m => m.plano === plano)), faixas: [...FAIXAS_ANS, "Sem faixa"].map(faixa => ({ faixa, ...somar(membros.filter(m => m.plano === plano && m.faixa === faixa)) })) })) };
}