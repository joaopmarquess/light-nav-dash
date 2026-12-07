import { describe, expect, it } from 'vitest';
import { novaPropostaApb, PRECOS_NOVA_PROPOSTA_APB } from './estudoApbNovaProposta';
import { PRECOS_ATUAIS_APB } from './estudoApbPrecosAtuais';
import type { CarteiraEstudoApb } from './estudoApb';
const vida = (id: number, nasc: string, acom: string, vinculo: string): CarteiraEstudoApb => ({ cd_matricula:id, cd_mat_alternativa:`28900000${String(id).padStart(4,'0')}`, tp_linha:'E',tp_plano:'SAUDE',dt_momento:null,dt_vigencia_beneficiario:'2020-01-01',dt_desligamento:null,dt_reativacao:null,dt_nascimento:nasc,tp_acomodacao:acom,tp_relacionamento:vinculo,vl_tmm:999 });
describe('Nova proposta APB', () => {
 const dependentesEnf=[135.05,157.60,183.91,202.66,236.50,270.31,331.13,412.92,547.93,810.12];
 const dependentesApt=[216.08,252.16,294.25,324.26,378.40,432.50,529.81,660.67,876.69,1296.19];
 for (let i=0;i<10;i++) it(`preços fornecidos da faixa ${i+1}`,()=>expect(PRECOS_NOVA_PROPOSTA_APB[i]).toEqual([176,281.60,dependentesEnf[i],dependentesApt[i]]));
 it('aplica a todos os planos e separa vínculo e acomodação, sem usar a mensalidade atual',()=>{
  const rows=[vida(1,'2000-01-01','PRATA','TITULAR'),vida(2,'2000-01-01','OURO','TITULAR'),vida(3,'2015-01-01','PRATA','FILHO'),vida(4,'2015-01-01','OURO','FILHO')];
  rows[0].cd_mat_alternativa='229000000001';rows[1].cd_mat_alternativa='249000000002';
  const r=novaPropostaApb(rows,[],'2026-09-30');expect(r.vidas).toEqual([1,1,1,1]);expect(r.total).toBe(808.73);expect(r.totalVidas).toBe(4);
 });
 it('inclui cancelamento no último dia e exclui anterior sem reativação',()=>{const a=vida(1,'2000-01-01','PRATA','TITULAR'),b=vida(2,'2000-01-01','PRATA','TITULAR');a.dt_desligamento='2026-09-30';b.dt_desligamento='2026-09-29';expect(novaPropostaApb([a,b],[],'2026-09-30').total).toBe(176);});
 it('não inventa preço para acomodação ausente',()=>{const r=novaPropostaApb([vida(1,'2000-01-01','','TITULAR')],[],'2026-09-30');expect(r.semClassificacao).toBe(1);expect(r.total).toBe(0);});
});

describe('Tabela atual do Excel', () => {
 it('mantém CPP por plano e vínculo, sem médias', () => {
  expect(PRECOS_ATUAIS_APB['2290'][0]).toEqual([356.68,535.03,356.68,535.03]);
  expect(PRECOS_ATUAIS_APB['2490'][0]).toEqual([224.86,337.30,224.86,337.30]);
  expect(PRECOS_ATUAIS_APB['2890'][9]).toEqual([249.17,373.76,736.47,1104.82]);
 });
 it('alterna preços sem alterar vidas ou usar vl_tmm', () => {
  const a=vida(1,'2015-01-01','PRATA','FILHO'),b=vida(2,'2000-01-01','OURO','TITULAR');
  a.cd_mat_alternativa='229000000001';b.cd_mat_alternativa='249000000002';
  const atual=novaPropostaApb([a,b],[],'2026-09-30','atual'),proposto=novaPropostaApb([a,b],[],'2026-09-30');
  expect(atual.total).toBe(847.18);expect(proposto.total).toBe(416.65);expect(atual.vidas).toEqual(proposto.vidas);expect(atual.faixas).toHaveLength(30);
 });
});
