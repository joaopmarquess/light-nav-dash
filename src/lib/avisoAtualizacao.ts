/** Sugestão editorial: o administrador confere e adapta às mudanças que publicou. */
export const SUGESTAO_ATUALIZACAO = `Control › Relatório: visualização integral dos nove capítulos e PDF final do conteúdo conferido na tela.
Leitura com rolagem contínua, capítulos com faixas coloridas e tabelas zebradas.
Seta centralizada de retorno ao topo, ampliada e com círculo transparente.`;

export function textoComunicado(versao: string, novidades: string) {
  return [versao.trim() ? `Atualização do AXIS · ${versao.trim()}` : '', novidades.trim()].filter(Boolean).join('\n\n');
}

export function resultadoComunicado(dados: { enviados: number; total: number; falhas?: number; bloqueados?: number }) {
  const enviados = Number(dados.enviados) || 0;
  const falhas = Number(dados.falhas) || 0;
  const bloqueados = Number(dados.bloqueados) || 0;
  const nivel = enviados === 0 ? 'erro' : falhas > 0 || bloqueados > 0 || enviados < dados.total ? 'parcial' : 'sucesso';
  return {
    nivel,
    limpar: nivel === 'sucesso',
    mensagem: enviados === 0
      ? `Nenhum e-mail foi enviado. O texto foi preservado.${falhas ? ` ${falhas} falha(s).` : ''}${bloqueados ? ` ${bloqueados} destinatário(s) bloqueado(s).` : ''}`
      : `E-mail enviado a ${enviados} de ${dados.total} usuários.${falhas ? ` ${falhas} falha(s).` : ''}${bloqueados ? ` ${bloqueados} destinatário(s) bloqueado(s).` : ''}${nivel === 'parcial' ? ' O texto foi preservado; reenviar pode repetir o aviso para quem já recebeu.' : ''}`,
  };
}