/** Public release metadata: only user-facing change descriptions, never commit IDs or authors. */
export const AXIS_VERSION = '1.0';
export type AxisRelease = { version: string; build: string; updates: string[] };

export function resumoAtualizacoes(subjects: string[]): string[] {
  return [...new Set(subjects.map(s => s.trim())
    .filter(s => s && !/^(merge\b|chore\b|wip\b|changes\b|update files\b)/i.test(s))
    .map(s => s.replace(/Outlook Control\s*\|\s*Kanban|\bKanban\b/gi, 'Sprints')
      .replace(/\bdemandas\b/gi, 'Sprints').replace(/\bdemanda\b/gi, 'Sprint')))]
    .slice(0, 8);
}

export function sugestaoRelease(release: AxisRelease): string {
  return release.updates.map(texto => `• ${texto}`).join('\n');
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