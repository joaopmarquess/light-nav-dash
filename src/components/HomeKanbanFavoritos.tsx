import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { carregarFavoritosKanban, dataFavoritoKanban } from "@/lib/outlookKanbanFavoritos";

export default function HomeKanbanFavoritos({ onAbrir }: { onAbrir: (id: string) => void }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["outlook-kanban-favoritos", user?.id], enabled: !!user,
    queryFn: () => carregarFavoritosKanban(user!.id),
  });
  if (!user) return null;
  return <aside aria-label="Cartões favoritos do Kanban" className="min-h-0 overflow-y-auto rounded-xl border border-border/60 bg-card/60 p-3 text-left shadow-[0_2px_10px_hsl(var(--foreground)/0.06)]">
    <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground"><Star className="h-3 w-3" />Kanban · Favoritos</h3>
    {query.isLoading ? <p className="text-xs text-muted-foreground">Carregando favoritos…</p>
      : query.isError ? <p role="alert" className="text-xs text-muted-foreground">Não foi possível carregar favoritos. <button onClick={() => void query.refetch()} className="underline">Tentar novamente</button></p>
      : !query.data?.length ? <p className="text-xs text-muted-foreground">Marque a estrela de um cartão no Kanban.</p>
      : <div className="space-y-2 p-0.5">{query.data.map(c => <article key={c.id} aria-label={c.titulo} className="rounded-md border border-border/50 border-l-[3px] border-l-primary/70 bg-card shadow-[0_1px_3px_hsl(var(--foreground)/0.06)]">
        <button type="button" aria-label={`Abrir demanda: ${c.titulo}`} onClick={() => onAbrir(c.id)} className="block w-full min-w-0 rounded-sm px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <p title={c.titulo} className="truncate text-xs font-medium text-foreground">{c.titulo}</p>
          <p className="mt-0.5 truncate text-[11px] tabular-nums text-muted-foreground">{dataFavoritoKanban(c)}</p>
        </button></article>)}</div>}
  </aside>;
}