/** Database aggregates: distinct counts belong to each level, never to a sum of child counts. */
export type AgregadoImagem = { nivel: number; executor: string | null; cidade?: string | null; codigo: string | null; descricao: string | null; soma: number | string | null; beneficiarios: number | string | null };
export type NoImagem = { id: string; nome: string; valor: number; beneficiarios: number | null; filhos: NoImagem[] };
/** What each source can show; a source without beneficiary data says so instead of showing zeros. */
export const NOTA_AGRUPAMENTO_IMAGEM: Record<'mv' | 'sb' | 'hipo', string> = {
  mv: 'Cidade do beneficiário pelo cadastro de beneficiários (matrícula → código IBGE da cidade); solicitante pelo campo nm_prestador_solicitante; vidas: matrículas distintas em cada nível.',
  sb: 'Executor pelo campo dscrdexe; cidade do beneficiário pelo campo dsbusca; solicitante pelo campo dscrdsol; vidas: beneficiários distintos (nmcli) em cada nível.',
  hipo: 'Cidade e contagem de beneficiários indisponíveis nesta base.',
};
/** MV and SB: second level (after the executor) chosen by the user's switch. */
export type VisaoImagemSb = 'cidade' | 'solicitante';
export const VISOES_IMAGEM_SB: readonly { id: VisaoImagemSb; rotulo: string; nivel: string }[] = [
  { id: 'cidade', rotulo: 'Cidade', nivel: 'Cidade do beneficiário' },
  { id: 'solicitante', rotulo: 'Solicitante', nivel: 'Solicitante' },
];
const valor = (v: number | string | null) => Math.round(Number(v ?? 0) * 100) / 100;
const contagem = (v: number | string | null) => v === null ? null : Number(v);
const ordem = (a: NoImagem, b: NoImagem) => b.valor - a.valor || a.nome.localeCompare(b.nome, 'pt-BR');
export function arvoreImagem(agregados: AgregadoImagem[]) {
  const total = agregados.find(a => a.nivel === 0);
  const executores = agregados.filter(a => a.nivel === 1).map(a => {
    const id = JSON.stringify([a.executor]);
    const cidades = agregados.filter(c => c.nivel === 2 && c.executor === a.executor);
    const filhos = (cidades.length ? cidades : [{ ...a, cidade: null }]).map(c => {
    const procedimentos = agregados.filter(p => p.nivel === 3 && p.executor === a.executor && (p.cidade ?? null) === (c.cidade ?? null)).map(p => ({
      id: JSON.stringify([p.executor, p.cidade ?? null, p.codigo, p.descricao]), nome: `${p.codigo ?? 'Sem código'} · ${p.descricao ?? 'Não informado'}`,
      valor: valor(p.soma), beneficiarios: contagem(p.beneficiarios), filhos: [],
    })).sort(ordem);
    return { id: `${id}:cidade:${JSON.stringify(c.cidade ?? null)}`, nome: c.cidade || 'Cidade do beneficiário: indisponível', valor: valor(c.soma), beneficiarios: contagem(c.beneficiarios), filhos: procedimentos };
    }).sort(ordem);
    return { id, nome: a.executor ?? 'Não informado', valor: valor(a.soma), beneficiarios: contagem(a.beneficiarios), filhos };
  }).sort(ordem);
  return { executores, total: valor(total?.soma ?? null), beneficiarios: contagem(total?.beneficiarios ?? null) };
}
export function linhasVisiveisImagem(nos: NoImagem[], abertos: ReadonlySet<string>, nivel = 0): { no: NoImagem; nivel: number }[] {
  return nos.flatMap(no => [{ no, nivel }, ...(abertos.has(no.id) ? linhasVisiveisImagem(no.filhos, abertos, nivel + 1) : [])]);
}
/** MV returns "IBGE <code>" when the external municipality table has no name; the app names it from the IBGE copy. */
export function nomearCidadesIbge(agregados: AgregadoImagem[], nomes: Record<string, string>): AgregadoImagem[] {
  return agregados.map(a => { const codigo = /^IBGE (\d+)$/.exec(a.cidade ?? '')?.[1]; return codigo && nomes[codigo] ? { ...a, cidade: nomes[codigo] } : a; });
}

/** Preload every executor independently of expansion, without flooding either database. */
export function limitarCargaImagem(limite: number) {
  let ativas = 0;
  const fila: (() => void)[] = [];
  return async function carregar<T>(tarefa: () => Promise<T>, signal: AbortSignal): Promise<T> {
    if (signal.aborted) throw new DOMException('Carga cancelada', 'AbortError');
    await new Promise<void>(resolve => {
      const iniciar = () => { ativas++; resolve(); };
      if (ativas < limite) iniciar(); else fila.push(iniciar);
    });
    try {
      if (signal.aborted) throw new DOMException('Carga cancelada', 'AbortError');
      return await tarefa();
    }
    finally { ativas--; fila.shift()?.(); }
  };
}
