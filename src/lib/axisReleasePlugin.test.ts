import { afterEach, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { axisReleasePlugin } from '../../scripts/axisRelease';

vi.mock('node:child_process', () => {
  const execFileSync = vi.fn();
  return { execFileSync, default: { execFileSync } };
});
afterEach(() => vi.clearAllMocks());

function metadata() {
  let middleware: (req: unknown, res: unknown, next: unknown) => void;
  const plugin = axisReleasePlugin('261224.0803');
  (plugin.configureServer as Function)({ middlewares: { use: (fn: typeof middleware) => { middleware = fn; } } });
  let result = '';
  middleware!({ url: '/axis-release.json' }, { setHeader: vi.fn(), end: (text: string) => { result = text; } }, vi.fn());
  return JSON.parse(result);
}

describe('reinício do resumo de atualizações', () => {
  it('consulta apenas o histórico posterior ao reinício e começa sem novidades', () => {
    vi.mocked(execFileSync).mockReturnValue('');
    expect(metadata()).toEqual({ version: '1.0', build: '261224.0803', updates: [] });
    expect(execFileSync).toHaveBeenCalledWith('git', [
      'log', 'e31d84d213d4385d464131e25066878c2a4fb1f3..HEAD', '-250', '--format=%s', '--no-merges',
    ], expect.any(Object));
  });
  it('inclui um novo menu registrado depois do reinício, sem inventar outros itens', () => {
    vi.mocked(execFileSync).mockReturnValue('Criar menu de teste\n');
    expect(metadata().updates).toEqual(['Criado menu de teste']);
  });
  it('retira o menu Teste X do histórico servido sem apagar outros registros reais', () => {
    vi.mocked(execFileSync).mockReturnValue('Criar menu Teste X com tela Em construção\nTrocar cores do Teste X\nCriar menu Financeiro\n');
    expect(metadata().updates).toEqual(['Criado menu Financeiro']);
  });
});