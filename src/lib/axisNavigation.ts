import { Home, MapPinned, TrendingUp, FileText, BarChart3, LayoutDashboard, Settings, Building2, Coins, Percent, Users, UserCheck, Stethoscope, CalendarCheck, Search, Trophy, DollarSign, FlaskConical, ListTree, ArrowRightLeft, Map as MapIcon, CalendarRange, Layers, Tags, LogIn, LogOut, Table2, FileBarChart2, Presentation, Wallet, Landmark, AlertTriangle, Calculator, Construction } from "lucide-react";
import { BENCH_SHORT_TEXT, DRE_MENU_NAME, SLIDES_SHORT_TEXT } from "@/control/dreLabels";
import { Scale, PiggyBank, BookOpen, HeartPulse, FolderKanban, Kanban } from "lucide-react";
export type MenuItem = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  /** Id de permissão/tela de um item sem filhos, quando difere do rótulo. */
  id?: string;
  /** `telas`: destinos abertos dentro do item por uma barra horizontal no topo da tela (o item aparece uma vez no menu). */
  children?: { icon: React.ComponentType<{ className?: string }>; label: string; id?: string; nivel?: number; grupo?: string; telas?: string[]; dica?: string }[];
  lab?: MenuItem[];
};

const controlItem: MenuItem = {
    icon: DollarSign,
    label: "Control",
    children: [
      { icon: FileText, label: DRE_MENU_NAME, id: "Control · DRE Gerencial PE" },
      { icon: Scale, label: "Balanço", id: "Control · Balanço" },
      { icon: Landmark, label: "Governança", id: "Control · Governança" },
      // Relatório de Controladoria (Mensal ou Trimestral, sem filtros de período) como submenu do Control (pedido de 18/11/2026); id mantido para preservar permissões.
      { icon: FileBarChart2, label: "Relatório", id: "Relatório · Controladoria" },
      // Plano de Contas (manutenção) voltou a ser menu do Control, fora de Configurações (pedido de 17/12/2026); id mantido para preservar permissões.
      { icon: ListTree, label: "Plano de Contas", id: "Control · Contas" },
      // Submenu "Orçamento" (pedido de 23/11/2026): itens consecutivos com o mesmo grupo abrem sob um título recolhível; ids mantidos para preservar permissões.
      { icon: Coins, label: "Orçamento 2026", id: "Control · Orçamento Vigente", grupo: "Orçamento" },
      { icon: FlaskConical, label: "Simulador 2027", id: "Control · Simulador", grupo: "Orçamento" },
      // Apresentação "Orçamento 2027" (pptx de 23/11/2026; antes "Slides Simulação"): mostra só o slide 4, o Ajuste do Simulador ao vivo; a apresentação completa está no Laboratory.
      { icon: Presentation, label: "Orçamento 2027", id: "Control · Slides Simulação", grupo: "Orçamento" },
    ],
};

/** Menu Financeiro (irmão do Control, pedido de 23/11/2026): contas a receber e inadimplência. */
const financeiroItem: MenuItem = {
  icon: Landmark,
  label: "Financeiro",
  children: [
    { icon: AlertTriangle, label: "Inadimplência", id: "Financeiro · Inadimplência" },
    { icon: AlertTriangle, label: "Inadimplência Compara", id: "Financeiro · Inadimplência Compara" },
    { icon: PiggyBank, label: "Fundos ANS", id: "Financeiro · Fundos ANS" },
  ],
};

/** Ícone do título de cada subgrupo do menu lateral (campo `grupo` dos submenus). */
export const menuSubgroupIcons: Record<string, React.ComponentType<{ className?: string }>> = { "Orçamento": Wallet };

/** Permissão (id antigo) da tela Laboratory › Imagem. */
export const IMAGEM_ID = "Assistencial · Imagem Compara";

/** Permissão da tela Labs › Projetos › Sprints (quadro de demandas de e-mail). O identificador antigo é mantido para preservar permissões, favoritos e histórico. */
export const OUTLOOK_KANBAN_ID = "Outlook Control · Kanban";

/** Telas do estudo SSPMJR (plano 2518); ids antigos mantidos para preservar permissões. */
export const SSPMJR_TELAS = ["2518 Despesas", "2518 Receitas", "2518 Declarações", "2518 Prestadores"];
export const SSPMJR_NOME = "Sindicato Servidores Públicos Municipais de Jales e Região";
/** Nome exibido de cada tela do SSPMJR: sem o "2518" (pedido de 17/12/2026); o id continua o antigo. */
export const rotuloSspmjr = (id: string) => id.replace(/^2518\s+/, "");

