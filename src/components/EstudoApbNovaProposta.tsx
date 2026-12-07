import { Fragment, useState } from 'react';
import { ArrowLeft, Loader2, Printer } from 'lucide-react';
import { Button } from './ui/button';
import type { novaPropostaApb } from '@/lib/estudoApbNovaProposta';
import { PRECOS_NOVA_PROPOSTA_APB } from '@/lib/estudoApbNovaProposta';
import { montarPropostaPdf } from '@/lib/propostaApbPdf';
import { carregarLogoBensaude } from '@/lib/pdfCapaProposta';
import { lerLimitesCopart } from '@/lib/propostaApbCopart';
import { lerDefaultsApb } from '@/lib/propostaApbDefaults';
import PropostaApbReport from './PropostaApbReport';
import type jsPDF from 'jspdf';
const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export default function EstudoApbNovaProposta({ resultado: proposto, atual, refCarteira, onVoltar }: { atual: ReturnType<typeof novaPropostaApb>; resultado: ReturnType<typeof novaPropostaApb>; refCarteira: string; onVoltar: () => void }) {
 const [modo, setModo] = useState<'atual' | 'proposto'>('proposto');
 const [doc, setDoc] = useState<jsPDF | null>(null);
 const [gerando, setGerando] = useState(false);
 const [erroPdf, setErroPdf] = useState('');
 const gerar = async () => {
  setGerando(true); setErroPdf('');
  try {
   setDoc(montarPropostaPdf(lerDefaultsApb(window.localStorage)[4], lerLimitesCopart(window.localStorage), await carregarLogoBensaude(), PRECOS_NOVA_PROPOSTA_APB));
  } catch { setErroPdf('Não foi possível gerar a proposta. Tente novamente.'); }
  finally { setGerando(false); }
 };
 const resultado = modo === 'atual' ? atual : proposto;
 const nomes = ['Titular Enfermaria', 'Titular Apartamento', 'Dependente Enfermaria', 'Dependente Apartamento'];
 return <div className="h-full overflow-y-auto space-y-4 pb-4 [scrollbar-gutter:stable]">
  <PropostaApbReport doc={doc} onClose={() => setDoc(null)} />
  {erroPdf && <p role="alert" className="text-sm text-destructive">{erroPdf}</p>}
  <div className="flex flex-wrap items-center gap-3"><Button variant="ghost" size="sm" onClick={onVoltar}><ArrowLeft className="mr-2 h-4 w-4" />Voltar ao resumo</Button><h2 className="text-lg font-semibold">Nova proposta</h2><div className="flex items-center gap-3"><div role="group" aria-label="Atual/Proposto" className="flex border border-border rounded-md p-0.5">{(["atual", "proposto"] as const).map(v => <Button key={v} size="sm" variant={modo === v ? "secondary" : "ghost"} aria-pressed={modo === v} onClick={() => setModo(v)}>{v === "atual" ? "Atual" : "Proposto"}</Button>)}</div><Button size="sm" variant="outline" disabled={gerando} onClick={gerar}>{gerando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}Gerar Proposta</Button></div><span className="text-xs text-muted-foreground">Ativos em {refCarteira.split('-').reverse().join('/')} · Planos 2290, 2490 e 2890</span></div>
  <div className="flex flex-wrap gap-x-12 gap-y-3 border-y border-border py-4"><div><p className="text-xs text-muted-foreground">Faturamento mensal {modo === "atual" ? "atual" : "proposto"}</p><p className="text-3xl font-semibold tabular-nums">{moeda(resultado.total)}</p></div><div><p className="text-xs text-muted-foreground">Vidas ativas</p><p className="text-2xl font-semibold">{resultado.totalVidas.toLocaleString('pt-BR')}</p></div><div><p className="text-xs text-muted-foreground">Titulares / Dependentes</p><p className="text-2xl font-semibold">{resultado.vidas[0]+resultado.vidas[1]} / {resultado.vidas[2]+resultado.vidas[3]}</p></div></div>
  <p className="text-xs text-muted-foreground">{modo === "atual" ? "Tabela atual por plano · Vigência informada 02/2026 · CPPs do Excel" : "Tabela unificada proposta · CPPs informados por Dênis"} · Mensalidades, sem coparticipação · Sem alteração dos planos atuais</p>
  {resultado.semClassificacao > 0 && <p role="alert" className="text-sm text-destructive">{resultado.semClassificacao} vidas sem dados suficientes de idade, vínculo ou acomodação não compõem o faturamento.</p>}
  <div className="overflow-x-auto"><table aria-label="Nova proposta APB por faixa etária" className="w-full min-w-max text-xs border-collapse tabular-nums"><thead><tr className="bg-muted"><th rowSpan={2} className="p-2 text-left border-b border-border">Faixa etária</th>{nomes.map(n=><th key={n} colSpan={3} className="p-2 border-b border-l border-border">{n}</th>)}<th colSpan={2} className="p-2 border-b border-l border-border">Total</th></tr><tr className="bg-muted">{nomes.map(n=><Fragment key={n}>{['Vidas','CPP (R$)','Faturamento (R$)'].map((h,i)=><th key={n+h} className={`p-2 text-right border-b border-border ${i===0?'border-l':''}`}>{h}</th>)}</Fragment>)}<th className="p-2 text-right border-b border-l border-border">Vidas</th><th className="p-2 text-right border-b border-border">Faturamento (R$)</th></tr></thead><tbody>{resultado.faixas.map(f=><tr key={f.plano+f.faixa} className="even:bg-muted/30"><td className="p-2 whitespace-nowrap border-b border-border">{f.plano ? `${f.plano} · ` : ""}{f.faixa}</td>{nomes.map((n,i)=><FragmentGrupo key={n} vidas={f.vidas[i]} cpp={f.precos[i]} faturamento={f.faturamentos[i]} />)}<td className="p-2 text-right font-semibold border-b border-l border-border">{f.totalVidas}</td><td className="p-2 text-right font-semibold border-b border-border whitespace-nowrap">{moeda(f.total)}</td></tr>)}</tbody><tfoot><tr className="bg-muted font-semibold"><td className="p-2">Total</td>{nomes.map((n,i)=><FragmentGrupo key={n} vidas={resultado.vidas[i]} faturamento={resultado.faturamentos[i]} />)}<td className="p-2 text-right border-l border-border">{resultado.totalVidas}</td><td className="p-2 text-right whitespace-nowrap">{moeda(resultado.total)}</td></tr></tfoot></table></div>
 </div>;
}
function FragmentGrupo({ vidas, cpp, faturamento }: { vidas: number; cpp?: number; faturamento: number }) { return <><td className="p-2 text-right border-b border-l border-border">{vidas}</td><td className="p-2 text-right border-b border-border whitespace-nowrap">{cpp == null ? '—' : moeda(cpp)}</td><td className="p-2 text-right border-b border-border whitespace-nowrap">{moeda(faturamento)}</td></>; }
