import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Clock, FlaskConical, Search, Star } from "lucide-react";
import { toast } from "sonner";
import HomeMandala from "@/components/HomeMandala";
import HomeKanbanFavoritos from "@/components/HomeKanbanFavoritos";
import { Button } from "@/components/ui/button";
import { useAxisAccess } from "@/hooks/useAxisAccess";
import { useRecentSubmenus } from "@/hooks/useRecentSubmenus";
import { homeSubmenus, labsHomeGroups, migrateFavoriteDestinations, nextFavoriteSubmenus, reorderFavoriteSubmenus, recentSubmenus } from "@/lib/homeNavigation";
import { OUTLOOK_KANBAN_ID, homeShortcutGroups, homeShortcuts, type HomeShortcut } from "@/lib/axisNavigation";

const FAV_KEY = "axis-home-favoritos-v2";
const ler = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const Home = ({ onNavigate, onAbrirKanban }: { onNavigate: (label: string) => void; onAbrirKanban: (id: string) => void }) => {
  const { can } = useAxisAccess();
  const podeVerKanban = can(OUTLOOK_KANBAN_ID);
  const [kanbanRecolhido, setKanbanRecolhido] = useState(false);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [favs, setFavs] = useState<string[]>(() => migrateFavoriteDestinations(localStorage.getItem(FAV_KEY) !== null ? ler(FAV_KEY) : ler("axis-home-favoritos"), localStorage.getItem(FAV_KEY) === null));
  useEffect(() => { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); }, [favs]);
  const recentesQuery = useRecentSubmenus();
  const [somenteLabs, setSomenteLabs] = useState(false);
  const [modo, setModo] = useState<string>(() => ["lista", "mosaico", "icones"].includes(localStorage.getItem("axis-home-modo-v2") ?? "") ? "icones" : "mandala");
  const trocarModo = (m: string) => { setModo(m); localStorage.setItem("axis-home-modo-v2", m); };
  const input = useRef<HTMLInputElement>(null);
  const favoriteDrag = useRef<string | null>(null);
  const ignoreFavoriteClickUntil = useRef(0);
  const permitidos = useMemo(() => homeSubmenus().filter(s => can(s.destination)).filter((s, i, all) => all.findIndex(item => item.menu === s.menu && item.label === s.label) === i), [can]);
  const labs = useMemo(() => labsHomeGroups(can), [can]);
  const grupos = useMemo(() => somenteLabs ? labs : homeShortcutGroups(permitidos).filter(g => g.menu !== "Labs"), [permitidos, somenteLabs, labs]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); trocarModo("icones"); input.current?.focus(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (modo === "icones") input.current?.focus(); }, [modo]);

  const resultados = useMemo(() => {
    const q = norm(busca.trim()); if (!q) return [];
    return grupos.flatMap(g => g.items.filter(s => norm(`${s.label} ${g.menu}`).includes(q)).map(s => ({ ...s, menu: g.menu })));
  }, [busca, grupos]);
  useEffect(() => setAtivo(0), [busca]);

  const abrir = (s: HomeShortcut) => {
    onNavigate(s.destination);
  };
  const alternarFav = (destination: string) => {
    if (!favs.includes(destination) && favs.length >= 5) {
      toast.info("Você pode manter até cinco atalhos favoritos. Remova um para adicionar outro.");
      return;
    }
    const f = nextFavoriteSubmenus(favs, destination);
    setFavs(f); localStorage.setItem(FAV_KEY, JSON.stringify(f));
  };
  const porDestino = (ids: string[]) => ids.map(id => [...homeSubmenus(), ...homeShortcuts].find(s => s.destination === id && can(id))).filter(Boolean) as HomeShortcut[];
  const favoritos = porDestino(favs).slice(0, 5), recentes = recentSubmenus(recentesQuery.data ?? [], can);

  const Item = ({ s, recente = false, area, mostrarEstrela = true, reordenavel = false }: { s: HomeShortcut; recente?: boolean; area?: string; mostrarEstrela?: boolean; reordenavel?: boolean }) => {
    const Icon = recente && s.menu === "Labs" ? FlaskConical : s.icon; const fav = favs.includes(s.destination);
    return (
      <div data-menu={area ?? s.menu} className="home-icon-tile group relative min-w-0 rounded-xl"
        draggable={reordenavel} title={reordenavel ? "Arraste para reorganizar os favoritos" : undefined}
        onDragStart={reordenavel ? e => { favoriteDrag.current = s.destination; e.dataTransfer.setData("text/plain", s.destination); e.dataTransfer.effectAllowed = "move"; } : undefined}
        onDragOver={reordenavel ? e => { if (favoriteDrag.current) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; } } : undefined}
        onDrop={reordenavel ? e => { e.preventDefault(); const source = favoriteDrag.current; if (source) setFavs(ids => reorderFavoriteSubmenus(ids, source, s.destination)); favoriteDrag.current = null; ignoreFavoriteClickUntil.current = Date.now() + 250; } : undefined}
        onDragEnd={reordenavel ? () => { favoriteDrag.current = null; ignoreFavoriteClickUntil.current = Date.now() + 250; } : undefined}>
        <button onClick={() => { if (!reordenavel || Date.now() >= ignoreFavoriteClickUntil.current) abrir(s); }} title={s.label} className="flex min-h-[116px] w-full min-w-0 flex-col items-center justify-start gap-2 px-2 py-3 text-center text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
          <span className="home-app-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"><Icon className="h-6 w-6" /></span>
          <span className="line-clamp-2 text-xs font-medium leading-snug">{s.label}</span>
        </button>
        {mostrarEstrela && <button onClick={() => alternarFav(s.destination)} aria-label={fav ? `Remover ${s.label} dos favoritos` : `Favoritar ${s.label}`}
          className={`absolute right-1 top-1 rounded p-1.5 ${fav ? "text-primary" : "text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"}`}>
          <Star className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} />
        </button>}
      </div>
    );
  };

  return (
    <div className={`home-screen h-full overflow-y-auto ${podeVerKanban ? `grid ${kanbanRecolhido ? "grid-cols-[48px_minmax(0,1fr)]" : "grid-cols-[320px_minmax(0,1fr)]"} gap-4` : ""}`}>
      {podeVerKanban && <div className="sticky top-0 h-full min-h-0 px-1 pb-1"><HomeKanbanFavoritos onAbrirSprints={() => onNavigate(OUTLOOK_KANBAN_ID)} onAbrir={onAbrirKanban} recolhido={kanbanRecolhido} onAlternar={() => setKanbanRecolhido(v => !v)} /></div>}
      <div className={`relative w-full px-2 ${modo === "mandala" ? "grid h-full min-h-[480px] grid-rows-[minmax(0,1fr)]" : "home-mosaic space-y-7 pt-12 pb-8"}`}>
        <header className="absolute left-2 right-2 top-0 z-30 flex h-8 items-center gap-3 text-left">
          <div className="axis-segmented shrink-0" role="group" aria-label="Visualização da Home">
            {[["mandala", "Mandala"], ["icones", "Ícones"]].map(([k, l]) => (
              <Button variant="ghost" key={k} aria-pressed={modo === k} onClick={() => trocarModo(k)} className="h-7 px-3 text-xs">{l}</Button>))}
          </div>
          {labs.length > 0 && <Button variant="ghost" aria-label="Somente submenus de Labs" title="Somente submenus de Labs" aria-pressed={somenteLabs} onClick={() => { setSomenteLabs(v => !v); setBusca(""); }} className="h-7 w-7 shrink-0 p-0 text-muted-foreground">
            <span className="relative inline-flex h-4 w-4" aria-hidden="true">
              <FlaskConical className="h-4 w-4" />
              {!somenteLabs && <svg viewBox="0 0 24 24" className="absolute inset-0 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 3 21 21" stroke="hsl(var(--background))" strokeWidth="5" /><path d="M3 3 21 21" /></svg>}
            </span>
          </Button>}
          {modo === "icones" && <div className="min-w-0 max-w-xl basis-64 flex-1">
          <div className="relative text-left">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="home-busca" ref={input} value={busca} onChange={e => setBusca(e.target.value)}
              onKeyDown={e => {
                if (e.key === "ArrowDown") { e.preventDefault(); setAtivo(a => Math.min(a + 1, resultados.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setAtivo(a => Math.max(a - 1, 0)); }
                if (e.key === "Enter" && resultados[ativo]) abrir(resultados[ativo]);
                if (e.key === "Escape") setBusca("");
              }}
              placeholder="Para onde vamos hoje? Buscar tela, menu ou relatório…" aria-label="Buscar tela"
              className="h-8 w-full rounded-md border border-border bg-background pl-9 pr-16 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring" />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">Ctrl K</kbd>
            {busca.trim() && (
              <div role="listbox" className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
                {resultados.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Nenhuma tela encontrada.</p>}
                {resultados.map((s, i) => { const Icon = s.icon; return (
                  <button key={s.destination} role="option" aria-selected={i === ativo} onMouseEnter={() => setAtivo(i)} onClick={() => abrir(s)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === ativo ? "bg-accent text-accent-foreground" : "text-foreground"}`}>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1">{s.label}</span>
                    <span className="text-xs text-muted-foreground">{s.menu}</span>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                  </button>); })}
              </div>
            )}
          </div>
          </div>}
        </header>

        {modo === "mandala" ? <div className="home-mandala-stage"><HomeMandala key={somenteLabs ? "labs" : "axis"} grupos={grupos} recentes={recentes} abrir={abrir} somenteLabs={somenteLabs} onHome={() => onNavigate("Home")} /></div> : modo === "icones" ? <>
        {!somenteLabs && <div className="grid w-full grid-cols-10 gap-2">
          <section aria-labelledby="home-fav" className="col-span-5 min-w-0">
            <h3 id="home-fav" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Star className="h-3.5 w-3.5" />Favoritos</h3>
            {favoritos.length ? <div className="grid grid-cols-5 gap-2">{favoritos.map(s => <Item key={s.destination} s={s} mostrarEstrela={false} reordenavel />)}</div> : <p className="px-2 text-sm text-muted-foreground">Clique na estrela de um atalho para fixá-lo aqui.</p>}
          </section>
          <section aria-labelledby="home-rec" className="col-span-5 min-w-0">
            <h3 id="home-rec" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Clock className="h-3.5 w-3.5" />Recentes</h3>
            {recentesQuery.isError ? <p className="px-2 text-sm text-muted-foreground">Não foi possível carregar Recente. <button onClick={() => void recentesQuery.refetch()} className="underline">Tentar novamente</button></p> : recentes.length ? <div className="grid grid-cols-5 gap-2">{recentes.map(s => <Item key={s.destination} s={s} recente mostrarEstrela={false} />)}</div> : <p className="px-2 text-sm text-muted-foreground">Os últimos cinco submenus acessados aparecem aqui.</p>}
          </section>
        </div>}

        <section aria-labelledby="home-atalhos" className="w-full">
          <h3 id="home-atalhos" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{somenteLabs ? "Submenus de Labs" : "Todos os Atalhos"}</h3>
          <div className="grid grid-cols-10 gap-2">
            {grupos.flatMap(({ menu, items }) => items.map(s => <Item key={`${menu}-${s.destination}`} s={s} area={menu} />))}
          </div>
        </section>
        </> : null}
      </div>
    </div>
  );
};

export default Home;
