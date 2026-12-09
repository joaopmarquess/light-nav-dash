import { useState } from "react";
import { ArrowDownUp, ArrowLeft, CalendarRange, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { atualizarGantts, chaveGantt, dataGantt, graficoGantt, lerGantts, novaAcaoGantt, ordenarAcoesGantt, type AcaoGantt, type CronogramaGantt } from "@/lib/gantt";
import GanttGrafico from "./GanttGrafico";

const novaAcao = novaAcaoGantt;
export default function Gantt() {
  const { user } = useAuth();
  return user ? <GanttUsuario key={user.id} usuario={user.id} /> : null;
}

function GanttUsuario({ usuario }: { usuario: string }) {
  const [carga] = useState(() => {
    try { return { lista: lerGantts(localStorage.getItem(chaveGantt(usuario))), erro: "" }; }
    catch { return { lista: [] as CronogramaGantt[], erro: "Não foi possível ler os Gantts salvos neste navegador. Os dados existentes foram preservados; tente abrir a tela novamente." }; }
  });
  const [lista, setLista] = useState(carga.lista);
  const [rascunho, setRascunho] = useState<CronogramaGantt | null>(null);
  const [erro, setErro] = useState(carga.erro);
  const [aviso, setAviso] = useState("");
  const [excluir, setExcluir] = useState<CronogramaGantt | null>(null);
  const [descartar, setDescartar] = useState(false);
  const persistir = (id: string, original: CronogramaGantt | undefined, novo: CronogramaGantt | null) => {
    if (carga.erro) throw new Error(carga.erro);
    const proxima = atualizarGantts(localStorage.getItem(chaveGantt(usuario)), original, novo, id);
    localStorage.setItem(chaveGantt(usuario), JSON.stringify(proxima));
    setLista(proxima);
  };
  const salvar = () => {
    if (!rascunho) return;
    try {
      persistir(rascunho.id, lista.find(g => g.id === rascunho.id), { ...rascunho, atualizadoEm: new Date().toISOString() });
      setRascunho(null); setErro(""); setAviso("Gantt salvo neste navegador.");
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar neste navegador."); }
  };
  const remover = () => {
    if (!excluir) return;
    try { persistir(excluir.id, excluir, null); setExcluir(null); setErro(""); setAviso("Gantt excluído."); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível excluir o Gantt neste navegador."); }
  };
  const alterarAcao = (id: string, patch: Partial<AcaoGantt>) => setRascunho(g => g ? { ...g, acoes: g.acoes.map(a => a.id === id ? { ...a, ...patch } : a) } : g);
  const voltar = () => {
    const original = lista.find(g => g.id === rascunho?.id);
    if (JSON.stringify(original) !== JSON.stringify(rascunho)) setDescartar(true);
    else { setRascunho(null); setErro(""); }
  };
  return <div className="h-full overflow-y-auto pb-6 pr-2 [scrollbar-gutter:stable]">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">{rascunho && <Button variant="ghost" size="icon" title="Voltar" aria-label="Voltar" onClick={voltar}><ArrowLeft /></Button>}<CalendarRange className="h-5 w-5 text-primary" /><h1 className="text-xl font-semibold">{rascunho ? "Editar Gantt" : "Gantt"}</h1></div>
      {rascunho ? <Button size="sm" onClick={salvar}><Save />Gravar Gantt</Button> : <Button size="sm" disabled={!!carga.erro} onClick={() => { setErro(""); setAviso(""); setRascunho({ id: crypto.randomUUID(), nome: "", acoes: [novaAcao()], atualizadoEm: "" }); }}><Plus />Novo Gantt</Button>}
    </header>
    {erro && <p role="alert" className="mb-3 text-sm text-destructive">{erro}</p>}
    {aviso && !rascunho && <p role="status" className="mb-3 text-sm text-muted-foreground">{aviso}</p>}
    {rascunho ? <>
      <label className="mb-4 block max-w-xl text-sm font-medium">Nome do Gantt<Input aria-label="Nome do Gantt" className="mt-1" value={rascunho.nome} onChange={e => setRascunho({ ...rascunho, nome: e.target.value })} /></label>
      <div className="overflow-x-auto rounded-md border border-border"><table className="w-full min-w-[1100px] table-fixed text-sm">
        <colgroup><col className="w-[6%]" /><col className="w-[16%]" /><col className="w-[16%]" /><col className="w-[22%]" /><col className="w-[16%]" /><col className="w-[13%]" /><col className="w-[9%]" /><col className="w-[4%]" /></colgroup>
        <thead className="bg-secondary text-secondary-foreground"><tr>{["Ordem", "Marco", "Grupo", "Ação", "Responsável", "Data Início", "Prazo (em dias)", ""].map((h, i) => <th key={i} className="px-2 py-2 text-left">{h}</th>)}</tr></thead>
        <tbody>{rascunho.acoes.map((a, i) => <tr key={a.id} className="border-t border-border">
          <td className="p-2"><Input type="number" step="any" aria-label={`Ordem ${i + 1}`} value={a.ordem == null || Number.isNaN(a.ordem) ? "" : a.ordem} onChange={e => alterarAcao(a.id, { ordem: Number.isNaN(e.target.valueAsNumber) ? undefined : e.target.valueAsNumber })} /></td>
          <td className="p-2"><Input aria-label={`Marco ${i + 1}`} list="gantt-marcos" value={a.marco} onChange={e => alterarAcao(a.id, { marco: e.target.value })} /></td>
          <td className="p-2"><Input aria-label={`Grupo ${i + 1}`} list={`gantt-grupos-${a.id}`} placeholder="Opcional" value={a.grupo} onChange={e => alterarAcao(a.id, { grupo: e.target.value })} /><datalist id={`gantt-grupos-${a.id}`}>{[...new Set(rascunho.acoes.filter(x => x.marco.trim() === a.marco.trim()).map(x => x.grupo.trim()).filter(Boolean))].map(g => <option key={g} value={g} />)}</datalist></td>
          <td className="p-2"><Input aria-label={`Ação ${i + 1}`} placeholder="Opcional" value={a.acao} onChange={e => alterarAcao(a.id, { acao: e.target.value })} /></td>
          <td className="p-2"><Input aria-label={`Responsável ${i + 1}`} value={a.responsavel} onChange={e => alterarAcao(a.id, { responsavel: e.target.value })} /></td>
          <td className="p-2"><Input type="date" lang="pt-BR" aria-label={`Data Início ${i + 1}`} value={a.inicio} onChange={e => alterarAcao(a.id, { inicio: e.target.value })} /></td>
          <td className="p-2"><Input type="number" min={1} step={1} aria-label={`Prazo ${i + 1}`} value={Number.isNaN(a.prazo) ? "" : a.prazo} onChange={e => alterarAcao(a.id, { prazo: e.target.valueAsNumber })} /></td>
          <td className="p-2"><Button variant="ghost" size="icon" title="Excluir linha" aria-label={`Excluir linha ${i + 1}`} className="text-destructive" onClick={() => setRascunho({ ...rascunho, acoes: rascunho.acoes.filter(x => x.id !== a.id) })}><Trash2 className="h-4 w-4" /></Button></td>
        </tr>)}</tbody>
      </table></div>
      <datalist id="gantt-marcos">{[...new Set(rascunho.acoes.map(a => a.marco.trim()).filter(Boolean))].map(m => <option key={m} value={m} />)}</datalist>
      <Button variant="outline" size="sm" className="mt-3" onClick={() => setRascunho({ ...rascunho, acoes: [...rascunho.acoes, novaAcao()] })}><Plus />Adicionar linha</Button>
      <Button variant="outline" size="sm" className="ml-2 mt-3" onClick={() => setRascunho({ ...rascunho, acoes: ordenarAcoesGantt(rascunho.acoes) })}><ArrowDownUp />Ordenar</Button>
      <GanttGrafico acoes={rascunho.acoes} />
    </> : <div className="overflow-x-auto rounded-md border border-border"><table className="w-full text-sm">
      <thead className="bg-secondary text-secondary-foreground"><tr>{["Gantt", "Ações", "Data inicial", "Data final", ""].map((t, i) => <th key={i} className="px-3 py-2 text-left">{t}</th>)}</tr></thead>
      <tbody>{lista.length === 0 ? <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">Nenhum Gantt salvo.</td></tr> : lista.map(g => {
        const grafico = graficoGantt(g.acoes);
        return <tr key={g.id} className="border-t border-border"><td className="px-3 py-2 font-medium">{g.nome}</td><td className="px-3 py-2">{g.acoes.filter(a => a.acao.trim()).length}</td><td className="px-3 py-2 whitespace-nowrap">{grafico ? dataGantt(grafico.inicio) : "—"}</td><td className="px-3 py-2 whitespace-nowrap">{grafico ? dataGantt(grafico.fim) : "—"}</td><td className="px-3 py-2 text-right whitespace-nowrap"><Button variant="ghost" size="icon" title="Abrir e editar" aria-label={`Editar ${g.nome}`} onClick={() => { setErro(""); setAviso(""); setRascunho(structuredClone(g)); }}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" title="Excluir Gantt" aria-label={`Excluir ${g.nome}`} className="text-destructive" onClick={() => setExcluir(g)}><Trash2 className="h-4 w-4" /></Button></td></tr>;
      })}</tbody>
    </table></div>}
    <AlertDialog open={!!excluir} onOpenChange={o => { if (!o) setExcluir(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir Gantt?</AlertDialogTitle><AlertDialogDescription>O cronograma “{excluir?.nome}” e suas ações serão excluídos deste navegador.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={remover}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={descartar} onOpenChange={setDescartar}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Descartar alterações?</AlertDialogTitle><AlertDialogDescription>As alterações não gravadas serão descartadas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Continuar editando</AlertDialogCancel><AlertDialogAction onClick={() => { setRascunho(null); setErro(""); setDescartar(false); }}>Descartar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}