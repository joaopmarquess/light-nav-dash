import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Integral from './RelatorioControladoriaIntegral';
import type { ControladoriaReport } from './relatorio/controladoriaDados';

const ids=['orcamento-resultado','carteira','faturamento','assistencial','outras-operacoes','comercializacao','provisoes','administrativas','analises'];
const nomes=['Orçamento e Resultado','Carteira de vidas','Faturamento efetivo e ticket médio','Despesas assistenciais','Outras Operações','Comercialização','Provisões','Despesas administrativas','Análises e considerações gerenciais'];
const relatorio:ControladoriaReport={period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T14:00:00Z',conclusions:[],blocks:ids.map((id,i)=>({id,title:`${i+1}. ${nomes[i]}`,period:{de:'2026-04-01',ate:'2026-04-30'},generatedAt:'2026-12-23T14:00:00Z',sourceModule:'CONTROL',sourceFunction:'Fonte confirmada',origem:'Origem específica',status:i===6 ? 'unavailable' : 'available',introduction:'Introdução do quadro',cards:[],paragraphs:['Texto da fonte'],considerations:['Consideração ilustrativa que não deve ser usada']}))};
const props={relatorio,tipo:'Mensal' as const,responsavel:'Responsável',consideracoes:[],rascunhos:{},textosDisponiveis:true,onEditar:vi.fn()};
describe('Leitura integral',()=>{
  it('exibe todos os nove capítulos e mantém as considerações em branco',()=>{
    render(<Integral {...props} />);
    const sumario=screen.getByRole('navigation',{name:'Sumário do relatório integral'});
    expect(within(sumario).getAllByRole('button')).toHaveLength(9);
    for(const b of relatorio.blocks){expect(screen.getByRole('region',{name:b.title})).toBeInTheDocument();expect(screen.getByTestId(`consideracao-integral-${b.id}`)).toBeEmptyDOMElement();}
    expect(screen.queryByText('Consideração ilustrativa que não deve ser usada')).not.toBeInTheDocument();
    expect(screen.getAllByText('Texto da fonte')).toHaveLength(9);
    expect(screen.getByText('Dado não disponível.')).toBeInTheDocument();
  });
  it('preserva o rascunho atual e permite retornar à edição do capítulo',()=>{
    const editar=vi.fn();
    render(<Integral {...props} rascunhos={{carteira:{texto:'Rascunho atual',versao:null}}} onEditar={editar} />);
    expect(screen.getByTestId('consideracao-integral-carteira')).toHaveTextContent('Rascunho atual');
    expect(screen.getByText('Preenchido · Alterações não salvas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Editar considerações — 2. Carteira de vidas'}));
    expect(editar).toHaveBeenCalledWith('carteira');
  });
  it('o sumário leva ao capítulo sem sair da visualização',()=>{
    const scroll=vi.fn();
    render(<Integral {...props} />);
    screen.getByRole('region',{name:'9. Análises e considerações gerenciais'}).scrollIntoView=scroll;
    fireEvent.click(within(screen.getByRole('navigation',{name:'Sumário do relatório integral'})).getByRole('button',{name:'9. Análises e considerações gerenciais'}));
    expect(scroll).toHaveBeenCalledWith({block:'start',behavior:'instant'});
  });
  it('mostra textos salvos sem preencher os outros capítulos nem mudar sua revisão',()=>{
    const salvo={user_id:'dono',ano:2026,tipo:'Mensal',referencia:4,capitulo:'carteira',texto:'Análise escrita pela Controladoria',revisado_em:'2026-12-23T14:00:00Z',updated_at:'2026-12-23T14:00:00Z'};
    render(<Integral {...props} consideracoes={[salvo]} />);
    expect(screen.getByTestId('consideracao-integral-carteira')).toHaveTextContent(salvo.texto);
    expect(screen.getByText('Revisado')).toBeInTheDocument();
    expect(screen.getByTestId('consideracao-integral-analises')).toBeEmptyDOMElement();
  });
});