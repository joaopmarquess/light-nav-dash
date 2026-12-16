import { beforeEach, describe, expect, it, vi } from 'vitest';
import { carregarAgrupamentoImagem } from './imagemCsvCarga';
import { hostinger } from './hostingerClient';
vi.mock('./hostingerClient',()=>({hostinger:{rpc:vi.fn()}}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:vi.fn()}}));
const rpc=vi.mocked(hostinger.rpc);
const signal=new AbortController().signal;
beforeEach(()=>vi.resetAllMocks());
describe('Imagem MV: escolha da consulta de nível 2',()=>{
 it('Solicitante usa a nova função com executor, período e códigos, sem converter nomes em cidades',async()=>{
  rpc.mockReturnValue({abortSignal:vi.fn().mockResolvedValue({data:[
   {nivel:0,soma:10,beneficiarios:1},
   {nivel:1,executor:'Hospital',soma:10,beneficiarios:1},
   {nivel:2,executor:'Hospital',cidade:'Solicitante A',soma:10,beneficiarios:1},
   {nivel:3,executor:'Hospital',cidade:'Solicitante A',codigo:'123',descricao:'Exame',soma:10,beneficiarios:1},
  ],error:null})} as never);
  const a=await carregarAgrupamentoImagem('mv','2025-10','2026-09',signal,'Hospital','solicitante');
  expect(rpc).toHaveBeenCalledWith('imagem_mv_agrupamento_solicitante',expect.objectContaining({p_de:202510,p_ate:202609,p_executor:'Hospital',p_codigos:expect.any(Array)}));
  expect(a.executores[0].filhos[0].nome).toBe('Solicitante A');
  expect(a.executores[0].filhos[0].filhos[0].valor).toBe(10);
 });
 it('Cidade mantém a função já instalada',async()=>{
  rpc.mockReturnValue({abortSignal:vi.fn().mockResolvedValue({data:[],error:null})} as never);
  await carregarAgrupamentoImagem('mv','2025-10','2026-09',signal,'Hospital','cidade');
  expect(rpc).toHaveBeenCalledWith('imagem_mv_agrupamento_v3',expect.objectContaining({p_executor:'Hospital'}));
 });
 it('não substitui Solicitante por Cidade quando falta a nova função',async()=>{
  rpc.mockReturnValue({abortSignal:vi.fn().mockResolvedValue({data:null,error:{code:'PGRST202'}})} as never);
  await expect(carregarAgrupamentoImagem('mv','2025-10','2026-09',signal,'Hospital','solicitante')).rejects.toThrow('A visão Solicitante da MV aguarda a instalação');
  expect(rpc).toHaveBeenCalledTimes(1);
 });
});