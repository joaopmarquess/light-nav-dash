import { supabase } from '@/integrations/supabase/client';
import type { DreVisao } from '@/control/dreTrimestres';
import { periodosRelatorio } from './controladoriaTrimestral';
import type { Database } from '@/integrations/supabase/types';
export type ConfiguracaoRelatorio = { ano: number; tipo: DreVisao; referencia: number };
export type Consideracao = Database['public']['Tables']['controladoria_consideracoes']['Row'];
export function periodosEdicao(c: ConfiguracaoRelatorio, meses: number[]) {
  const ate = c.tipo === 'Mensal' ? c.referencia : c.referencia * 3;
  const todos = periodosRelatorio(c.tipo, c.ano, meses);
  if (!todos.periodos.some(p => Math.max(...p.meses) === ate)) throw new Error('A competência selecionada ainda não está fechada nas Demonstrações.');
  return periodosRelatorio(c.tipo, c.ano, meses.filter(m => m <= ate));
}
export function statusConsideracao(texto: string, salvo?: Consideracao) {
  if (!texto.trim()) return 'Não preenchido';
  return salvo?.revisado_em && salvo.texto === texto ? 'Revisado' : 'Preenchido';
}
export const PERGUNTAS: Record<string, string[]> = {
  'orcamento-resultado': ['Quais foram os principais desvios?', 'Quais contas pressionaram o resultado?', 'Quais riscos existem para o fechamento anual?'],
  carteira: ['Como evoluiu a carteira?', 'Quais movimentos foram relevantes?', 'Quais motivos de cancelamento merecem atenção?'],
  faturamento: ['O faturamento acompanhou o crescimento das vidas?', 'Houve alterações importantes no ticket médio?'],
  assistencial: ['Como evoluiu a sinistralidade?', 'Quais grupos apresentaram maiores variações?', 'Quais indicadores exigem investigação?'],
  'outras-operacoes': ['Como evoluiu o resultado?', 'Houve oscilações relevantes?', 'Qual foi o impacto sobre o resultado geral?'],
  comercializacao: ['Como evoluíram as despesas comerciais?', 'Quais foram os principais desvios?', 'Quais grupos merecem acompanhamento?'],
  provisoes: ['Quais provisões apresentaram maiores variações?', 'Houve constituições ou reversões relevantes?', 'Existem impactos contábeis que merecem destaque?'],
  administrativas: ['Como evoluíram as despesas?', 'Quais grupos gerenciais apresentaram maiores desvios?', 'Como se comportou a relação despesa/faturamento?'],
  analises: ['Quais foram os principais resultados?', 'Quais indicadores merecem atenção?', 'Quais riscos foram identificados?', 'Quais assuntos devem ser discutidos pela diretoria?'],
};
export async function carregarConsideracoes(c: ConfiguracaoRelatorio, usuario: string) {
  const { data, error } = await supabase.from('controladoria_consideracoes').select('*').eq('user_id', usuario).eq('ano', c.ano).eq('tipo', c.tipo).eq('referencia', c.referencia).order('capitulo');
  if (error) throw error;
  return data ?? [];
}
export async function salvarConsideracao(c: ConfiguracaoRelatorio, capitulo: string, texto: string, revisar: boolean, versao: string | null): Promise<Consideracao> {
  if (texto.length > 20000 || (revisar && !texto.trim())) throw new Error('Informe as considerações antes de revisar (máximo de 20.000 caracteres).');
  const { data, error } = await supabase.rpc('controladoria_salvar_consideracao', { p_ano: c.ano, p_tipo: c.tipo, p_referencia: c.referencia, p_capitulo: capitulo, p_texto: texto, p_revisar: revisar, p_versao: versao });
  if (error) throw error;
  if (!data) throw new Error('O salvamento não foi confirmado.');
  return data;
}
