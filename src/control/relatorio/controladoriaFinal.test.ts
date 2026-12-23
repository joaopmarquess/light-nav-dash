import { describe, expect, it, vi } from 'vitest';
import { prepararRelatorioFinal } from './controladoriaFinal';
import type { ControladoriaReport } from './controladoriaDados';
vi.mock('@/lib/pdfMarcaAxis',()=>({loadMarcaAxis:async()=>null,aplicarMarcaAxis:vi.fn()}));
import { comporPdfRelatorioFinal } from './controladoriaPdfFinal';
const report:ControladoriaReport={period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T14:00:00Z',conclusions:[],blocks:Array.from({length:9},(_,i)=>({id:`cap-${i}`,title:`${i+1}. Capítulo`,period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T14:00:00Z',sourceModule:'CONTROL',sourceFunction:'Fonte',origem:'Origem confirmada',status:'available',introduction:'',cards:[{label:'Valor',value:'R$ 123,45'}],paragraphs:[],considerations:['Texto ilustrativo'],notice:'Defasagem confirmada'}))};
describe('PDF final',()=>{
 it('mantém dados e período aplicados e não preenche considerações',()=>{
   const final=prepararRelatorioFinal(report,[],{},'Responsável');
   expect(final.period).toEqual(report.period);expect(final.generatedAt).toBe(report.generatedAt);
   expect(final.blocks.map(b=>b.cards)).toEqual(report.blocks.map(b=>b.cards));
   expect(final.blocks.every(b=>b.considerations.length===0)).toBe(true);
   expect(final.statusConsideracoes['cap-0']).toBe('Não preenchido');
   final.blocks[0].cards[0].value='Alterado';expect(report.blocks[0].cards[0].value).toBe('R$ 123,45');
 });
 it('inclui o texto visível inteiro e marca o rascunho sem revisão automática',()=>{
   const longo='Texto gerencial completo. '.repeat(700)+'FIM DO TEXTO';
   const salvo={user_id:'dono',ano:2026,tipo:'Mensal',referencia:4,capitulo:'cap-0',texto:'Anterior',revisado_em:'2026-12-23T14:00:00Z',updated_at:'2026-12-23T14:00:00Z'};
   const final=prepararRelatorioFinal(report,[salvo],{'cap-0':{texto:longo,versao:salvo.updated_at}},'Responsável');
   expect(final.blocks[0].considerations).toEqual([longo]);
   expect(final.statusConsideracoes['cap-0']).toBe('Preenchido · Alterações não salvas');
   expect(salvo.texto).toBe('Anterior');expect(salvo.revisado_em).not.toBeNull();
 });
 it('capa não conta e sumário aponta para os nove capítulos',async()=>{
   const final=prepararRelatorioFinal(report,[],{},'Responsável');
   const {doc,contents}=await comporPdfRelatorioFinal(final);
   expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210,0);
   expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297,0);
   expect(contents).toHaveLength(9);expect(contents[0].page).toBe(2);
   expect(doc.getNumberOfPages()).toBe(11);
   expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(1000);
 });
 it('permite considerações longas em mais de uma página sem truncar o texto',async()=>{
   const texto='Análise detalhada da Controladoria. '.repeat(450)+'FIM DA ANÁLISE';
   const final=prepararRelatorioFinal(report,[],{'cap-0':{texto,versao:null}},'Responsável');
   const {doc,contents}=await comporPdfRelatorioFinal(final);
   expect(final.blocks[0].considerations[0]).toBe(texto);
   expect(doc.getNumberOfPages()).toBeGreaterThan(11);
   expect(contents[1].page).toBeGreaterThan(3);
 });
});