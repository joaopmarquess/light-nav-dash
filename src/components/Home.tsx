import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Clock, FlaskConical, Search, Star } from "lucide-react";
import HomeMandala from "@/components/HomeMandala";
import { Button } from "@/components/ui/button";
import { useAxisAccess } from "@/hooks/useAxisAccess";
import { homeShortcutGroups, homeShortcuts, type HomeShortcut } from "@/lib/axisNavigation";

const FAV_KEY = "axis-home-favoritos";
const REC_KEY = "axis-home-recentes";
const ler = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const Home = ({ onNavigate }: { onNavigate: (label: string) => void }) => {
  const { can } = useAxisAccess();
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [favs, setFavs] = useState<string[]>(() => ler(FAV_KEY));
  const [recs, setRecs] = useState<string[]>(() => ler(REC_KEY));
  const [modo, setModo] = useState<string>(() => { const salvo = localStorage.getItem("axis-home-modo-v2"); return salvo === "lista" || salvo === "procura" ? salvo : "mandala"; });
  const trocarModo = (m: string) => { setModo(m); localStorage.setItem("axis-home-modo-v2", m); };
  const input = useRef<HTMLInputElement>(null);
  const permitidos = useMemo(() => homeShortcuts.filter(s => can(s.destination)), [can]);
  const grupos = useMemo(() => homeShortcutGroups(permitidos), [permitidos]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); trocarModo("procura"); input.current?.focus(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (modo === "procura") input.current?.focus(); }, [modo]);

  const resultados = useMemo(() => {
    const q = norm(busca.trim()); if (!q) return [];
    return grupos.flatMap(g => g.items.filter(s => norm(`${s.label} ${g.menu}`).includes(q)).map(s => ({ ...s, menu: g.menu })));
  }, [busca, grupos]);
  useEffect(() => setAtivo(0), [busca]);

  const abrir = (s: HomeShortcut) => {
    const r = [s.label, ...recs.filter(l => l !== s.label)].slice(0, 6);
    setRecs(r); localStorage.setItem(REC_KEY, JSON.stringify(r));
    onNavigate(s.destination);
  };
  const alternarFav = (label: string) => {
    const f = favs.includes(label) ? favs.filter(l => l !== label) : [...favs, label];
    setFavs(f); localStorage.setItem(FAV_KEY, JSON.stringify(f));
  };
  const porLabel = (ls: string[]) => ls.map(l => permitidos.find(s => s.label === l)).filter(Boolean) as HomeShortcut[];
  const favoritos = porLabel(favs), recentes = porLabel(recs);

  const Item = ({ s }: { s: HomeShortcut }) => {
    const Icon = s.icon; const fav = favs.includes(s.label);
    return (
      <div className="group flex items-center rounded-md hover:bg-accent">
        <button onClick={() => abrir(s)} title={s.label} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm text-foreground">
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{s.label}</span>
        </button>
        <button onClick={() => alternarFav(s.label)} aria-label={fav ? `Remover ${s.label} dos favoritos` : `Favoritar ${s.label}`}
          className={`px-2 ${fav ? "text-primary" : "text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"}`}>
          <Star className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} />
        </button>
      </div>
    );
  };

  return (
    <div className="home-screen h-full overflow-y-auto">
      <div className={`w-full px-2 ${modo === "mandala" ? "grid h-full min-h-[480px] grid-rows-[auto_minmax(0,1fr)] gap-1" : "space-y-6"}`}>
        <header className="flex w-full flex-wrap items-end gap-3 text-left">
          <div className="axis-segmented mb-0.5 shrink-0" role="group" aria-label="Visualização da Home">
            {[["mandala", "Mandala"], ["lista", "Lista"], ["procura", "Procura"]].map(([k, l]) => (
              <Button variant="ghost" key={k} aria-pressed={modo === k} onClick={() => trocarModo(k)} className="h-7 px-3 text-xs">{l}</Button>))}
          </div>
          {modo === "procura" && <div className="min-w-0 max-w-xl basis-64 flex-1">
          <label htmlFor="home-busca" className="mb-px block text-[11px] font-normal leading-tight text-muted-foreground">Para onde vamos hoje?</label>
          <div className="relative text-left">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="home-busca" ref={input} value={busca} onChange={e => setBusca(e.target.value)}
              onKeyDown={e => {
                if (e.key === "ArrowDown") { e.preventDefault(); setAtivo(a => Math.min(a + 1, resultados.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setAtivo(a => Math.max(a - 1, 0)); }
                if (e.key === "Enter" && resultados[ativo]) abrir(resultados[ativo]);
                if (e.key === "Escape") setBusca("");
              }}
              placeholder="Buscar tela, menu ou relatório…" aria-label="Buscar tela"
              className="h-8 w-full rounded-md border border-border bg-background pl-9 pr-16 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring" />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">Ctrl K</kbd>
            {busca.trim() && (
              <div role="listbox" className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
                {resultados.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Nenhuma tela encontrada.</p>}
                {resultados.map((s, i) => { const Icon = s.icon; return (
                  <button key={s.label} role="option" aria-selected={i === ativo} onMouseEnter={() => setAtivo(i)} onClick={() => abrir(s)}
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

        {modo === "mandala" ? <div className="home-mandala-stage"><HomeMandala grupos={grupos} recentes={recentes} abrir={abrir} /></div> : modo === "lista" ? <>
        <div className="mx-auto grid w-full max-w-5xl gap-8 md:grid-cols-2 lg:grid-cols-3">
          <section aria-labelledby="home-fav">
            <h3 id="home-fav" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Star className="h-3.5 w-3.5" />Favoritos</h3>
            {favoritos.length ? favoritos.map(s => <Item key={s.label} s={s} />) : <p className="px-2 text-sm text-muted-foreground">Clique na estrela de um atalho para fixá-lo aqui.</p>}
          </section>
          <section aria-labelledby="home-rec">
            <h3 id="home-rec" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><Clock className="h-3.5 w-3.5" />Recentes</h3>
            {recentes.length ? recentes.map(s => <Item key={s.label} s={s} />) : <p className="px-2 text-sm text-muted-foreground">As telas que você abrir por aqui aparecem nesta lista.</p>}
          </section>
          {grupos.find(g => g.menu === "Laboratory") && <section aria-labelledby="home-lab">
            <h3 id="home-lab" className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground"><FlaskConical className="h-3.5 w-3.5" />Laboratory</h3>
            {grupos.find(g => g.menu === "Laboratory")?.items.map(s => <Item key={s.label} s={s} />)}
          </section>}
        </div>

        <section aria-labelledby="home-atalhos" className="mx-auto w-full max-w-5xl">
          <h3 id="home-atalhos" className="mb-4 text-sm font-semibold text-foreground">Todos os atalhos</h3>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {grupos.filter(g => g.menu !== "Laboratory").map(({ menu, items }) => (
              <div key={menu} role="group" aria-label={menu}>
                <h4 className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{menu}</h4>
                {items.map(s => <Item key={s.label} s={s} />)}
              </div>
            ))}
          </div>
        </section>
        </> : null}
      </div>
    </div>
  );
};

export default Home;