// Labs organizado em três menus (pedido de 17/12/2026); ids das telas mantidos para preservar permissões. `grupo` forma um subnível recolhível (Projetos › Uberaba).
export const labItems: MenuItem[] = [
  {
    icon: BookOpen,
    label: "Estudos",
    children: [
      { icon: FileBarChart2, label: "Estudo APB" },
      { icon: CalendarCheck, label: "Simular Datas FM" },
      { icon: Calculator, label: "Facchini" },
      // SSPMJR (pedido de 17/12/2026): um item só no menu; as quatro telas 2518 trocam pela barra horizontal do cabeçalho.
      { icon: Stethoscope, label: "SSPMJR", id: SSPMJR_TELAS[0], telas: SSPMJR_TELAS, dica: SSPMJR_NOME },
    ],
  },
  {
    icon: HeartPulse,
    label: "vAssistencial",
    // Tela única "Imagem" (pedido de 16/12/2026); id antigo mantido para preservar permissões e leitura das bases.
    children: [{ icon: Table2, label: "Imagem", id: IMAGEM_ID }],
  },
  {
    icon: FolderKanban,
    label: "Projetos",
    children: [
      // Painel e Mapa de Uberaba saíram do menu (pedido de 17/12/2026): já estão dentro do Proj. Uberaba › Estudo (Painel e Área).
      { icon: Building2, label: "Proj. Uberaba", id: "Uberaba Timeline" },
      { icon: CalendarRange, label: "Gantt" },
      { icon: Kanban, label: "Sprints", id: OUTLOOK_KANBAN_ID },
    ],
  },
];

/** Permissão (id antigo) do Plano de Contas, submenu do Control. */
export const PLANO_CONTAS_ID = "Control · Contas";
/** Permissão (id antigo) dos Slides do Control, abertos pelo ícone do cabeçalho. */
export const SLIDES_ID = "Control · Dashboards";

export const menuItems: MenuItem[] = [
  { icon: Home, label: "Home" },
  controlItem,
  financeiroItem,
  { icon: Users, label: "Carteira", children: [
    // Visão geral
    { icon: LayoutDashboard, label: "Painel", id: "Carteira · Painel" }, { icon: MapIcon, label: "Área Geográfica", id: "Carteira · Área Geográfica" }, { icon: TrendingUp, label: "Evolução Mensal", id: "Carteira · Evolução Mensal" },
    // Movimento
    { icon: ArrowRightLeft, label: "Movimentação", id: "Carteira · Movimentação" }, { icon: LogIn, label: "Entradas", id: "Carteira · Entradas" }, { icon: LogOut, label: "Saídas", id: "Carteira · Saídas" },
    // Consulta e apoio
    { icon: Search, label: "Consulta", id: "Carteira · Consulta" }, { icon: Table2, label: "Tabelas", id: "Carteira · Tabelas" },
  ] },
  { icon: Percent, label: "Sinistralidade", children: [{ icon: CalendarCheck, label: "Períodos", id: "Sinistralidade · Períodos" }, { icon: Layers, label: "Evolução Produtos", id: "Sinistralidade · Evolução Produtos" }] },
  { icon: Stethoscope, label: "Assistencial", children: [
    { icon: ListTree, label: "Desp. Assistencial", id: "Assistencial · Análise de Despesas Assistenciais" },
  ] },
  // Menu Bench (antes "Mercado", pedido de 27/11/2026): benchmarks de mercado; ids antigos mantidos para preservar permissões.
  { icon: Trophy, label: "Bench", children: [
    { icon: BarChart3, label: "Contábil", id: "Control · Bench C" },
    { icon: BarChart3, label: "Vidas", id: "Carteira · Bench Vidas" },
  ] },
  { icon: Construction, label: "Teste X" },
];

/** Proj. Uberaba aberto direto em Estudo › Simulações › Resultados Comerciais (permissão própria do atalho, mesmo layout do Laboratory). */
export const UBERABA_RESULTADOS_COMERCIAIS = "Proj. Uberaba · Resultados Comerciais";

export const LAB_IDS = new Set<string>(["Laboratory", "Proposta APB", UBERABA_RESULTADOS_COMERCIAIS, ...labItems.flatMap((g) => g.children ? g.children.flatMap((c) => c.telas ?? [c.id ?? c.label]) : [g.id ?? g.label])]);

