import { useQuery } from "@tanstack/react-query";
import { Mail, PanelLeftClose, PanelLeftOpen, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { carregarFavoritosKanban, dataFavoritoKanban } from "@/lib/outlookKanbanFavoritos";

export default function HomeKanbanFavoritos({ onAbrir, onAbrirSprints, recolhido = false, onAlternar }: { onAbrir: (id: string) => void; onAbrirSprints?: () => void; recolhido?: boolean; onAlternar?: () => void }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["outlook-kanban-favoritos", user?.id], enabled: !!user,
    queryFn: () => carregarFavoritosKanban(user!.id),
  });
  if (!user) return null;
  return <aside aria-label="SPRINTS" className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-border/60 bg-card/60 text-left shadow-[0_2px_10px_hsl(var(--foreground)/0.06)]">
    <header className={`flex shrink-0 items-center border-b border-border/50 ${recolhido ? "justify-center px-1 py-2" : "justify-between gap-2 px-3 py-2"}`}>
      {!recolhido && <h3 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground"><button type="button" onClick={onAbrirSprints} aria-label="Abrir Sprints" title="Abrir Sprints" className="rounded-sm p-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Timer className="h-3 w-3" /></button>SPRINTS</h3>}
      {onAlternar && <Button type="button" variant="ghost" size="icon" onClick={onAlternar} aria-label={recolhido ? "Expandir SPRINTS" : "Recolher SPRINTS"} title={recolhido ? "Expandir SPRINTS" : "Recolher SPRINTS"} aria-expanded={!recolhido} aria-controls="home-kanban-lista" className="h-7 w-7 shrink-0 text-muted-foreground">
        {recolhido ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
      </Button>}
    </header>
    <div id="home-kanban-lista" hidden={recolhido} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
    {query.isLoading ? <p className="text-xs text-muted-foreground">Carregando favoritos…</p>
      : query.isError ? <p role="alert" className="text-xs text-muted-foreground">Não foi possível carregar favoritos. <button onClick={() => void query.refetch()} className="underline">Tentar novamente</button></p>
      : !query.data?.length ? <p className="text-xs text-muted-foreground">Marque o cronômetro de um cartão no Sprints.</p>
      : <div className="space-y-2 p-0.5">{query.data.map(c => <article key={c.id} aria-label={c.titulo} className="relative rounded-md border border-border/50 border-l-[3px] border-l-primary/70 bg-card shadow-[0_1px_3px_hsl(var(--foreground)/0.06)]">
        <button type="button" aria-label={`Abrir Sprint: ${c.titulo}`} onClick={() => onAbrir(c.id)} className="block w-full min-w-0 rounded-sm pl-3 pr-9 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <p title={c.titulo} className="truncate text-xs font-medium text-foreground">{c.titulo}</p>
          <p className="mt-0.5 truncate text-[11px] tabular-nums text-muted-foreground">{dataFavoritoKanban(c)}</p>
        </button>
        {c.link_email && <a href={c.link_email} target="_blank" rel="noopener noreferrer" title="Abrir o e-mail original" aria-label="Abrir o e-mail original" className="absolute right-2 top-2 rounded p-0.5 text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Mail className="h-3.5 w-3.5" /></a>}
        </article>)}</div>}
    </div>
  </aside>;
}