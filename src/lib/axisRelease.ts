/** Public release metadata: only user-facing change descriptions, never commit IDs or authors. */
export const AXIS_VERSION = '1.0';
export type AxisRelease = { version: string; build: string; updates: string[] };

function normalizar(subject: string): string {
  return subject.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function registroTecnico(text: string): boolean {
  return /\bteste\s+x\b/.test(text)
    || /^(teste\b|test\b|roadmap\b|registrar\b|documentar\b|work in progress|reverted\b|merge\b|chore\b|wip\b|changes\b|update files\b)/.test(text);
}

const AJUSTE_SIMPLES = /\b(cor|cores|paleta|estrela|icone|icones|rotulo|rotulos|moldura|sombra|espacamento|fonte|fontes|disposicao|alinhamento|mover|posicionar|reposicionar|alinhar|renomear|recolher|aumentar|ampliar|alargar|arrastar|organizar)\b/;

/** Only recorded, substantive changes receive an individual release note. */
export function atualizacaoImportante(subject: string): boolean {
  const text = normalizar(subject);
  if (registroTecnico(text)) return false;
  if (AJUSTE_SIMPLES.test(text)
    && !/\b(criar|criado|criou|adicionar|incluir|implementar)\b.*\b(menu|menus|app|apps|aplicacao|aplicativo)\b/.test(text)) return false;
  const novoMenuApp = /\b(criar|criado|criou|adicionar|incluir|implementar)\b.*\b(menu|menus|app|apps|aplicacao|aplicativo)\b/.test(text)
    || /\b(criar|criado|criou|implementar)\b.*\bem labs\b/.test(text)
    || /\b(novo|nova)\s+(menu|app|aplicacao|aplicativo)\b/.test(text);
  const celular = /\b(celular|mobile|modo movel)\b/.test(text);
  const memoriaCalculo = /\bmemorias? (de )?calculo\b/.test(text)
    && !/\b(mover|posicionar|reposicionar|alinhar|renomear|recolher)\b/.test(text);
  return novoMenuApp || celular || memoriaCalculo;
}

export function resumoAtualizacoes(subjects: string[]): string[] {
  const registros = subjects.map(s => s.trim()).filter(s => s && !registroTecnico(normalizar(s)));
  const importantes = [...new Set(registros.filter(atualizacaoImportante)
    .map(s => s.replace(/^criar\b/i, 'Criado')
      .replace(/Outlook Control\s*\|\s*Kanban|\bKanban\b/gi, 'Sprints')
      .replace(/\bdemandas\b/gi, 'Sprints').replace(/\bdemanda\b/gi, 'Sprint')))];
  const pequenos = registros.some(s => normalizar(s) === 'pequenos ajustes'
    || (!atualizacaoImportante(s) && AJUSTE_SIMPLES.test(normalizar(s))));
  return [...importantes.slice(0, pequenos ? 7 : 8), ...(pequenos ? ['pequenos ajustes'] : [])];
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