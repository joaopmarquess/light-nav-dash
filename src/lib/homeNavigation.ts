import { homeShortcuts, labItems, menuItems, UBERABA_RESULTADOS_COMERCIAIS, type HomeShortcut } from "./axisNavigation";

/** Every submenu has its own destination; Labs keeps legacy permission IDs. */
export function homeSubmenus(): HomeShortcut[] {
  const main = menuItems.flatMap(g => (g.children ?? []).map(c => ({ icon: c.icon, label: c.label, destination: c.id ?? c.label, menu: g.label })));
  const labs = labItems.flatMap(g => g.children
    ? g.children.map(c => ({ icon: c.icon, label: c.label, destination: c.id ?? c.label, menu: "Labs" }))
    : [{ icon: g.icon, label: g.label, destination: g.id ?? g.label, menu: "Labs" }]);
  const extra = homeShortcuts.filter(s => !["Home", "Laboratory"].includes(s.destination));
  return [...main, ...labs, ...extra].filter((s, i, all) => all.findIndex(x => x.destination === s.destination) === i);
}

export function labsHomeGroups(can: (id: string) => boolean) {
  const groups = labItems.map(g => ({ menu: g.children ? g.label.trim() : "Labs", items: g.children
    ? g.children.map(c => ({ icon: c.icon, label: c.label, destination: c.telas?.find(can) ?? c.id ?? c.label, menu: "Labs" })).filter(s => can(s.destination))
    : [{ icon: g.icon, label: g.label, destination: g.id ?? g.label, menu: "Labs" }].filter(s => can(s.destination)) }));
  const direct = groups.filter(g => g.menu === "Labs").flatMap(g => g.items);
  const extra = homeShortcuts.filter(s => s.menu === "Labs" && s.destination !== "Laboratory" && can(s.destination) && !groups.some(g => g.items.some(x => x.destination === s.destination)));
  // Atalhos extras do Proj. Uberaba ficam junto das telas de Uberaba (menu Projetos), não soltos no centro.
  const projetos = groups.find(g => g.items.some(s => s.destination === "Uberaba Timeline"));
  const soltos = extra.filter(s => !(projetos && s.destination === UBERABA_RESULTADOS_COMERCIAIS));
  if (projetos) { const i = projetos.items.findIndex(s => s.destination === "Uberaba Timeline"); projetos.items.splice(i + 1, 0, ...extra.filter(s => !soltos.includes(s))); }
  return [{ menu: "Labs", items: [...direct, ...soltos] }, ...groups.filter(g => g.menu !== "Labs")].filter(g => g.items.length);
}

export function recentSubmenus(ids: string[], can: (id: string) => boolean): HomeShortcut[] {
  const catalog = homeSubmenus();
  return [...new Set(ids)].flatMap(id => { const s = catalog.find(s => s.destination === id); return s && can(id) ? [s] : []; }).slice(0, 5);
}

export function nextRecentSubmenus(ids: string[], destination: string): string[] {
  if (!homeSubmenus().some(s => s.destination === destination)) return ids;
  return [destination, ...ids.filter(id => id !== destination)].slice(0, 5);
}

export function nextFavoriteSubmenus(ids: string[], destination: string): string[] {
  if (ids.includes(destination)) return ids.filter(id => id !== destination);
  return ids.length >= 5 ? ids : [...ids, destination];
}

/** Move only an existing favorite to another existing favorite's position. */
export function reorderFavoriteSubmenus(ids: string[], source: string, target: string): string[] {
  const from = ids.indexOf(source), to = ids.indexOf(target);
  if (from < 0 || to < 0 || from === to) return ids;
  const reordered = [...ids];
  reordered.splice(from, 1);
  reordered.splice(to, 0, source);
  return reordered;
}

export function migrateFavoriteDestinations(values: string[], legacyLabels = false): string[] {
  const catalog = [...homeSubmenus(), ...homeShortcuts];
  return [...new Set(values.flatMap(value => {
    const shortcut = homeShortcuts.find(s => s.label === value || (value === "Laboratory" && s.destination === "Laboratory"));
    const item = legacyLabels ? shortcut ?? catalog.find(s => s.destination === value) : catalog.find(s => s.destination === value) ?? shortcut;
    return item ? [item.destination] : [];
  }))];
}
