import { describe, expect, it } from 'vitest';
import { resultadoComunicado, textoComunicado } from './avisoAtualizacao';

describe('comunicado de versão', () => {
  it('inclui somente a versão informada e o texto revisado', () => {
    expect(textoComunicado(' v2 ', ' Texto do Dênis ')).toBe('Atualização do AXIS · v2\n\nTexto do Dênis');
    expect(textoComunicado('', 'Novidades')).toBe('Novidades');
  });
  it('preserva o texto e não indica sucesso quando nenhum envio ocorreu', () => {
    expect(resultadoComunicado({ enviados: 0, total: 3, falhas: 3 })).toMatchObject({ nivel: 'erro', limpar: false });
  });
  it('preserva o texto e avisa sobre repetição no envio parcial', () => {
    const r = resultadoComunicado({ enviados: 1, total: 3, falhas: 1, bloqueados: 1 });
    expect(r).toMatchObject({ nivel: 'parcial', limpar: false });
    expect(r.mensagem).toContain('reenviar pode repetir');
  });
  it('limpa somente quando todos foram enviados', () => {
    expect(resultadoComunicado({ enviados: 3, total: 3, falhas: 0 })).toMatchObject({ nivel: 'sucesso', limpar: true });
  });
});