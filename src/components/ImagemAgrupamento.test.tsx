import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ImagemAgrupamento from './ImagemAgrupamento';
import { carregarAgrupamentoImagem } from '@/lib/imagemCsvCarga';
import { arvoreImagem, type AgregadoImagem } from '@/lib/imagemAgrupamento';
vi.mock('@/lib/imagemCsvCarga',()=>({carregarAgrupamentoImagem:vi.fn()}));
const carregar = vi.mocked(carregarAgrupamentoImagem);
afterEach(()=>{cleanup();vi.resetAllMocks();});
const agregado = (nivel:number, executor:string|null):AgregadoImagem=>({nivel,executor,cidade:nivel>=2?'Cidade teste':null,codigo:nivel===3?'123':null,descricao:nivel===3?'Exame teste':null,soma:10,beneficiarios:1});
function abrir(fonte:'mv'|'sb'|'hipo') {
  carregar.mockImplementation(async (_fonte,_de,_ate,_signal,executor,visao)=>{
    const nomes = executor ? [executor] : ['Executor A','Executor B'];
    return arvoreImagem([agregado(0,null),...nomes.flatMap(nome=>(executor || fonte==='hipo' ? [1,2,3] : [1]).map(nivel=>({...agregado(nivel,nome),cidade:nivel>=2 && visao==='solicitante'?'Solicitante teste':agregado(nivel,nome).cidade}))) ]);
  });
  render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><ImagemAgrupamento fonte={fonte} de="2025-10" ate="2026-09" onFechar={()=>{}}/></QueryClientProvider>);
}
describe('Imagem: carga dos níveis na abertura',()=>{
  it.each(['mv','sb'] as const)('%s: consulta detalhes de todos os executores antes de qualquer expansão',async fonte=>{
    abrir(fonte);
    await waitFor(()=>expect(carregar).toHaveBeenCalledTimes(3));
    await waitFor(()=>expect(screen.queryByText(/Carregando níveis/)).not.toBeInTheDocument());
    expect(screen.getByRole('button',{name:'Executor A'})).toHaveAttribute('aria-expanded','false');
    expect(screen.queryByRole('button',{name:'Cidade teste'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Executor A'}));
    fireEvent.click(await screen.findByRole('button',{name:'Cidade teste'}));
    expect(screen.getByText('123 · Exame teste')).toBeInTheDocument();
    expect(carregar).toHaveBeenCalledTimes(3);
  });
  it.each(['mv','sb'] as const)('%s: mudar para Solicitante carrega todos os executores ainda recolhidos',async fonte=>{
    abrir(fonte);
    await waitFor(()=>expect(carregar).toHaveBeenCalledTimes(3));
    fireEvent.click(screen.getByRole('button',{name:'Solicitante'}));
    await waitFor(()=>expect(carregar).toHaveBeenCalledTimes(6));
    await waitFor(()=>expect(screen.queryByText(/Carregando níveis/)).not.toBeInTheDocument());
    expect(carregar.mock.calls.slice(3).filter(c=>c[4]).map(c=>[c[4],c[5]])).toEqual([['Executor A','solicitante'],['Executor B','solicitante']]);
    expect(screen.getByRole('button',{name:'Executor A'})).toHaveAttribute('aria-expanded','false');
  });
  it('Hipo: usa a árvore completa da consulta inicial sem cargas extras',async()=>{
    abrir('hipo');
    fireEvent.click(await screen.findByRole('button',{name:'Executor A'}));
    fireEvent.click(screen.getByRole('button',{name:'Cidade teste'}));
    expect(screen.getByText('123 · Exame teste')).toBeInTheDocument();
    expect(carregar).toHaveBeenCalledTimes(1);
  });
  it('MV: função Solicitante ausente interrompe a carga antes das consultas por executor',async()=>{
    abrir('mv');
    await waitFor(()=>expect(carregar).toHaveBeenCalledTimes(3));
    carregar.mockImplementation(async()=>{throw new Error('Instalação pendente na Hostinger');});
    fireEvent.click(screen.getByRole('button',{name:'Solicitante'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os dados: Instalação pendente na Hostinger');
    expect(carregar).toHaveBeenCalledTimes(4);
    expect(carregar.mock.calls[3][4]).toBeUndefined();
  });
});