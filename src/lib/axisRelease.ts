/** Public release metadata: only user-facing change descriptions, never commit IDs or authors. */
export const AXIS_VERSION = '1.0';
export type AxisRelease = { version: string; build: string; updates: string[] };

/** Conservative allowlist: unknown or presentation-only changes never fill the summary. */
export function atualizacaoImportante(subject: string): boolean {
  const text = subject.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/^(teste\b|test\b|roadmap\b|registrar\b|documentar\b|work in progress|reverted\b)/.test(text)) return false;
  if (/\b(cor|cores|paleta|estrela|icone|icones|rotulo|rotulos|moldura|sombra|espacamento|fonte|fontes|disposicao|alinhamento)\b/.test(text)
    && !/\b(criar|criou|adicionar|incluir|implementar)\b.*\b(menu|menus|app|apps|aplicacao|aplicativo)\b/.test(text)) return false;
  const novoMenuApp = /\b(criar|criou|adicionar|incluir|implementar)\b.*\b(menu|menus|app|apps|aplicacao|aplicativo)\b/.test(text)
    || /\b(criar|criou|implementar)\b.*\bem labs\b/.test(text)
    || /\b(novo|nova)\s+(menu|app|aplicacao|aplicativo)\b/.test(text);
  const celular = /\b(celular|mobile|modo movel)\b/.test(text);
  const memoriaCalculo = /\bmemorias? (de )?calculo\b/.test(text)
    && !/\b(mover|posicionar|reposicionar|alinhar|renomear|recolher)\b/.test(text);
  return novoMenuApp || celular || memoriaCalculo;
}

export function resumoAtualizacoes(subjects: string[]): string[] {
  return [...new Set(subjects.map(s => s.trim())
    .filter(s => s && !/^(merge\b|chore\b|wip\b|changes\b|update files\b)/i.test(s) && atualizacaoImportante(s))
    .map(s => s.replace(/Outlook Control\s*\|\s*Kanban|\bKanban\b/gi, 'Sprints')
      .replace(/\bdemandas\b/gi, 'Sprints').replace(/\bdemanda\b/gi, 'Sprint')))]
    .slice(0, 8);
}

export function sugestaoRelease(release: AxisRelease): string {
  return resumoAtualizacoes(release.updates).map(texto => `• ${texto}`).join('\n');
}

export async function buscarAxisRelease(): Promise<AxisRelease> {
  const options: RequestInit & { cache: 'no-store' } = { cache: 'no-store' };
  const response = await fetch(`/axis-release.json?t=${Date.now()}`, options);
  if (!response.ok) throw new Error('Não foi possível buscar a versão recente. Tente novamente.');
  const data = await response.json() as Partial<AxisRelease> | null;
  if (!data || typeof data.version !== 'string' || !/^\d+\.\d+/.test(data.version)
    || typeof data.build !== 'string' || !/^\d{6}\.\d{4}$/.test(data.build)
    || !Array.isArray(data.updates) || !data.updates.every((s: unknown) => typeof s === 'string')) {
    throw new Error('A identificação da versão não está disponível. Tente novamente.');
  }
  return { version: data.version, build: data.build, updates: data.updates };
}