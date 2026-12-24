import { afterEach, describe, expect, it, vi } from 'vitest';
import { atualizacaoImportante, buscarAxisRelease, resumoAtualizacoes, sugestaoRelease } from './axisRelease';

afterEach(() => vi.unstubAllGlobals());
describe('versão recente do AXIS', () => {
  it('descreve o menu concluído como Criado e preserva o texto ao resumir novamente', () => {
    const updates = resumoAtualizacoes(['Criar menu Financeiro']);
    expect(updates).toEqual(['Criado menu Financeiro']);
    expect(sugestaoRelease({ version: '1.0', build: '261224.0810', updates }))
      .toBe('• Criado menu Financeiro');
  });
  it('exclui todos os registros do Teste X sem transformá-los em pequenos ajustes', () => {
    const registros = ['Criar menu Teste X com tela Em construção', 'Criado menu Teste X com tela Em construção', 'Trocar cores do Teste X', 'Excluir menu Teste X e remover seus registros de teste do resumo'];
    for (const registro of registros) expect(atualizacaoImportante(registro)).toBe(false);
    expect(resumoAtualizacoes(registros)).toEqual([]);
    expect(resumoAtualizacoes([...registros, 'Criar menu Financeiro', 'Ajustar memória de cálculo'])).toEqual(['Criado menu Financeiro', 'Ajustar memória de cálculo']);
    expect(sugestaoRelease({ version: '1.0', build: '261224.1333', updates: registros })).toBe('');
  });
  it('resume as oito últimas alterações sem repetir e sem termos antigos', () => {
    const subjects = ['Changes', ' Criar app Kanban ', 'Criar app Kanban', 'Ampliar Sprints na Home', ...Array.from({ length: 10 }, (_, i) => `Criar menu ${i}`)];
    expect(resumoAtualizacoes(subjects)).toEqual(['Criado app Sprints', ...Array.from({ length: 6 }, (_, i) => `Criado menu ${i}`), 'pequenos ajustes']);
  });
  it('considera criação de menus ou apps, sem confundir com movimentação ou renomeação', () => {
    expect(atualizacaoImportante('Criar Outlook Control | Kanban em Labs › Projetos, com quadro individual')).toBe(true);
    expect(atualizacaoImportante('Adicionar o menu Labs à barra lateral principal')).toBe(true);
    expect(atualizacaoImportante('Criar aplicativo de análise')).toBe(true);
    expect(atualizacaoImportante('Renomear menu para Sprints')).toBe(false);
    expect(atualizacaoImportante('Colocar Plano de Contas como menu do Control')).toBe(false);
  });
  it('considera ajustes no modo celular, mas não mudanças de cor ou testes isolados', () => {
    expect(atualizacaoImportante('Adicionar Bench Vidas no celular com rolagem e controles adaptados')).toBe(true);
    expect(atualizacaoImportante('Painel no celular rola na vertical')).toBe(true);
    expect(atualizacaoImportante('Trocar cores no celular')).toBe(false);
    expect(atualizacaoImportante('Teste do celular inclui Painel')).toBe(false);
  });
  it('considera ajustes em memórias de cálculo, não a posição dos seus controles', () => {
    expect(atualizacaoImportante('Ajustar memória de cálculo dos indicadores')).toBe(true);
    expect(atualizacaoImportante('Facchini Proposta: memória de cálculo nos tooltips de TkM e TkA')).toBe(true);
    expect(atualizacaoImportante('Mover memória de cálculo para a direita')).toBe(false);
  });
  it('agrupa mudanças simples uma única vez sem detalhar nem preencher oito itens', () => {
    expect(resumoAtualizacoes(['Alinhar Novo Sprint com os filtros', 'Organizar envelope e estrela à direita', 'Trocar cores', 'Alargar contêiner', 'Ajustar memória de cálculo'])).toEqual(['Ajustar memória de cálculo', 'pequenos ajustes']);
  });
  it('a sugestão acompanha as alterações da versão recebida, sem texto estático', () => {
    expect(sugestaoRelease({ version: '1.0', build: '261224.0729', updates: ['Criar app Sprints', 'Ajustar modo celular', 'Arrastar favoritos'] })).toBe('• Criado app Sprints\n• Ajustar modo celular\n• pequenos ajustes');
    expect(sugestaoRelease({ version: '1.0', build: '261224.0729', updates: [] })).toBe('');
  });
  it.each(['Reposicionar botão no celular', 'Aumentar botão no celular', 'Recolher controles no celular', 'Trocar cores no celular'])('agrupa o ajuste simples %s sem destaque de celular', texto => {
    expect(atualizacaoImportante(texto)).toBe(false);
    expect(resumoAtualizacoes([texto])).toEqual(['pequenos ajustes']);
  });
  it('não inventa celular nem pequenos ajustes quando não existem alterações correspondentes', () => {
    expect(resumoAtualizacoes(['Criar menu Financeiro', 'Ajustar memória de cálculo'])).toEqual(['Criado menu Financeiro', 'Ajustar memória de cálculo']);
    expect(resumoAtualizacoes(['Teste do celular inclui Painel', 'Documentar cores', 'Changes'])).toEqual([]);
  });
  it('preserva o agrupamento quando a sugestão processa os metadados já resumidos', () => {
    const updates = resumoAtualizacoes(['Criar app Sprints', 'Reposicionar botão no celular', 'Trocar cores']);
    expect(sugestaoRelease({ version: '1.0', build: '261224.1056', updates })).toBe('• Criado app Sprints\n• pequenos ajustes');
  });
  it('busca sem cache e usa versão e build retornados, não os da aba antiga', async () => {
    const release = { version: '1.2', build: '261224.0729', updates: ['Novo ajuste'] };
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => release });
    vi.stubGlobal('fetch', fetch);
    expect(await buscarAxisRelease()).toEqual(release);
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/^\/axis-release.json\?t=\d+$/), { cache: 'no-store' });
  });
  it('recusa falha e resposta sem identificação válida', async () => {
    const fetch = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true, json: async () => ({ version: '1.0', build: 'dev', updates: [] }) });
    vi.stubGlobal('fetch', fetch);
    await expect(buscarAxisRelease()).rejects.toThrow('buscar a versão recente');
    await expect(buscarAxisRelease()).rejects.toThrow('identificação da versão');
  });
});