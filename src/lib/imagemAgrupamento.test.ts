import { describe, expect, it, vi } from 'vitest';
import { arvoreImagem, limitarCargaImagem, nomearCidadesIbge, linhasVisiveisImagem, NOTA_AGRUPAMENTO_IMAGEM, VISOES_IMAGEM_SB, type AgregadoImagem } from './imagemAgrupamento';
import { readFileSync } from 'node:fs';
const linha = (nivel: number, executor: string | null, soma: number, beneficiarios: number | null, codigo: string | null = null): AgregadoImagem => ({ nivel, executor, soma, beneficiarios, codigo, descricao: codigo ? 'Exame' : null });
describe('Imagem: agrupamento por executor e procedimento', () => {
  it('carrega todos os executores com no máximo três consultas simultâneas, inclusive após uma falha', async () => {
    const carregar = limitarCargaImagem(3), signal = new AbortController().signal;
    let ativas = 0, maximo = 0;
    const iniciadas: number[] = [];
    const liberar: (() => void)[] = [];
    const resultados = Array.from({length: 7}, (_, i) => carregar(async () => {
      iniciadas.push(i); ativas++; maximo = Math.max(maximo,ativas);
      await new Promise<void>(r => liberar.push(r)); ativas--;
      if(i === 1) throw new Error('Falha de leitura');
      return i;
    },signal));
    const encerradas = Promise.allSettled(resultados);
    for(let i=0;i<7;i++) { await vi.waitFor(()=>expect(liberar.length).toBeGreaterThan(0)); liberar.shift()!(); }
    expect((await encerradas).filter(r=>r.status==='fulfilled')).toHaveLength(6);
    expect(iniciadas).toEqual([0,1,2,3,4,5,6]); expect(maximo).toBe(3);
  });
  it('não consulta uma carga cancelada enquanto aguardava sua vez', async () => {
    const carregar = limitarCargaImagem(1), controller = new AbortController();
    let liberar!: () => void, consultou = false;
    const primeira = carregar(()=>new Promise<void>(r=>{liberar=r;}),new AbortController().signal);
    await vi.waitFor(()=>expect(liberar).toBeTypeOf('function'));
    const segunda = carregar(async ()=>{consultou=true;},controller.signal);
    const rejeitada = expect(segunda).rejects.toThrow();
    controller.abort(); liberar(); await primeira; await rejeitada;
    expect(consultou).toBe(false);
  });
  const dados = [linha(0,null,30,3),linha(1,'B',10,2),linha(1,'A',20,2),linha(3,'A',25,2,'1'),linha(3,'A',-5,1,'2'),linha(3,'B',10,2,'1')];
  it('ordena por soma decrescente, mantém estornos e usa contagens distintas de cada nível', () => {
    const a = arvoreImagem(dados);
    expect(a.total).toBe(30); expect(a.beneficiarios).toBe(3);
    expect(a.executores.map(n => n.nome)).toEqual(['A','B']);
    expect(a.executores[0].beneficiarios).toBe(2);
    expect(a.executores[0].filhos[0].filhos.map(n => n.valor)).toEqual([25,-5]);
  });
  it('começa recolhido e expande somente o executor e a cidade selecionados', () => {
    const a = arvoreImagem(dados), primeiro = a.executores[0];
    expect(linhasVisiveisImagem(a.executores,new Set()).map(l => l.nivel)).toEqual([0,0]);
    expect(linhasVisiveisImagem(a.executores,new Set([primeiro.id])).map(l => l.nivel)).toEqual([0,1,0]);
    expect(linhasVisiveisImagem(a.executores,new Set([primeiro.id,primeiro.filhos[0].id])).map(l => l.nivel)).toEqual([0,1,2,2,0]);
  });
  it('não transforma informação ausente em zero nem inventa cidades', () => {
    const a = arvoreImagem([linha(0,null,0,null),linha(1,'X',0,null),linha(3,'X',0,null,'1')]);
    expect(a.beneficiarios).toBeNull(); expect(a.executores[0].filhos[0].nome).toContain('indisponível');
    expect(a.executores[0].filhos[0].filhos[0].beneficiarios).toBeNull();
    expect(arvoreImagem([])).toEqual({executores:[],total:0,beneficiarios:null});
  });
  it('separa cidades do beneficiário sem misturar procedimentos iguais de cidades diferentes', () => {
    const a = arvoreImagem([linha(0,null,30,2),linha(1,'A',30,2),
      {...linha(2,'A',20,1),cidade:'Votuporanga'}, {...linha(2,'A',10,1),cidade:'Rio Preto'},
      {...linha(3,'A',20,1,'1'),cidade:'Votuporanga'}, {...linha(3,'A',10,1,'1'),cidade:'Rio Preto'}]);
    expect(a.executores[0].filhos.map(c => [c.nome,c.valor,c.filhos[0].valor])).toEqual([['Votuporanga',20,20],['Rio Preto',10,10]]);
    expect(a.executores[0].filhos[0].filhos[0].id).not.toBe(a.executores[0].filhos[1].filhos[0].id);
  });
  it('SB: mantém solicitantes separados e contagens próprias, mesmo com cidade e procedimento iguais', () => {
    const a = arvoreImagem([linha(0,null,30,2),linha(1,'Solicitante A',20,2),linha(1,'Solicitante B',10,1),
      {...linha(2,'Solicitante A',20,2),cidade:'SP-JALES'}, {...linha(2,'Solicitante B',10,1),cidade:'SP-JALES'},
      {...linha(3,'Solicitante A',20,2,'1'),cidade:'SP-JALES'}, {...linha(3,'Solicitante B',10,1,'1'),cidade:'SP-JALES'}]);
    expect(a.executores.map(n => [n.nome,n.valor,n.beneficiarios])).toEqual([['Solicitante A',20,2],['Solicitante B',10,1]]);
    expect(a.executores.map(n => n.filhos[0].filhos[0].valor)).toEqual([20,10]);
    expect(a.beneficiarios).toBe(2);
  });
  it('SB: nível 1 é o executor e o nível 2 segue a chave Cidade/Solicitante', () => {
    const sql = readFileSync('supabase/sql/imagem_sb_por_executor.sql','utf8');
    expect(sql).toContain("trim(e.dscrdexe),''),'Não informado') AS executor");
    expect(sql).toContain("CASE WHEN p_visao='solicitante' THEN coalesce(nullif(trim(b.dscrdsol)");
    expect(sql).toContain("ELSE coalesce(nullif(trim(b.dsbusca)");
    expect(sql).toContain('CASE WHEN count(beneficiario_importado)>0 THEN count(DISTINCT beneficiario) ELSE NULL::bigint END');
    expect(VISOES_IMAGEM_SB.map(v => v.id)).toEqual(['cidade','solicitante']);
  });
  it('MV: a consulta externa busca a cidade pela matrícula no cadastro e conta matrículas, nunca nomes', () => {
    const sql = readFileSync('supabase/sql/imagem_mv_agrupamento.sql','utf8');
    expect(sql).toMatch(/v\.cd_matricula AS beneficiario/);
    expect(sql).toMatch(/count\(DISTINCT beneficiario\)/);
    expect(sql).toContain('LEFT JOIN benef b ON b.cd_matricula = v.cd_matricula');
    expect(sql).toContain('LEFT JOIN munic m ON m.cod_ibge_municipio = b.cd_cidade');
    expect(sql).toContain("ELSE 'Não informado' END AS cidade");
    expect(sql).not.toMatch(/nm_beneficiario/);
  });
  it('SB: vidas de cada nível são distintas e não a soma das cidades ou dos procedimentos', () => {
    const a = arvoreImagem([linha(0,null,30,2),linha(1,'A',30,2),
      {...linha(2,'A',20,2),cidade:'SP-JALES'}, {...linha(2,'A',10,1),cidade:'Não informado'},
      {...linha(3,'A',12,2,'1'),cidade:'SP-JALES'}, {...linha(3,'A',8,1,'2'),cidade:'SP-JALES'}, {...linha(3,'A',10,1,'1'),cidade:'Não informado'}]);
    const [jales] = a.executores[0].filhos;
    expect(a.executores[0].beneficiarios).toBe(2);
    expect(jales.beneficiarios).toBe(2);
    expect(jales.filhos.map(p => p.beneficiarios)).toEqual([2,1]);
    expect(NOTA_AGRUPAMENTO_IMAGEM.sb).toContain('dsbusca');
    expect(NOTA_AGRUPAMENTO_IMAGEM.hipo).toContain('indisponíveis');
  });
  it('MV: troca o código IBGE pelo nome oficial e mantém o código quando não há nome', () => {
    const r = nomearCidadesIbge([{...linha(2,'A',10,1),cidade:'IBGE 3549805'},{...linha(2,'A',5,1),cidade:'IBGE 9999999'},{...linha(2,'A',1,1),cidade:'Não informado'}],{'3549805':'SP-SÃO JOSÉ DO RIO PRETO'});
    expect(r.map(a => a.cidade)).toEqual(['SP-SÃO JOSÉ DO RIO PRETO','IBGE 9999999','Não informado']);
    expect(r.map(a => a.soma)).toEqual([10,5,1]);
  });
});
