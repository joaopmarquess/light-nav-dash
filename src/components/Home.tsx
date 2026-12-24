import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Clock, FlaskConical, Search, Star } from "lucide-react";
import HomeMandala from "@/components/HomeMandala";
import HomeKanbanFavoritos from "@/components/HomeKanbanFavoritos";
import { Button } from "@/components/ui/button";
import { useAxisAccess } from "@/hooks/useAxisAccess";
import { useRecentSubmenus } from "@/hooks/useRecentSubmenus";
import { homeSubmenus, labsHomeGroups, migrateFavoriteDestinations, recentSubmenus } from "@/lib/homeNavigation";
import { OUTLOOK_KANBAN_ID, homeShortcutGroups, homeShortcuts, type HomeShortcut } from "@/lib/axisNavigation";

const FAV_KEY = "axis-home-favoritos-v2";
const ler = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const Home = ({ onNavigate, onAbrirKanban }: { onNavigate: (label: string) => void; onAbrirKanban: (id: string) => void }) => {
  const { can } = useAxisAccess();
  const podeVerKanban = can(OUTLOOK_KANBAN_ID);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [favs, setFavs] = useState<string[]>(() => migrateFavoriteDestinations(localStorage.getItem(FAV_KEY) !== null ? ler(FAV_KEY) : ler("axis-home-favoritos"), localStorage.getItem(FAV_KEY) === null));
  useEffect(() => { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); }, [favs]);
  const recentesQuery = useRecentSubmenus();
  const [somenteLabs, setSomenteLabs] = useState(false);
  const [modo, setModo] = useState<string>(() => localStorage.getItem("axis-home-modo-v2") === "lista" ? "lista" : "mandala");
  const trocarModo = (m: string) => { setModo(m); localStorage.setItem("axis-home-modo-v2", m); };
  const input = useRef<HTMLInputElement>(null);
  const permitidos = useMemo(() => homeSubmenus().filter(s => can(s.destination)).filter((s, i, all) => all.findIndex(item => item.menu === s.menu && item.label === s.label) === i), [can]);
  const labs = useMemo(() => labsHomeGroups(can), [can]);
  const grupos = useMemo(() => somenteLabs ? labs : homeShortcutGroups(permitidos).filter(g => g.menu !== "Labs"), [permitidos, somenteLabs, labs]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); trocarModo("lista"); input.current?.focus(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (modo === "lista") input.current?.focus(); }, [modo]);

  const resultados = useMemo(() => {
    const q = norm(busca.trim()); if (!q) return [];
    return grupos.flatMap(g => g.items.filter(s => norm(`${s.label} ${g.menu}`).includes(q)).map(s => ({ ...s, menu: g.menu })));
  }, [busca, grupos]);
  useEffect(() => setAtivo(0), [busca]);

  const abrir = (s: HomeShortcut) => {
    onNavigate(s.destination);
  };
  const alternarFav = (destination: string) => {
    const f = favs.includes(destination) ? favs.filter(l => l !== destination) : [...favs, destination];
    setFavs(f); localStorage.setItem(FAV_KEY, JSON.stringify(f));
  };
  const porDestino = (ids: string[]) => ids.map(id => [...homeSubmenus(), ...homeShortcuts].find(s => s.destination === id && can(id))).filter(Boolean) as HomeShortcut[];
  const favoritos = porDestino(favs), recentes = recentSubmenus(recentesQuery.data ?? [], can);

  const Item = ({ s, recente = false }: { s: HomeShortcut; recente?: boolean }) => {
    const Icon = recente && s.menu === "Labs" ? FlaskConical : s.icon; const fav = favs.includes(s.destination);
    return (
      <div className="group flex items-center rounded-md hover:bg-accent">
        <button onClick={() => abrir(s)} title={s.label} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm text-foreground">
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{s.label}</span>
        </button>
        <button onClick={() => alternarFav(s.destination)} aria-label={fav ? `Remover ${s.label} dos favoritos` : `Favoritar ${s.label}`}
          className={`px-2 ${fav ? "text-primary" : "text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"}`}>
          <Star className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} />
        </button>
      </div>
    );
  };

  return (
    <div className={`home-screen h-full overflow-y-auto ${podeVerKanban ? "grid grid-cols-[minmax(0,1fr)_220px] gap-4" : ""}`}>
      <div className={`relative w-full px-2 ${modo === "mandala" ? "grid h-full min-h-[480px] grid-rows-[minmax(0,1fr)]" : "space-y-6 pt-14"}`}>
        <header className="absolute left-2 right-2 top-0 z-30 flex h-8 items-center gap-3 text-left">
          <div className="axis-segmented shrink-0" role="group" aria-label="Visualização da Home">
            {[["mandala", "Mandala"], ["lista", "Lista"]].map(([k, l]) => (
              <Button variant="ghost" key={k} aria-pressed={modo === k} onClick={() => trocarModo(k)} className="h-7 px-3 text-xs">{l}</Button>))}
          </div>
          {labs.length > 0 && <Button variant="ghost" aria-label="Somente submenus de Labs" title="Somente submenus de Labs" aria-pressed={somenteLabs} onClick={() => { setSomenteLabs(v => !v); setBusca(""); }} className="h-7 w-7 shrink-0 p-0 text-muted-foreground">
            <span className="relative inline-flex h-4 w-4" aria-hidden="true">
              <FlaskConical className="h-4 w-4" />
              {!somenteLabs && <svg viewBox="0 0 24 24" className="absolute inset-0 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 3 21 21" stroke="hsl(var(--background))" strokeWidth="5" /><path d="M3 3 21 21" /></svg>}
            </span>
          </Button>}
          {modo === "lista" && <div className="min-w-0 max-w-xl basis-64 flex-1">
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

        {modo === "mandala" ? <div className="home-mandala-stage"><HomeMandala key={somenteLabs ? "labs" : "axis"} grupos={grupos} recentes={recentes} abrir={abrir} somenteLabs={somenteLabs} onHome={() => onNavigate("Home")} /></div> : modo === "lista" ? <>
        {!somenteLabs && <div className="mx-auto grid w-full max-w-5xl gap-8 md:grid-cols-2">
          <section aria-labelledby="home-fav">
            <h3 id="home-fav" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Star className="h-3.5 w-3.5" />Favoritos</h3>
            {favoritos.length ? favoritos.map(s => <Item key={s.destination} s={s} />) : <p className="px-2 text-sm text-muted-foreground">Clique na estrela de um atalho para fixá-lo aqui.</p>}
          </section>
          <section aria-labelledby="home-rec">
            <h3 id="home-rec" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Clock className="h-3.5 w-3.5" />Recente</h3>
            {recentesQuery.isError ? <p className="px-2 text-sm text-muted-foreground">Não foi possível carregar Recente. <button onClick={() => void recentesQuery.refetch()} className="underline">Tentar novamente</button></p> : recentes.length ? recentes.map(s => <Item key={s.destination} s={s} recente />) : <p className="px-2 text-sm text-muted-foreground">Os últimos cinco submenus acessados aparecem aqui.</p>}
          </section>
        </div>}

        <section aria-labelledby="home-atalhos" className="mx-auto w-full max-w-5xl">
          <h3 id="home-atalhos" className="mb-4 text-sm font-semibold text-foreground">{somenteLabs ? "Submenus de Labs" : "Todos os atalhos"}</h3>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {grupos.map(({ menu, items }) => (
              <div key={menu} role="group" aria-label={menu}>
                <h4 className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{menu}</h4>
                {items.map(s => <Item key={s.destination} s={s} />)}
              </div>
            ))}
          </div>
        </section>
        </> : null}
      </div>
      {podeVerKanban && <div className="min-h-0 pt-10"><HomeKanbanFavoritos onAbrir={onAbrirKanban} /></div>}
    </div>
  );
};

export default Home;
