import { ativosCarteiraEstudoApb, type CarteiraEstudoApb, type CadastroEstudoApb } from './estudoApb';
import { PRECOS_ATUAIS_APB } from './estudoApbPrecosAtuais';
import { FAIXAS_ANS, faixaIndex, idadeEm } from './carteiraTabelas';

export const PRECOS_NOVA_PROPOSTA_APB = [
  [176, 281.60, 135.05, 216.08], [176, 281.60, 157.60, 252.16],
  [176, 281.60, 183.91, 294.25], [176, 281.60, 202.66, 324.26],
  [176, 281.60, 236.50, 378.40], [176, 281.60, 270.31, 432.50],
  [176, 281.60, 331.13, 529.81], [176, 281.60, 412.92, 660.67],
  [176, 281.60, 547.93, 876.69], [176, 281.60, 810.12, 1296.19],
] as const;
export function novaPropostaApb(rows: CarteiraEstudoApb[], cadastros: CadastroEstudoApb[], ref: string, modo: "atual" | "proposto" = "proposto") {
  const cad = new Map(cadastros.map(c => [c.cd_matricula, c]));
  const planos = modo === "atual" ? ["2290", "2490", "2890"] : [""];
  const faixas = planos.flatMap(plano => FAIXAS_ANS.map((faixa, i) => ({ plano, faixa, precos: modo === "atual" ? PRECOS_ATUAIS_APB[plano][i] : PRECOS_NOVA_PROPOSTA_APB[i], vidas: [0, 0, 0, 0], faturamentos: [0, 0, 0, 0], totalVidas: 0, total: 0 })));
  let semClassificacao = 0;
  const ativos = ativosCarteiraEstudoApb(rows, ref);
  for (const r of ativos) {
    const c = cad.get(r.cd_matricula), nasc = c?.dt_nascimento ?? r.dt_nascimento;
    const vinculo = (c?.tp_relacionamento ?? r.tp_relacionamento ?? '').trim().toUpperCase();
    const acom = (r.tp_acomodacao ?? '').trim().toUpperCase();
    const apt = ['OURO', 'APARTAMENTO'].includes(acom), enf = ['PRATA', 'ENFERMARIA'].includes(acom);
    if (!nasc || !vinculo || (!apt && !enf)) { semClassificacao++; continue; }
    const idade = idadeEm(nasc, ref);
    if (!Number.isFinite(idade) || idade < 0) { semClassificacao++; continue; }
    const plano = String(r.cd_mat_alternativa).slice(0, 4);
    const f = faixas[(modo === "atual" ? planos.indexOf(plano) * 10 : 0) + faixaIndex(idade)], grupo = (vinculo.includes('TITULAR') ? 0 : 2) + (apt ? 1 : 0);
    f.vidas[grupo]++;
  }
  for (const f of faixas) {
    f.faturamentos = f.vidas.map((v, i) => v * Math.round(f.precos[i] * 100) / 100);
    f.totalVidas = f.vidas.reduce((s, v) => s + v, 0);
    f.total = Math.round(f.faturamentos.reduce((s, v) => s + v, 0) * 100) / 100;
  }
  const vidas = [0, 1, 2, 3].map(i => faixas.reduce((s, f) => s + f.vidas[i], 0));
  const faturamentos = [0, 1, 2, 3].map(i => Math.round(faixas.reduce((s, f) => s + f.faturamentos[i], 0) * 100) / 100);
  return { faixas, vidas, faturamentos, totalVidas: ativos.length, semClassificacao, total: Math.round(faturamentos.reduce((s, v) => s + v, 0) * 100) / 100 };
}
