import type { ControladoriaReport, ReportBlock } from './controladoriaDados';
import { statusConsideracao, type Consideracao } from './controladoriaEdicao';

export type RascunhosRelatorio = Record<string, { texto: string; versao: string | null }>;
export type RelatorioFinal = ControladoriaReport & { responsavel: string; statusConsideracoes: Record<string, string> };

/** Copia exatamente a carga aplicada e os textos visíveis, sem consultar, salvar ou revisar. */
export function prepararRelatorioFinal(relatorio: ControladoriaReport, consideracoes: Consideracao[], rascunhos: RascunhosRelatorio, responsavel: string): RelatorioFinal {
  const status: Record<string,string> = {};
  const copiar = (bloco: ReportBlock): ReportBlock => ({ ...bloco,
    cards: bloco.cards.map(c=>({...c})),
    paragraphs: [...bloco.paragraphs], considerations: [],
    table: bloco.table ? {...bloco.table,headers:[...bloco.table.headers],rows:bloco.table.rows.map(r=>[...r])} : undefined,
    chart: bloco.chart ? {...bloco.chart,labels:[...bloco.chart.labels],series:bloco.chart.series.map(s=>({...s,values:[...s.values]}))} : undefined,
    children: bloco.children?.map(copiar),
  });
  const blocks=relatorio.blocks.map(bloco=>{
    const salvo=consideracoes.find(c=>c.capitulo===bloco.id);
    const texto=rascunhos[bloco.id]?.texto ?? salvo?.texto ?? '';
    status[bloco.id]=statusConsideracao(texto,salvo)+(rascunhos[bloco.id] && texto!==(salvo?.texto ?? '') ? ' · Alterações não salvas' : '');
    return {...copiar(bloco),considerations:texto ? [texto] : []};
  });
  return {...relatorio,period:{...relatorio.period},capa:relatorio.capa ? {...relatorio.capa,subtitulo:[...relatorio.capa.subtitulo],logo:undefined} : undefined,blocks,conclusions:[],semConclusao:true,responsavel,statusConsideracoes:status};
}