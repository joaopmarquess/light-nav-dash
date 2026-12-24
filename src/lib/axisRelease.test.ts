import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarAxisRelease, resumoAtualizacoes, sugestaoRelease } from './axisRelease';

afterEach(() => vi.unstubAllGlobals());
describe('versão recente do AXIS', () => {
  it('resume as oito últimas alterações sem repetir e sem termos antigos', () => {
    const subjects = ['Changes', ' Ampliar Sprints na Home ', 'Ampliar Sprints na Home', 'Restaurar estrela para favoritar demandas no Kanban', ...Array.from({ length: 10 }, (_, i) => `Alteração ${i}`)];
    expect(resumoAtualizacoes(subjects)).toEqual(['Ampliar Sprints na Home', 'Restaurar estrela para favoritar Sprints no Sprints', ...Array.from({ length: 6 }, (_, i) => `Alteração ${i}`)]);
  });
  it('a sugestão acompanha as alterações da versão recebida, sem texto estático', () => {
    expect(sugestaoRelease({ version: '1.0', build: '261224.0729', updates: ['Abrir e-mail original', 'Arrastar favoritos'] })).toBe('• Abrir e-mail original\n• Arrastar favoritos');
    expect(sugestaoRelease({ version: '1.0', build: '261224.0729', updates: [] })).toBe('');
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