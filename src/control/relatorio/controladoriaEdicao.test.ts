import { describe, expect, it, vi } from 'vitest';
const rpc=vi.hoisted(()=>vi.fn());
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc}}));
import { periodosEdicao, statusConsideracao, salvarConsideracao, type Consideracao } from './controladoriaEdicao';
const salvo={texto:'Análise real',revisado_em:'2026-12-23T10:00:00Z',updated_at:'2026-12-23T10:00:00Z'} as Consideracao;
describe('Edição do relatório',()=>{
 it('aplica competência escolhida preservando o acumulado até ela',()=>{const p=periodosEdicao({ano:2026,tipo:'Mensal',referencia:4},[1,2,3,4,5]);expect(p.periodos.map(p=>p.meses)).toEqual([[1],[2],[3],[4]]);expect(p.periodos.at(-1)?.fim).toBe('2026-04-30');});
 it('aplica somente trimestres efetivamente fechados e mantém a referência anterior',()=>{const p=periodosEdicao({ano:2026,tipo:'Trimestral',referencia:2},[1,2,3,4,5,6,7]);expect(p.periodos.map(p=>p.meses)).toEqual([[1,2,3],[4,5,6]]);expect(p.inicio.fim).toBe('2025-12-31');expect(()=>periodosEdicao({ano:2026,tipo:'Trimestral',referencia:3},[1,2,3,4,5,6,7])).toThrow('ainda não está fechada');});
 it('rejeita mês não realizado',()=>expect(()=>periodosEdicao({ano:2026,tipo:'Mensal',referencia:12},[1,2,3])).toThrow('ainda não está fechada'));
 it('começa em branco e só mostra revisado para o texto explicitamente revisado',()=>{expect(statusConsideracao('')).toBe('Não preenchido');expect(statusConsideracao('   ')).toBe('Não preenchido');expect(statusConsideracao('Análise real')).toBe('Preenchido');expect(statusConsideracao('Análise real',salvo)).toBe('Revisado');expect(statusConsideracao('Análise alterada',salvo)).toBe('Preenchido');});
 it('salva por período e capítulo com versão e revisão explícita',async()=>{rpc.mockResolvedValueOnce({data:salvo,error:null});await salvarConsideracao({ano:2026,tipo:'Mensal',referencia:4},'carteira','Análise real',true,salvo.updated_at);expect(rpc).toHaveBeenLastCalledWith('controladoria_salvar_consideracao',{p_ano:2026,p_tipo:'Mensal',p_referencia:4,p_capitulo:'carteira',p_texto:'Análise real',p_revisar:true,p_versao:salvo.updated_at});});
 it('não revisa em branco nem aceita texto acima do limite',async()=>{await expect(salvarConsideracao({ano:2026,tipo:'Mensal',referencia:4},'carteira',' ',true,null)).rejects.toThrow('antes de revisar');await expect(salvarConsideracao({ano:2026,tipo:'Mensal',referencia:4},'carteira','x'.repeat(20001),false,null)).rejects.toThrow('máximo');});
 it('não anuncia sucesso quando o servidor rejeita conflito',async()=>{rpc.mockResolvedValueOnce({data:null,error:new Error('Outra aba')});await expect(salvarConsideracao({ano:2026,tipo:'Mensal',referencia:4},'carteira','Texto',false,null)).rejects.toThrow('Outra aba');});
});
