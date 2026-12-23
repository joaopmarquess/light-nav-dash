import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { ControladoriaReport } from './relatorio/controladoriaDados';
import type { DreVisao } from './dreTrimestres';
import { statusConsideracao, type Consideracao } from './relatorio/controladoriaEdicao';
import Quadro from './RelatorioControladoriaQuadro';

type Props = {
  relatorio: ControladoriaReport;
  tipo: DreVisao;
  responsavel: string;
  consideracoes: Consideracao[];
  rascunhos: Record<string, { texto: string; versao: string | null }>;
  textosDisponiveis: boolean;
  onEditar: (id: string) => void;
};
const data = (valor: string) => valor.split('-').reverse().join('/');

export default function RelatorioControladoriaIntegral({ relatorio, tipo, responsavel, consideracoes, rascunhos, textosDisponiveis, onEditar }: Props) {
  const secoes = useRef<Record<string, HTMLElement | null>>({});
  return <article aria-label="Relatório integral de Controladoria" className="mx-auto w-full max-w-5xl space-y-10 border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-10">
    <header className="space-y-5 border-b border-primary/30 pb-8">
      <p className="text-xl font-semibold tracking-widest text-primary">AXIS <span className="text-sm font-normal tracking-normal text-muted-foreground">| CONTROL</span></p>
      <p className="text-sm text-muted-foreground">O Bensaúde · Relatório {tipo.toLowerCase()}</p>
      <h2 className="text-3xl font-semibold text-primary">Relatório de Controladoria</h2>
      {relatorio.capa?.subtitulo.map(linha=><p key={linha} className="text-lg">{linha}</p>)}
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Período aplicado</dt><dd>{data(relatorio.period.de)} a {data(relatorio.period.ate)}</dd></div>
        <div><dt className="text-muted-foreground">Responsável pelas considerações</dt><dd>{responsavel}</dd></div>
        <div><dt className="text-muted-foreground">Dados atualizados em (Brasília)</dt><dd>{new Date(relatorio.generatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">Leitura integral na tela. As fontes, lacunas e defasagens são identificadas em cada quadro. Os PDFs atuais permanecem independentes desta visualização.</p>
    </header>
    <nav aria-label="Sumário do relatório integral" className="space-y-3">
      <h3 className="text-lg font-semibold text-primary">Sumário</h3>
      <ol className="space-y-2">{relatorio.blocks.map(bloco=><li key={bloco.id}>
        <button type="button" className="text-left text-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={()=>secoes.current[bloco.id]?.scrollIntoView({ block: 'start', behavior: 'instant' })}>{bloco.title}</button>
      </li>)}</ol>
    </nav>
    {!textosDisponiveis && <p role="status" className="text-sm">As considerações ainda não foram recuperadas. Os indicadores podem ser consultados abaixo.</p>}
    {relatorio.blocks.map(bloco=>{
      const salvo=consideracoes.find(c=>c.capitulo===bloco.id);
      const texto=rascunhos[bloco.id]?.texto ?? salvo?.texto ?? '';
      return <section key={bloco.id} aria-label={bloco.title} ref={el=>{secoes.current[bloco.id]=el;}} className="scroll-mt-6 space-y-6 border-t border-border pt-8">
        <Quadro bloco={bloco} />
        <section aria-label={`Considerações — ${bloco.title}`} className="space-y-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Considerações da Controladoria</h4>
            <Button size="sm" variant="ghost" aria-label={`Editar considerações — ${bloco.title}`} onClick={()=>onEditar(bloco.id)}>Editar considerações</Button>
          </div>
          <p className="text-xs text-muted-foreground">{textosDisponiveis ? statusConsideracao(texto,salvo) : 'Aguardando recuperação dos textos'}{rascunhos[bloco.id] && texto!==(salvo?.texto ?? '') ? ' · Alterações não salvas' : ''}</p>
          <div data-testid={`consideracao-integral-${bloco.id}`} className="min-h-24 whitespace-pre-wrap text-justify text-sm leading-relaxed">{texto}</div>
        </section>
      </section>;
    })}
    <footer className="border-t pt-4 text-xs text-muted-foreground">AXIS | CONTROL · Fim da visualização integral · {data(relatorio.period.de)} a {data(relatorio.period.ate)}</footer>
  </article>;
}