import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({carregar:vi.fn(),salvar:vi.fn(),notas:vi.fn(),pdf:vi.fn()}));
vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'dono'},nome:'Responsável'})}));
vi.mock('./dreHostinger',()=>({loadMesesDemonstracoes:async()=>[1,2,3,4]}));
vi.mock('./relatorio/controladoriaCapitulosCarga',()=>({carregarCapitulos:mocks.carregar}));
vi.mock('./relatorio/controladoriaEdicao',async original=>({...await original<typeof import('./relatorio/controladoriaEdicao')>(),carregarConsideracoes:mocks.notas,salvarConsideracao:mocks.salvar}));
vi.mock('./relatorio/controladoriaPdfFinal',()=>({comporPdfRelatorioFinal:mocks.pdf}));
vi.mock('@/components/PdfPreview',()=>({default:({build}:{build:()=>Promise<unknown>})=><button onClick={()=>void build()}>Conferir PDF de teste</button>}));
import Editor from './RelatorioControladoriaEdicao';
const bloco=(id:string,title:string)=>({id,title,sourceModule:'CONTROL',sourceFunction:'Fonte confirmada',introduction:'',period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T10:00:00Z',status:'available',cards:[],paragraphs:[],considerations:[]});
const report={period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T10:00:00Z',blocks:[bloco('orcamento-resultado','1. Orçamento e Resultado'),bloco('carteira','2. Carteira de vidas')],conclusions:[]};
function abrir(){const cache=new QueryClient({defaultOptions:{queries:{retry:false}}});render(<QueryClientProvider client={cache}><Editor /></QueryClientProvider>);return cache;}
beforeEach(()=>{vi.clearAllMocks();mocks.carregar.mockResolvedValue(report);mocks.notas.mockResolvedValue([]);});
describe('Editor gerencial',()=>{
 it('gera PDF do conteúdo aplicado sem salvar, consultar novamente ou perder o rascunho',async()=>{
   mocks.pdf.mockResolvedValue({doc:{}});abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());
   fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));
   const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toBeEnabled());
   fireEvent.change(campo,{target:{value:'Texto conferido na tela'}});
   fireEvent.click(screen.getByRole('button',{name:'Visualização integral'}));
   fireEvent.click(screen.getByRole('button',{name:'Gerar PDF final'}));
   fireEvent.click(screen.getByRole('button',{name:'Conferir PDF de teste'}));
   expect(mocks.pdf).toHaveBeenCalledTimes(1);
   const final=mocks.pdf.mock.calls[0][0];expect(final.period).toEqual(report.period);
   expect(final.blocks[0].considerations).toEqual(['Texto conferido na tela']);
   expect(final.blocks[1].considerations).toEqual([]);
   expect(final.statusConsideracoes['orcamento-resultado']).toBe('Preenchido · Alterações não salvas');
   expect(mocks.carregar).toHaveBeenCalledTimes(1);expect(mocks.salvar).not.toHaveBeenCalled();
 });
 it('alterna para leitura integral sem consultar novamente ou salvar e retorna ao mesmo rascunho',async()=>{
   abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());
   fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));
   const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toBeEnabled());
   fireEvent.change(campo,{target:{value:'Rascunho preservado'}});
   fireEvent.click(screen.getByRole('button',{name:'Visualização integral'}));
   expect(screen.getByRole('article',{name:'Relatório integral de Controladoria'})).toBeInTheDocument();
   expect(screen.getByTestId('consideracao-integral-orcamento-resultado')).toHaveTextContent('Rascunho preservado');
   expect(screen.getByTestId('consideracao-integral-carteira')).toBeEmptyDOMElement();
   expect(mocks.carregar).toHaveBeenCalledTimes(1);expect(mocks.salvar).not.toHaveBeenCalled();
   fireEvent.click(screen.getByRole('button',{name:'Editar considerações — 1. Orçamento e Resultado'}));
   expect(screen.getByLabelText('Considerações da Controladoria')).toHaveValue('Rascunho preservado');
 });
 it('carrega apenas ao aplicar e preserva rascunho ao atualizar dados e navegar',async()=>{abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());expect(mocks.carregar).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toBeEnabled());expect(campo).toHaveValue('');expect(screen.getByRole('button',{name:'Marcar como Revisado'})).toBeDisabled();fireEvent.change(campo,{target:{value:'Texto gerencial'}});fireEvent.click(screen.getByRole('button',{name:'2. Carteira de vidas Não preenchido'}));expect(campo).toHaveValue('');fireEvent.click(screen.getByRole('button',{name:'1. Orçamento e Resultado Preenchido'}));expect(campo).toHaveValue('Texto gerencial');fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));await waitFor(()=>expect(mocks.carregar).toHaveBeenCalledTimes(2));expect(campo).toHaveValue('Texto gerencial');});
 it('recupera salvo, revisa explicitamente e retira revisão ao editar',async()=>{const nota={user_id:'dono',ano:2026,tipo:'Mensal',referencia:4,capitulo:'orcamento-resultado',texto:'Texto salvo',revisado_em:null,updated_at:'2026-12-23T09:00:00Z'};mocks.notas.mockResolvedValue([nota]);mocks.salvar.mockResolvedValue({...nota,revisado_em:'2026-12-23T10:00:00Z'});abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toHaveValue('Texto salvo'));fireEvent.click(screen.getByRole('button',{name:'Marcar como Revisado'}));await screen.findByText('Considerações salvas e marcadas como revisadas.');expect(mocks.salvar).toHaveBeenCalledWith({ano:2026,tipo:'Mensal',referencia:4},'orcamento-resultado','Texto salvo',true,nota.updated_at);expect(screen.getByRole('button',{name:'1. Orçamento e Resultado Revisado'})).toBeInTheDocument();fireEvent.change(campo,{target:{value:'Alterado'}});expect(screen.getByRole('button',{name:'1. Orçamento e Resultado Preenchido'})).toBeInTheDocument();});
 it('mantém texto quando salvar falha',async()=>{mocks.salvar.mockRejectedValue(new Error('Conflito'));abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toBeEnabled());fireEvent.change(campo,{target:{value:'Não perder'}});fireEvent.click(screen.getByRole('button',{name:'Salvar Rascunho'}));await screen.findByText('Não foi possível salvar; seu texto foi mantido.');expect(campo).toHaveValue('Não perder');});
 it('mantém a versão base do rascunho quando outra aba atualiza os textos',async()=>{const nota={user_id:'dono',ano:2026,tipo:'Mensal',referencia:4,capitulo:'orcamento-resultado',texto:'Original',revisado_em:null,updated_at:'2026-12-23T09:00:00Z'};mocks.notas.mockResolvedValue([nota]);mocks.salvar.mockRejectedValue(new Error('Outra aba'));const cache=abrir();await waitFor(()=>expect(screen.getByRole('button',{name:'Carregar Relatório'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Carregar Relatório'}));const campo=await screen.findByLabelText('Considerações da Controladoria');await waitFor(()=>expect(campo).toHaveValue('Original'));fireEvent.change(campo,{target:{value:'Rascunho desta aba'}});mocks.notas.mockResolvedValue([{...nota,texto:'Salvo em outra aba',updated_at:'2026-12-23T10:00:00Z'}]);await cache.refetchQueries({queryKey:['controladoria-consideracoes']});fireEvent.change(campo,{target:{value:'Rascunho desta aba atualizado'}});fireEvent.click(screen.getByRole('button',{name:'Salvar Rascunho'}));await screen.findByText('Não foi possível salvar; seu texto foi mantido.');expect(mocks.salvar).toHaveBeenCalledWith({ano:2026,tipo:'Mensal',referencia:4},'orcamento-resultado','Rascunho desta aba atualizado',false,'2026-12-23T09:00:00Z');expect(campo).toHaveValue('Rascunho desta aba atualizado');});

});