// menu: menu equivalente na barra lateral principal (ou Laboratory), usado como subtítulo na Home.
export const homeShortcuts = [
  { icon: ListTree, label: "Desp. Assistencial", destination: "Assistencial · Análise de Despesas Assistenciais", menu: "Assistencial" },
  { icon: ArrowRightLeft, label: "Movimentação", destination: "Carteira · Movimentação", menu: "Carteira" },
  { icon: MapIcon, label: "Área Geográfica", destination: "Carteira · Área Geográfica", menu: "Carteira" },
  { icon: Percent, label: "Período", destination: "Sinistralidade · Períodos", menu: "Sinistralidade" },
  { icon: FileText, label: "Demonstrações", destination: "Control · DRE Gerencial PE", menu: "Control" },
  { icon: FlaskConical, label: "Labs", destination: "Laboratory", menu: "Labs" },
  { icon: CalendarRange, label: "Proj. Uberaba", destination: "Uberaba Timeline", menu: "Labs" },
  { icon: Tags, label: "Proposta Uberaba", destination: UBERABA_RESULTADOS_COMERCIAIS, menu: "Labs" },
  { icon: FileBarChart2, label: "Estudo APB", destination: "Estudo APB", menu: "Labs" },
  { icon: CalendarCheck, label: "Simular Datas FM", destination: "Simular Datas FM", menu: "Labs" },
  { icon: Calculator, label: "Facchini", destination: "Facchini", menu: "Labs" },
  { icon: CalendarRange, label: "Gantt", destination: "Gantt", menu: "Labs" },
  { icon: Table2, label: "Imagem", destination: IMAGEM_ID, menu: "Labs" },
  { icon: Layers, label: "Evolução Produtos", destination: "Evolução Produtos", menu: "Sinistralidade" },
  { icon: LayoutDashboard, label: "Painel", destination: "Carteira · Painel", menu: "Carteira" },
  { icon: BarChart3, label: "Vidas", destination: "Carteira · Bench Vidas", menu: "Bench" },
  { icon: BarChart3, label: "Contábil", destination: "Control · Bench C", menu: "Bench" },
];
export type HomeShortcut = { icon: React.ComponentType<{ className?: string }>; label: string; destination: string; menu: string };

/** Agrupa os atalhos da Home pelo menu equivalente, na ordem da barra lateral (Laboratory por último). */
export function homeShortcutGroups(shortcuts: HomeShortcut[] = homeShortcuts) {
  const ordem = [...menuItems.filter(m => m.label !== "Home").map(m => m.label), "Labs"];
  return ordem
    .map(menu => ({ menu, items: shortcuts.filter(s => s.menu === menu) }))
    .filter(g => g.items.length > 0);
}

export const axisPermissionGroups = [
  ...menuItems.map(g => ({
    label: g.label,
    items: g.label === "Home"
      ? [{ id: "Home", label: "Home" }, ...homeShortcuts.map(s => ({ id: s.destination, label: s.label }))]
      : g.children?.filter(c => c.id !== "__cfg_control__").map(c => ({ id: c.id ?? c.label, label: c.grupo ? `${c.grupo} · ${c.label}` : c.label })) ?? [{ id: g.label, label: g.label }],
  })),
  // Slides do Control abrem pelo ícone do cabeçalho (pedido de 27/11/2026); id antigo mantido para preservar permissões.
  { label: "Cabeçalho", items: [{ id: SLIDES_ID, label: "Slides" }] },
  { label: "Labs", items: [{ id: "Laboratory", label: "Labs" }, { id: "Proposta APB", label: "Estudo APB · Antigo (CSV)" }, ...labItems.flatMap(g => g.children ? g.children.flatMap(c => c.telas ? c.telas.map(t => ({ id: t, label: `${g.label.trim()} · ${c.label} · ${rotuloSspmjr(t)}` })) : [{ id: c.id ?? c.label, label: [g.label.trim(), c.grupo, c.label].filter(Boolean).join(" · ") }]) : [{ id: g.id ?? g.label, label: g.label }])] },
];

// Apps com versão de celular: único conteúdo do menu "hamburger" no modo celular.
export const appsCelular: { id: string; label: string; icon: typeof ArrowRightLeft }[] = [
  { id: "Carteira · Movimentação", label: "Movimentação", icon: ArrowRightLeft },
  { id: "Carteira · Área Geográfica", label: "Área Geográfica", icon: MapPinned },
  { id: "Carteira · Painel", label: "Painel do Beneficiário", icon: LayoutDashboard },
  { id: "Control · DRE Gerencial PE", label: "Demonstrações (DRE)", icon: FileText },
  { id: "Control · Bench C", label: "Bench Contábil", icon: BarChart3 },
  { id: "Carteira · Bench Vidas", label: "Bench Vidas", icon: Users },
  { id: "Control · Orçamento Vigente", label: "Orçamento 2026", icon: FileText },
  { id: "Control · Dashboards", label: "Slides do Control", icon: Presentation },
  { id: "Financeiro · Fundos ANS", label: "Fundos ANS", icon: PiggyBank },
];
