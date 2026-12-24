import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, Copy, ExternalLink, Inbox, Mail, Plus, Search, Star, Trash2, User, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FILTRO_VAZIO, PRIORIDADES_KANBAN, STATUS_KANBAN, atrasadoKanban, cartoesBucketKanban, comStatus, dataBrKanban, dataHoraBrKanban, duplicarCartaoKanban, filtrarCartoesKanban, hojeBrasilia,
  idsBlocoKanban, novoRascunhoKanban, ordenarColunaKanban, responsaveisKanban, rotuloPrioridadeKanban, validarCartaoKanban,
  type CartaoKanban, type FiltroKanban, type PrioridadeKanban, type RascunhoKanban, type StatusKanban,
} from "@/lib/outlookKanban";

type Linha = Tables<"outlook_kanban_cartoes">;
const TABELA = "outlook_kanban_cartoes";
const deLinha = (l: Linha): CartaoKanban => ({
  id: l.id, criadoEm: l.criado_em, titulo: l.titulo, descricao: l.descricao, remetente: l.remetente, assunto: l.assunto, recebidoEm: l.recebido_em,
  responsavel: l.responsavel, prazo: l.prazo, prioridade: l.prioridade as PrioridadeKanban, status: l.status as StatusKanban, linkEmail: l.link_email, concluidoEm: l.concluido_em,
  importadoEm: l.importado_em, pastaOrigem: l.pasta_origem, favorito: l.favorito,
});
const paraLinha = (r: RascunhoKanban) => ({
  titulo: r.titulo, descricao: r.descricao, remetente: r.remetente, assunto: r.assunto, recebido_em: r.recebidoEm, responsavel: r.responsavel,
  prazo: r.prazo, prioridade: r.prioridade, status: r.status, link_email: r.linkEmail, concluido_em: r.concluidoEm,
});

async function carregar(): Promise<CartaoKanban[]> {
  const todas: Linha[] = [];
  for (;;) {
    const { data, error } = await supabase.from(TABELA).select("*").order("criado_em").order("id").range(todas.length, todas.length + 999);
    if (error) throw error;
    todas.push(...(data ?? []));
    if (!data || data.length === 0 || data.length < 1000) break;
  }
  return todas.map(deLinha);
}

const COR_PRIORIDADE: Record<PrioridadeKanban, string> = { alta: "bg-[hsl(var(--ok-alta))]", media: "bg-[hsl(var(--ok-media))]", baixa: "bg-[hsl(var(--ok-baixa))]" };

type AberturaKanban = { cartaoInicial?: string | null; onCartaoConsumido?: () => void };

export default function OutlookKanban(props: AberturaKanban) {
  const { user } = useAuth();
  return user ? <Quadro key={user.id} usuario={user.id} {...props} /> : null;
}

function Quadro({ usuario, cartaoInicial, onCartaoConsumido }: { usuario: string } & AberturaKanban) {
  const qc = useQueryClient();
  const chave = ["outlook-kanban", usuario];
  const { data: cartoes = [], isLoading, isError, refetch } = useQuery({ queryKey: chave, queryFn: carregar });
  const [filtro, setFiltro] = useState<FiltroKanban>(FILTRO_VAZIO);
  const [edicao, setEdicao] = useState<{ id: string | null; rascunho: RascunhoKanban } | null>(null);
  const [excluindo, setExcluindo] = useState<CartaoKanban | null>(null);
  const [erro, setErro] = useState("");
  const aberturaConsumida = useRef<string | null>(null);
  useEffect(() => {
    if (!cartaoInicial) { aberturaConsumida.current = null; return; }
    if (isLoading || isError || aberturaConsumida.current === cartaoInicial) return;
    aberturaConsumida.current = cartaoInicial;
    const c = cartoes.find(x => x.id === cartaoInicial);
    if (c) { setErro(""); setEdicao({ id: c.id, rascunho: { ...c } }); }
    else toast.error("Esta demanda não está mais disponível no seu quadro.");
    onCartaoConsumido?.();
  }, [cartaoInicial, cartoes, isLoading, isError, onCartaoConsumido]);
  const [sobre, setSobre] = useState<StatusKanban | null>(null);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [modoSelecao, setModoSelecao] = useState(false);
  const [bucketSelecao, setBucketSelecao] = useState<StatusKanban | "todos">("a_fazer");
  const [movendoBloco, setMovendoBloco] = useState<string[] | null>(null);
  const [excluindoBloco, setExcluindoBloco] = useState<string[] | null>(null);
  const [destino, setDestino] = useState<StatusKanban>("em_andamento");
  const hoje = hojeBrasilia();
  const atualizarFavoritos = () => { void qc.invalidateQueries({ queryKey: ["outlook-kanban-favoritos", usuario] }); };

  const favoritar = useMutation({
    mutationFn: async (c: CartaoKanban) => {
      const { data, error } = await supabase.from(TABELA).update({ favorito: !c.favorito }).eq("id", c.id).eq("criado_por", usuario).select().single();
      if (error) throw error;
      return deLinha(data);
    },
    onSuccess: c => {
      qc.setQueryData<CartaoKanban[]>(chave, l => (l ?? []).map(x => x.id === c.id ? c : x));
    },
    onError: () => toast.error("Não foi possível alterar o favorito. Tente novamente."),
    onSettled: atualizarFavoritos,
  });

  const responsaveis = useMemo(() => responsaveisKanban(cartoes), [cartoes]);
  const visiveis = useMemo(() => filtrarCartoesKanban(cartoes, filtro), [cartoes, filtro]);
  const colunas = STATUS_KANBAN.filter(s => filtro.status === "todos" || filtro.status === s.id);
  const filtrando = JSON.stringify(filtro) !== JSON.stringify(FILTRO_VAZIO);
  const elegiveis = cartoesBucketKanban(visiveis, bucketSelecao);
  const bloco = idsBlocoKanban(elegiveis, selecionados);

  const gravar = useMutation({
    mutationFn: async ({ id, rascunho }: { id: string | null; rascunho: RascunhoKanban }) => {
      const q = id ? supabase.from(TABELA).update(paraLinha(rascunho)).eq("id", id) : supabase.from(TABELA).insert(paraLinha(comStatus(rascunho, "ideia", hoje)));
      const { data, error } = await q.select().single();
      if (error) throw error;
      return deLinha(data);
    },
    onSuccess: (c, v) => {
      qc.setQueryData<CartaoKanban[]>(chave, l => v.id ? (l ?? []).map(x => x.id === c.id ? c : x) : [...(l ?? []), c]);
      setEdicao(null); toast.success(v.id ? "Demanda atualizada." : "Demanda criada.");
    },
    onError: () => setErro("Não foi possível gravar a demanda. Os dados digitados foram mantidos."),
    onSettled: atualizarFavoritos,
  });

  const mover = useMutation({
    mutationFn: async ({ id, status, concluidoEm }: { id: string; status: StatusKanban; concluidoEm: string | null }) => {
      const { data, error } = await supabase.from(TABELA).update({ status, concluido_em: concluidoEm }).eq("id", id).select().single();
      if (error) throw error;
      return deLinha(data);
    },
    onMutate: async v => {
      await qc.cancelQueries({ queryKey: chave });
      const antes = qc.getQueryData<CartaoKanban[]>(chave);
      qc.setQueryData<CartaoKanban[]>(chave, l => (l ?? []).map(x => x.id === v.id ? { ...x, status: v.status, concluidoEm: v.concluidoEm } : x));
      return { antes };
    },
    onSuccess: c => qc.setQueryData<CartaoKanban[]>(chave, l => (l ?? []).map(x => x.id === c.id ? c : x)),
    onError: (_e, _v, ctx) => { qc.setQueryData(chave, ctx?.antes); toast.error("Não foi possível mover a demanda."); },
    onSettled: atualizarFavoritos,
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABELA).delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: id => {
      qc.setQueryData<CartaoKanban[]>(chave, l => (l ?? []).filter(x => x.id !== id));
      setExcluindo(null);
      setEdicao(e => e?.id === id ? null : e);
      toast.success("Demanda excluída.");
    },
    onError: () => toast.error("Não foi possível excluir a demanda."),
    onSettled: atualizarFavoritos,
  });

  const agirBloco = useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status?: StatusKanban }) => {
      if (!ids.length) throw new Error("Selecione ao menos uma demanda.");
      const consulta = status
        ? supabase.from(TABELA).update({ status }).in("id", ids)
        : supabase.from(TABELA).delete().in("id", ids);
      const { data, error } = await consulta.select();
      if (error) throw error;
      if (data.length !== ids.length) throw new Error("Nem todas as demandas puderam ser alteradas. Confira o quadro e tente novamente.");
      return data.map(deLinha);
    },
    onSuccess: (dados, v) => {
      const alterados = new Map(dados.map(c => [c.id, c]));
      qc.setQueryData<CartaoKanban[]>(chave, l => v.status
        ? (l ?? []).map(c => alterados.get(c.id) ?? c)
        : (l ?? []).filter(c => !alterados.has(c.id)));
      setSelecionados(l => l.filter(id => !alterados.has(id)));
      setExcluindoBloco(null); setMovendoBloco(null);
      toast.success(`${dados.length} demandas ${v.status ? "movidas" : "excluídas"}.`);
    },
    onError: (e) => { qc.invalidateQueries({ queryKey: chave }); toast.error(e.message || "Não foi possível alterar o bloco. A seleção foi mantida."); },
    onSettled: atualizarFavoritos,
  });
  const ocupado = agirBloco.isPending || mover.isPending || excluir.isPending || gravar.isPending || favoritar.isPending;
  const selecionar = (id: string) => setSelecionados(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id]);
  const iniciarSelecao = (id: string) => {
    if (ocupado) return;
    const c = visiveis.find(c => c.id === id);
    if (!c) return;
    if (!modoSelecao || (bucketSelecao !== "todos" && bucketSelecao !== c.status)) {
      setBucketSelecao(c.status);
      setSelecionados([id]);
    } else setSelecionados(l => l.includes(id) ? l : [...l, id]);
    setModoSelecao(true);
  };
  const cancelarSelecao = () => {
    setSelecionados([]);
    setExcluindoBloco(null); setMovendoBloco(null);
    setModoSelecao(false);
  };

  function soltar(status: StatusKanban, id: string) {
    setSobre(null);
    if (ocupado) return;
    if (selecionados.includes(id)) {
      const ids = idsBlocoKanban(elegiveis, selecionados, id);
      if (ids.length) agirBloco.mutate({ ids, status });
      return;
    }
    const c = cartoes.find(x => x.id === id);
    if (!c || c.status === status) return;
    const novo = comStatus(c, status, hoje);
    mover.mutate({ id, status, concluidoEm: novo.concluidoEm });
  }
  function salvar() {
    if (!edicao) return;
    try { setErro(""); gravar.mutate({ id: edicao.id, rascunho: validarCartaoKanban(edicao.rascunho, hoje) }); }
    catch (e) { setErro(e instanceof Error ? e.message : "Confira os dados da demanda."); }
  }
  const abrir = (c: CartaoKanban | null) => { setErro(""); setEdicao(c ? { id: c.id, rascunho: { ...c } } : { id: null, rascunho: novoRascunhoKanban() }); };
  const duplicar = (c: CartaoKanban) => { setErro(""); setEdicao({ id: null, rascunho: duplicarCartaoKanban(c) }); };
  const campo = (patch: Partial<RascunhoKanban>) => setEdicao(e => e ? { ...e, rascunho: { ...e.rascunho, ...patch } } : e);

  return <section aria-label="Outlook Control | Kanban" className="outlook-kanban flex h-full min-h-0 flex-col gap-3 text-[hsl(var(--ok-text))]">
    <div className="flex min-h-[70px] shrink-0 flex-wrap items-center gap-3 rounded-lg border border-[hsl(var(--ok-line))] bg-[hsl(var(--ok-card))] px-3 py-2 shadow-sm">
      {modoSelecao ? <>
        <Select value={bucketSelecao} onValueChange={v => { const bucket = v as StatusKanban | "todos"; setBucketSelecao(bucket); setSelecionados(l => idsBlocoKanban(cartoesBucketKanban(visiveis, bucket), l)); }} disabled={ocupado}>
          <SelectTrigger aria-label="Filtrar bucket de seleção" className="h-9 w-52"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUS_KANBAN.map(s => <SelectItem key={s.id} value={s.id}>{s.rotulo}</SelectItem>)}<SelectItem value="todos">Todos os buckets</SelectItem></SelectContent>
        </Select>
        <Button variant="ghost" size="sm" disabled={ocupado || !elegiveis.length} onClick={() => setSelecionados(elegiveis.map(c => c.id))}>Todos</Button>
        <Button size="sm" variant="outline" disabled={ocupado || !bloco.length} onClick={() => setMovendoBloco([...bloco])}>Mover</Button>
        <span role="status" className="text-xs font-medium">{bloco.length} selecionados</span>
        <Button size="sm" variant="ghost" disabled={ocupado || !bloco.length} className="text-destructive hover:text-destructive" onClick={() => setExcluindoBloco([...bloco])}><Trash2 className="h-4 w-4" />Excluir</Button>
        <Button variant="ghost" size="icon" className="ml-auto h-9 w-9" aria-label="Cancelar seleção" title="Cancelar seleção" disabled={ocupado} onClick={cancelarSelecao}><X className="h-4 w-4" /></Button>
      </> : <>
      <Rotulo nome="Pesquisar" className="min-w-[220px] flex-1">
        <div className="relative"><Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--ok-soft))]" />
          <Input aria-label="Pesquisar demandas" className="h-9 pl-8" placeholder="Título, remetente, assunto…" value={filtro.busca} onChange={e => setFiltro({ ...filtro, busca: e.target.value })} /></div>
      </Rotulo>
      <Rotulo nome="Responsável" className="w-48">
        <Select value={filtro.responsavel} onValueChange={v => setFiltro({ ...filtro, responsavel: v })}>
          <SelectTrigger aria-label="Filtrar por responsável" className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos</SelectItem>{responsaveis.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
        </Select>
      </Rotulo>
      <Rotulo nome="Prioridade" className="w-36">
        <Select value={filtro.prioridade} onValueChange={v => setFiltro({ ...filtro, prioridade: v as FiltroKanban["prioridade"] })}>
          <SelectTrigger aria-label="Filtrar por prioridade" className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todas</SelectItem>{PRIORIDADES_KANBAN.map(p => <SelectItem key={p.id} value={p.id}>{p.rotulo}</SelectItem>)}</SelectContent>
        </Select>
      </Rotulo>
      <Rotulo nome="Status" className="w-52">
        <Select value={filtro.status} onValueChange={v => setFiltro({ ...filtro, status: v as FiltroKanban["status"] })}>
          <SelectTrigger aria-label="Filtrar por status" className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos</SelectItem>{STATUS_KANBAN.map(s => <SelectItem key={s.id} value={s.id}>{s.rotulo}</SelectItem>)}</SelectContent>
        </Select>
      </Rotulo>
      {filtrando && <Button variant="ghost" size="sm" className="h-9" onClick={() => setFiltro(FILTRO_VAZIO)}>Limpar filtros</Button>}
      <Button size="sm" className="ml-auto h-9 bg-[hsl(var(--ok-navy))] text-[hsl(var(--ok-on-navy))] hover:bg-[hsl(var(--ok-navy)/0.9)]" onClick={() => abrir(null)}><Plus />Nova demanda</Button>
      </>}
    </div>

    {isError ? <div role="alert" className="rounded-lg border border-[hsl(var(--ok-line))] bg-[hsl(var(--ok-card))] p-6 text-sm">Não foi possível carregar as demandas. <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>Tentar novamente</Button></div>
    : <div className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${colunas.length}, minmax(0, 1fr))` }}>
      {colunas.map(col => {
        const itens = ordenarColunaKanban(visiveis.filter(c => c.status === col.id));
        return <div key={col.id} role="region" aria-label={col.rotulo}
          onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (sobre !== col.id) setSobre(col.id); }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre(null); }}
          onDrop={e => { e.preventDefault(); soltar(col.id, e.dataTransfer.getData("text/plain")); }}
          className={`flex min-h-0 flex-col overflow-hidden rounded-lg border bg-[hsl(var(--ok-surface))] transition-colors ${sobre === col.id ? "border-[hsl(var(--ok-navy))] ring-2 ring-[hsl(var(--ok-navy)/0.25)]" : "border-[hsl(var(--ok-line))]"}`}>
          <header className="flex shrink-0 items-center justify-between bg-[hsl(var(--ok-navy))] px-3 py-2 text-[hsl(var(--ok-on-navy))]">
            <h2 className="text-sm font-semibold tracking-wide">{col.rotulo}</h2>
            <div className="flex items-center gap-2"><span className="text-xs tabular-nums opacity-80" aria-label={`${itens.length} demandas`}>{itens.length}</span>
              {col.id === "ideia" && <button type="button" title={`Nova demanda em ${col.rotulo}`} aria-label={`Nova demanda em ${col.rotulo}`} className="rounded p-0.5 opacity-80 hover:bg-[hsl(var(--ok-on-navy)/0.15)] hover:opacity-100" onClick={() => abrir(null)}><Plus className="h-4 w-4" /></button>}</div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-2">
            {isLoading ? <p className="p-3 text-xs text-[hsl(var(--ok-soft))]">Carregando…</p>
            : itens.length === 0 ? <p className="flex flex-col items-center gap-1 px-3 py-8 text-center text-xs text-[hsl(var(--ok-soft))]"><Inbox className="h-5 w-5 opacity-60" />{filtrando ? "Nenhuma demanda com estes filtros" : "Nenhuma demanda"}</p>
            : itens.map(c => <Cartao key={c.id} c={c} hoje={hoje} modoSelecao={modoSelecao} selecionado={bloco.includes(c.id)} selecaoPermitida={bucketSelecao === "todos" || c.status === bucketSelecao} ocupado={ocupado} onIniciarSelecao={() => iniciarSelecao(c.id)} onCancelarSelecao={cancelarSelecao} onSelecionar={() => selecionar(c.id)} onAbrir={() => abrir(c)} onDuplicar={() => duplicar(c)} onExcluir={() => setExcluindo(c)} onFavoritar={() => favoritar.mutate(c)} />)}
          </div>
        </div>;
      })}
    </div>}

    <Dialog open={!!edicao} onOpenChange={o => { if (!o && !gravar.isPending && !excluir.isPending) setEdicao(null); }}>
      {edicao && <DialogContent className="outlook-kanban max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{edicao.id ? "Editar demanda" : "Nova demanda"}</DialogTitle><DialogDescription>Dados da demanda e do e-mail que a originou.</DialogDescription></DialogHeader>
        <form className="grid grid-cols-2 gap-x-3 gap-y-2.5" onSubmit={e => { e.preventDefault(); salvar(); }}>
          <Rotulo nome="Título da demanda" className="col-span-2"><Input autoFocus maxLength={500} value={edicao.rascunho.titulo} onChange={e => campo({ titulo: e.target.value })} /></Rotulo>
          <Rotulo nome="Descrição" className="col-span-2"><Textarea rows={3} maxLength={4000} value={edicao.rascunho.descricao} onChange={e => campo({ descricao: e.target.value })} /></Rotulo>
          <Rotulo nome="Remetente do e-mail"><Input maxLength={320} value={edicao.rascunho.remetente} onChange={e => campo({ remetente: e.target.value })} /></Rotulo>
          <Rotulo nome="Data de recebimento"><Input type="date" value={edicao.rascunho.recebidoEm ?? ""} onChange={e => campo({ recebidoEm: e.target.value || null })} /></Rotulo>
          <Rotulo nome="Assunto original do e-mail" className="col-span-2"><Input maxLength={500} value={edicao.rascunho.assunto} onChange={e => campo({ assunto: e.target.value })} /></Rotulo>
          <Rotulo nome="Link para o e-mail original" className="col-span-2"><Input type="url" inputMode="url" maxLength={2000} placeholder="https://…" value={edicao.rascunho.linkEmail ?? ""} onChange={e => campo({ linkEmail: e.target.value })} /></Rotulo>
          <Rotulo nome="Responsável pela demanda"><Input list="outlook-kanban-responsaveis" maxLength={120} value={edicao.rascunho.responsavel} onChange={e => campo({ responsavel: e.target.value })} /><datalist id="outlook-kanban-responsaveis">{responsaveis.map(r => <option key={r} value={r} />)}</datalist></Rotulo>
          <Rotulo nome="Prazo de conclusão"><Input type="date" value={edicao.rascunho.prazo ?? ""} onChange={e => campo({ prazo: e.target.value || null })} /></Rotulo>
          <Rotulo nome="Prioridade">
            <Select value={edicao.rascunho.prioridade} onValueChange={v => campo({ prioridade: v as PrioridadeKanban })}>
              <SelectTrigger aria-label="Prioridade"><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORIDADES_KANBAN.map(p => <SelectItem key={p.id} value={p.id}>{p.rotulo}</SelectItem>)}</SelectContent>
            </Select>
          </Rotulo>
          <Rotulo nome="Status">
            <Select disabled={!edicao.id} value={edicao.rascunho.status} onValueChange={v => setEdicao(e => e ? { ...e, rascunho: comStatus(e.rascunho, v as StatusKanban, hoje) } : e)}>
              <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent>{STATUS_KANBAN.map(s => <SelectItem key={s.id} value={s.id}>{s.rotulo}</SelectItem>)}</SelectContent>
            </Select>
          </Rotulo>
          {edicao.rascunho.status === "concluido" && <Rotulo nome="Data de conclusão"><Input type="date" value={edicao.rascunho.concluidoEm ?? ""} onChange={e => campo({ concluidoEm: e.target.value || null })} /></Rotulo>}
          {erro && <p role="alert" className="col-span-2 text-sm text-destructive">{erro}</p>}
          <DialogFooter className="col-span-2 mt-1">
            {edicao.id && <Button type="button" variant="ghost" disabled={gravar.isPending || excluir.isPending} className="mr-auto text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setExcluindo(cartoes.find(x => x.id === edicao.id) ?? null)}><Trash2 className="h-4 w-4" />Excluir</Button>}
            <Button type="button" variant="ghost" disabled={gravar.isPending} onClick={() => setEdicao(null)}>Cancelar</Button>
            <Button type="submit" disabled={gravar.isPending} className="bg-[hsl(var(--ok-navy))] text-[hsl(var(--ok-on-navy))] hover:bg-[hsl(var(--ok-navy)/0.9)]">{gravar.isPending ? "Gravando…" : "Gravar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>}
    </Dialog>

    <Dialog open={!!movendoBloco} onOpenChange={o => { if (!o && !agirBloco.isPending) setMovendoBloco(null); }}>
      <DialogContent className="outlook-kanban max-w-sm">
        <DialogHeader><DialogTitle>Mover demandas</DialogTitle><DialogDescription>Escolha o bucket de destino para {movendoBloco?.length ?? 0} demandas selecionadas.</DialogDescription></DialogHeader>
        <Rotulo nome="Bucket de destino">
          <Select value={destino} onValueChange={v => setDestino(v as StatusKanban)} disabled={agirBloco.isPending}>
            <SelectTrigger aria-label="Bucket de destino"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUS_KANBAN.map(s => <SelectItem key={s.id} value={s.id}>{s.rotulo}</SelectItem>)}</SelectContent>
          </Select>
        </Rotulo>
        <DialogFooter><Button variant="ghost" disabled={agirBloco.isPending} onClick={() => setMovendoBloco(null)}>Cancelar</Button><Button disabled={agirBloco.isPending} onClick={() => { if (movendoBloco) agirBloco.mutate({ ids: movendoBloco, status: destino }); }}>Mover</Button></DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog open={!!excluindoBloco} onOpenChange={o => { if (!o && !agirBloco.isPending) setExcluindoBloco(null); }}>
      <AlertDialogContent className="outlook-kanban">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir demandas selecionadas?</AlertDialogTitle>
          <AlertDialogDescription>{excluindoBloco?.length ?? 0} demandas serão removidas definitivamente do seu quadro. Esta ação não pode ser desfeita.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={agirBloco.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={agirBloco.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={e => { e.preventDefault(); if (excluindoBloco) agirBloco.mutate({ ids: excluindoBloco }); }}>{agirBloco.isPending ? "Excluindo…" : "Excluir demandas"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog open={!!excluindo} onOpenChange={o => { if (!o && !excluir.isPending) setExcluindo(null); }}>
      <AlertDialogContent className="outlook-kanban">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir demanda?</AlertDialogTitle>
          <AlertDialogDescription>{excluindo ? `A demanda "${excluindo.titulo}" será removida definitivamente do seu quadro.` : ""}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={excluir.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={excluir.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={e => { e.preventDefault(); if (excluindo) excluir.mutate(excluindo.id); }}>
            {excluir.isPending ? "Excluindo…" : "Excluir"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}

function Rotulo({ nome, className = "", children }: { nome: string; className?: string; children: React.ReactNode }) {
  return <label className={`facchini-field ${className}`}><span className="facchini-field-label">{nome}</span>{children}</label>;
}

function Cartao({ c, hoje, modoSelecao, selecionado, selecaoPermitida, ocupado, onIniciarSelecao, onCancelarSelecao, onSelecionar, onAbrir, onDuplicar, onExcluir, onFavoritar }: { c: CartaoKanban; hoje: string; modoSelecao: boolean; selecionado: boolean; selecaoPermitida: boolean; ocupado: boolean; onIniciarSelecao: () => void; onCancelarSelecao: () => void; onSelecionar: () => void; onAbrir: () => void; onDuplicar: () => void; onExcluir: () => void; onFavoritar: () => void }) {
  const clique = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelarClique = () => { if (clique.current !== null) clearTimeout(clique.current); clique.current = null; };
  useEffect(() => cancelarClique, [modoSelecao, ocupado]);
  const atrasado = atrasadoKanban(c, hoje);
  return <article aria-label={c.titulo} draggable={!ocupado} onDragStart={e => { cancelarClique(); e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "move"; }}
    tabIndex={0} title="Clique para editar; duplo clique para selecionar; botão direito para cancelar seleção"
    onContextMenu={e => { e.preventDefault(); cancelarClique(); if (modoSelecao && !ocupado) onCancelarSelecao(); }}
    onClick={e => {
      if (ocupado || (e.target as HTMLElement).closest("button, a, input")) return;
      cancelarClique();
      if (e.detail < 2) clique.current = setTimeout(() => { clique.current = null; onAbrir(); }, 350);
    }}
    onDoubleClick={e => { if (ocupado || (e.target as HTMLElement).closest("button, a, input")) return; cancelarClique(); onIniciarSelecao(); }}
    onKeyDown={e => {
      if (e.target !== e.currentTarget || ocupado) return;
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); cancelarClique(); if (modoSelecao) onCancelarSelecao(); }
      else if (e.key === "Enter") { e.preventDefault(); onAbrir(); }
      else if (e.key === " ") { e.preventDefault(); if (modoSelecao && selecaoPermitida) onSelecionar(); else onIniciarSelecao(); }
    }}
    className={`group relative shrink-0 cursor-grab overflow-hidden rounded-md border bg-[hsl(var(--ok-card))] py-2 pl-3.5 pr-2.5 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing ${selecionado ? "border-[hsl(var(--ok-navy))] ring-2 ring-inset ring-[hsl(var(--ok-navy)/0.25)]" : "border-[hsl(var(--ok-line))]"}`}>
    <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${COR_PRIORIDADE[c.prioridade]}`} />
    <div className="flex items-start gap-1.5">
      {modoSelecao && <Checkbox aria-label={`Selecionar demanda: ${c.titulo}`} checked={selecionado} disabled={ocupado || !selecaoPermitida} onCheckedChange={onSelecionar} className="mt-0.5" />}
      <span className="min-w-0 flex-1 break-words text-left text-sm font-semibold leading-snug">{c.titulo}</span>
      <div className="mt-0.5 flex shrink-0 items-center gap-1">
        <button type="button" disabled={ocupado} onClick={onFavoritar} aria-pressed={!!c.favorito} title={c.favorito ? "Remover dos favoritos" : "Favoritar demanda"} aria-label={c.favorito ? `Remover dos favoritos: ${c.titulo}` : `Favoritar demanda: ${c.titulo}`} className={`rounded p-0.5 hover:bg-[hsl(var(--ok-surface))] disabled:opacity-40 ${c.favorito ? "text-[hsl(var(--ok-navy))]" : "text-[hsl(var(--ok-soft))]"}`}><Star className={`h-3.5 w-3.5 ${c.favorito ? "fill-current" : ""}`} /></button>
        {c.linkEmail && <a href={c.linkEmail} target="_blank" rel="noopener noreferrer" title="Abrir o e-mail original" aria-label="Abrir o e-mail original" className="rounded p-0.5 text-[hsl(var(--ok-navy))] opacity-70 hover:bg-[hsl(var(--ok-surface))] hover:opacity-100"><ExternalLink className="h-3.5 w-3.5" /></a>}
        {modoSelecao && <>
          <button type="button" onClick={onDuplicar} title="Duplicar demanda" aria-label="Duplicar demanda" className="rounded p-0.5 text-[hsl(var(--ok-soft))] hover:bg-[hsl(var(--ok-surface))] hover:text-[hsl(var(--ok-navy))]"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={onExcluir} title="Excluir demanda" aria-label="Excluir demanda" className="rounded p-0.5 text-[hsl(var(--ok-soft))] hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
        </>}
      </div>
    </div>
    {c.descricao && <p className="mt-1 line-clamp-2 whitespace-pre-line break-words text-xs text-[hsl(var(--ok-soft))]">{c.descricao}</p>}
    {(c.remetente || c.assunto || c.recebidoEm) && <p className="mt-1.5 flex items-start gap-1 text-xs"><Mail className="mt-0.5 h-3 w-3 shrink-0 text-[hsl(var(--ok-soft))]" /><span className="min-w-0 break-words">{[c.remetente, c.assunto].filter(Boolean).join(" · ")}{c.recebidoEm && <span className="text-[hsl(var(--ok-soft))]">{c.remetente || c.assunto ? " · " : ""}recebido em {dataBrKanban(c.recebidoEm)}</span>}</span></p>}
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[hsl(var(--ok-soft))]">
      <span className="flex items-center gap-1"><span aria-hidden className={`h-2 w-2 rounded-full ${COR_PRIORIDADE[c.prioridade]}`} />Prioridade {rotuloPrioridadeKanban(c.prioridade)}</span>
      {c.responsavel && <span className="flex items-center gap-1"><User className="h-3 w-3" />{c.responsavel}</span>}
      {c.prazo && <span className={`flex items-center gap-1 tabular-nums ${atrasado ? "font-semibold text-[hsl(var(--ok-alta))]" : ""}`}><CalendarClock className="h-3 w-3" />Prazo {dataBrKanban(c.prazo)}{atrasado ? " · atrasado" : ""}</span>}
      {c.concluidoEm && <span className="flex items-center gap-1 tabular-nums"><CheckCircle2 className="h-3 w-3" />Concluído em {dataBrKanban(c.concluidoEm)}</span>}
    </div>
    {c.importadoEm && <p className="mt-1 text-[11px] text-[hsl(var(--ok-soft))]">Importado do Outlook em {dataHoraBrKanban(c.importadoEm)}{c.pastaOrigem ? ` · ${c.pastaOrigem}` : ""}</p>}
  </article>;
}
