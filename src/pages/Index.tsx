import FacchiniSimulador from "@/components/FacchiniSimulador";
import Gantt from "@/components/Gantt";
import AnaliseDespesasAssistenciais from "@/components/AnaliseDespesasAssistenciais";
import AssistencialImagemSoma from "@/components/AssistencialImagemSoma";
import AssistencialImagemCompara from "@/components/AssistencialImagemCompara";
import CarteiraTrial from "@/components/CarteiraTrial";
import CarteiraTrialGeo from "@/components/CarteiraTrialGeo";
import CarteiraTrialMov from "@/components/CarteiraTrialMov";
import { Home as HomeIcon } from "lucide-react";
import { EmConstrucao } from "@/components/EmConstrucao";
import OrcamentoCelular from "@/components/OrcamentoCelular";
import DRECelular from "@/components/DRECelular";
import DashboardsCelular from "@/control/DashboardsCelular";
import { Orcamento2027Dre } from "@/control/SimuladorAjuste";
import HomeCelular from "@/components/HomeCelular";
import MovimentacaoCelular from "@/components/MovimentacaoCelular";
import AreaGeograficaCelular from "@/components/AreaGeograficaCelular";
import { useIsMobile } from "@/hooks/use-mobile";
import EvolucaoProdutos from "@/components/EvolucaoProdutos";
import MovimentacaoEvolucaoMensal from "@/components/MovimentacaoEvolucaoMensal";
import BenchVidas from "@/components/BenchVidas";
import BenchVidasCelular from "@/components/BenchVidasCelular";
import LaboratoryNav from "@/components/LaboratoryNav";
import CarteiraTabelas from "@/components/CarteiraTabelas";
import FinanceiroInadimplencia from "@/components/FinanceiroInadimplencia";
import FinanceiroInadimplenciaCompara from "@/components/FinanceiroInadimplenciaCompara";
import FinanceiroFundosAns from "@/components/FinanceiroFundosAns";
import { Fragment, useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  TrendingUp,
  FileText,
  BarChart3,
  LayoutDashboard,
  Settings2,
  Settings,
  Building2,
  Coins,
  Percent,
  Users,
  UserCheck,
  Stethoscope,
  ChevronDown,
  LogOut,
  ChevronLeft,
  ChevronsDownUp,
  Plus,
  Calendar as CalendarIcon,
  CalendarCheck,
  Search,
  Trophy,
} from "lucide-react";

const todayBR = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
};
import HomeView from "@/components/Home";
import Entradas from "@/components/Entradas";
import Cancelamentos from "@/components/Cancelamentos";
import CarteiraTrialES from "@/components/CarteiraTrialES";
import CarteiraTrialLancers from "@/components/CarteiraTrialLancers";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const parseBR = (s: string): Date | undefined => {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return undefined;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return isNaN(d.getTime()) ? undefined : d;
};
const formatBR = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

import ConsultaBeneficiarioDenis from "@/components/ConsultaBeneficiarioDenis";
import BIOverview from "@/components/BIOverview";
import CarteiraMapa from "@/components/CarteiraMapa";
import VendasMatriz from "@/components/VendasMatriz";
import SinistralidadeGraficos from "@/components/SinistralidadeGraficos";
import SinistralidadeConsulta from "@/components/SinistralidadeConsulta";
import SinistralidadeNova from "@/components/SinistralidadeNova";
import SinistralidadeCidades from "@/components/SinistralidadeCidades";
import SinistralidadePeriodo from "@/components/SinistralidadePeriodo";
import SinistralidadePeriodosMV from "@/components/SinistralidadePeriodosMV";
import SinistralidadeAPB from "@/components/SinistralidadeAPB";
import SinistralidadeAPBTop10 from "@/components/SinistralidadeAPBTop10";
import Sinistralidade3100 from "@/components/Sinistralidade3100";
import SinistralidadeAPBFaturas from "@/components/SinistralidadeAPBFaturas";
import SinistralidadeAPBAtivos from "@/components/SinistralidadeAPBAtivos";
import SinistralidadeCidade from "@/components/SinistralidadeCidade";
import DREGerencialPE from "@/components/DREGerencialPE";
import Orcamento from "@/components/Orcamento";
import ContabilidadeGraficos from "@/components/ContabilidadeGraficos";
import InteligenciaUberaba from "@/components/InteligenciaUberaba";
import InteligenciaUnimed from "@/components/InteligenciaUnimed";
import Promocoes from "@/components/Promocoes";
import UberabaHospitais from "@/components/UberabaHospitais";
import AdministradorasSim from "@/components/AdministradorasSim";
import SimularDatasFm from "@/components/SimularDatasFm";
import ProdutosLancers from "@/components/ProdutosLancers";
import ControlPainel from "@/control/OrcamentoFaturamento";
import PainelBeneficiario from "@/components/PainelBeneficiario";
import CtrlDRE from "@/control/DRETrial";
import BalancoPatrimonial from "@/control/BalancoPatrimonial";
import Governanca from "@/control/Governanca";
import CtrlHistoricoDRE from "@/control/HistoricoDRE";
import CtrlContas from "@/control/ContasHub";
import CtrlOrcamento from "@/control/OrcamentoTrial";
import CtrlDashboards from "@/control/Dashboards";
import RelatorioControladoriaVisao from "@/control/RelatorioControladoriaVisao";
import CtrlSimulador from "@/control/Simulador";
import CtrlSlidesSimulacao from "@/control/SlidesSimulacao";
import { SLIDES_SIMULADOR_2027 } from "@/control/slidesSimulacao";
import CtrlBench from "@/control/BenchC";
import { BENCH_SHORT_TEXT, BENCH_LONG_TEXT, DRE_FULL_NAME, DRE_MENU_NAME, REPORT_FULL_NAME, REPORT_MENU_NAME, SLIDES_SHORT_TEXT, SLIDES_MEDIUM_TEXT, SLIDES_LONG_TEXT } from "@/control/dreLabels";
import { ListTree, Users2, ArrowLeft } from "lucide-react";

function EntradasComFaixas() {
  const [faixas, setFaixas] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button type="button" onClick={() => setFaixas(v => !v)} title={faixas ? "Voltar às Entradas" : "Faixas Etárias"} aria-label={faixas ? "Voltar às Entradas" : "Faixas Etárias"}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted">
          {faixas ? <ArrowLeft className="h-4 w-4" /> : <Users2 className="h-4 w-4" />}
          {faixas ? "Entradas" : "Faixas Etárias"}
        </button>
      </div>
      {faixas ? <CarteiraTrialLancers /> : <CarteiraTrialES key="ent" modo="entradas" />}
    </div>
  );
}
import OrcamentoFaturamento from "@/components/OrcamentoFaturamento";
import UberabaShell from "@/components/UberabaShell";
import UberabaMapa from "@/components/UberabaMapa";
import UberabaTimeline from "@/components/UberabaTimeline";


import Assistencial from "@/components/Assistencial";
import AssistencialCompetencia from "@/components/AssistencialCompetencia";
import AssistencialConsulta from "@/components/AssistencialConsulta";
import AssistencialAuditoriaSSPMJR from "@/components/AssistencialAuditoriaSSPMJR";
import AssistencialRelatorioExecutor from "@/components/AssistencialRelatorioExecutor";
import AssistencialReceitas2518 from "@/components/AssistencialReceitas2518";
import Assistencial2518Prestadores from "@/components/Assistencial2518Prestadores";
import { useConsultaState } from "@/lib/assistencialConsultaStore";
import { Loader2, DollarSign, FlaskConical, Menu, Presentation } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import EstudoApb from "@/components/EstudoApb";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";



import { useAuth } from "@/hooks/useAuth";
import { APP_VERSION, BUILD_ID } from "@/lib/version";
import logoFull from "@/assets/axis-logo.png.asset.json";
import logoIcon from "@/assets/axis-icon.png.asset.json";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";



import AxisSettings from "@/components/AxisSettings";
import PesquisaApp from "@/components/PesquisaApp";
import { useAxisAccess } from "@/hooks/useAxisAccess";
import { menuItems, labItems, LAB_IDS, UBERABA_RESULTADOS_COMERCIAIS, appsCelular, menuSubgroupIcons, PLANO_CONTAS_ID, SLIDES_ID } from "@/lib/axisNavigation";
const onControlSimulatorViewState = (_enabled: boolean[]) => {};

const Index = () => {
  const navigate = useNavigate();
  const [active, setActiveState] = useState("Home");
  const { can, loading: accessLoading } = useAxisAccess();
  const visibleMenus = menuItems.map(g => ({ ...g, children: g.children?.filter(c => c.id === "__cfg_control__" ? can("Control · Contas") : can(c.id ?? c.label)) })).filter(g => g.children ? g.children.length > 0 : can(g.label));
  const visibleLabs = labItems.map(g => ({ ...g, children: g.children?.filter(c => can(c.id ?? c.label)) })).filter(g => g.children ? g.children.length > 0 : can(g.label));
  const [ctrlSimDirty, setCtrlSimDirty] = useState(false);
  const [ctrlSimBusy, setCtrlSimBusy] = useState(false);
  const setActive = useCallback((next: string) => {
    if (ctrlSimBusy || !can(next)) return;
    if (active === "Control · Simulador" && next !== active && ctrlSimDirty && !window.confirm("Há alterações não salvas. Deseja sair e descartá-las?")) return;
    setActiveState(next);
  }, [active, ctrlSimBusy, ctrlSimDirty, can]);
  useEffect(() => {
    if (accessLoading || (active !== "__no_access__" && can(active))) return;
    if (can("Home")) {
      setActiveState("Home");
      return;
    }
    const first = visibleMenus.flatMap(g => g.children ? g.children.filter(c => c.id !== "__cfg_control__").map(c => c.id ?? c.label) : [g.label])[0] ?? visibleLabs.flatMap(g => g.children ? g.children.map(c => c.id ?? c.label) : [g.label])[0];
    setActiveState(first ?? "__no_access__");
  }, [accessLoading, active, can]);
  const { nome, signOut } = useAuth();
  // Modo celular: menu lateral vira "hamburger" só com os apps que têm versão de celular.
  const celular = useIsMobile();
  const [menuCelular, setMenuCelular] = useState(false);
  const appsCel = appsCelular.filter(a => can(a.id));
  const telaCelular = appsCel.some(a => a.id === active);
  const [ctrlAba, setCtrlAba] = useState<string | null>(null);
  const [ctrlOrcDre, setCtrlOrcDre] = useState(false);
  const [ctrlCfgOpen, setCtrlCfgOpen] = useState(false);
  const [ctrlDreAba, setCtrlDreAba] = useState<"Painel" | "DRE" | "Histórico">("Painel");
  const controlTitle = active === "Control · Balanço" ? "Balanço Patrimonial" : active === "Control · Governança" ? "Governança" : active === "Control · Bench C" ? BENCH_LONG_TEXT : active === "Control · DRE Gerencial PE" ? DRE_FULL_NAME : active === "Control · Dashboards" ? SLIDES_LONG_TEXT : active === "Control · Orçamento Vigente" ? "Orçamento 2026" : active === "Control · Orçamento 2027" ? "old Orçamento 2027" : active === "Control · Simulador" ? "Simulador 2027" : active === "Control · Slides Simulação" ? "Orçamento 2027" : active === "Control · Contas" ? "Plano de Contas" : active === "Relatório · Controladoria" ? REPORT_MENU_NAME : null;
  const controlSubtitle = active === "Control · Dashboards" ? SLIDES_MEDIUM_TEXT : null;
  useEffect(() => {
    if (active === "Control · Orçamento 2027") return;
    Object.keys(localStorage).filter(k => k.startsWith("control:orc27:")).forEach(k => localStorage.removeItem(k));
    setCtrlAba(null);
  }, [active]);
  const [abaOrc, setAbaOrc] = useState("Faturamento");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [labOpen, setLabOpen] = useState<Record<string, boolean>>({});
  const [subgrupoAberto, setSubgrupoAberto] = useState<Record<string, boolean>>({});
  const [collapsed, setCollapsed] = useState(true);
  const [labMenuAberto, setLabMenuAberto] = useState<string | null>(null);

  useEffect(() => {
    const biHandler = () => setActive("B.I. Overview");
    window.addEventListener("open-bi-overview", biHandler);
    const unimedHandler = () => {
      setOpenGroups({ Laboratory: true });
      setLabOpen({ "Uberaba": true });
      setActive("Uberaba");
    };
    window.addEventListener("open-unimed-uberaba", unimedHandler);
    const abrirHandler = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (typeof id === "string") setActive(id); };
    window.addEventListener("axis-abrir", abrirHandler);
    return () => {
      window.removeEventListener("open-bi-overview", biHandler);
      window.removeEventListener("open-unimed-uberaba", unimedHandler);
      window.removeEventListener("axis-abrir", abrirHandler);
    };
  }, [setActive]);


  const consulta = useConsultaState();
  const showConsultaBadge =
    active !== "Consulta" && (consulta.loading || (consulta.triggered && !consulta.revealed && !!consulta.periodo));

  return (
    <div className={`h-screen overflow-hidden flex w-full bg-background ${active === "Control · Simulador" ? "control-simulator-shell" : ""}`}>
      {celular && <Sheet open={menuCelular} onOpenChange={setMenuCelular}>
        <SheetContent side="left" className="w-64 p-0">
          <div className="h-16 flex items-center gap-3 px-4 border-b border-border">
            <img src={logoIcon.url} alt="AXIS" className="h-8 w-8 object-contain" />
            <SheetTitle className="text-base">Modo celular</SheetTitle>
          </div>
          <nav className="p-3 space-y-1">
            <button onClick={() => { setActiveState("Home"); setMenuCelular(false); }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${!telaCelular ? "bg-accent text-primary" : "text-foreground/70"}`}>
              <HomeIcon className="h-4 w-4" />Home</button>
            {appsCel.map(a => <button key={a.id} onClick={() => { setActiveState(a.id); setMenuCelular(false); }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${active === a.id ? "bg-accent text-primary" : "text-foreground/70"}`}>
              <a.icon className="h-4 w-4" />{a.label}</button>)}
            {appsCel.length === 0 && <p className="px-3 text-sm text-muted-foreground">Nenhum app de celular liberado.</p>}
          </nav>
          <div className="absolute bottom-0 inset-x-0 p-3 border-t border-border">
            <button onClick={() => signOut()} className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"><LogOut className="h-4 w-4" /> Sair</button>
          </div>
        </SheetContent>
      </Sheet>}
      <aside
        className={`${celular ? "hidden" : ""} ${collapsed ? "w-16" : "w-64"} border-r border-border bg-card flex flex-col transition-all duration-200`}
      >
        <div className="h-20 flex flex-col items-center justify-center gap-1 px-3 border-b border-border">
          <Tooltip>
            <TooltipTrigger asChild>
              {collapsed ? (
                <img src={logoIcon.url} alt="AXIS" className="h-10 w-10 object-contain" />
              ) : (
                <img src={logoFull.url} alt="AXIS" className="h-12 w-auto max-w-full" />
              )}
            </TooltipTrigger>
            <TooltipContent side="right" className="text-center">
              <div className="text-xs font-semibold tracking-[0.2em]">EXECUTIVE INTELLIGENCE PLATFORM</div>
            </TooltipContent>
          </Tooltip>
          <span className="text-[10px] font-medium text-muted-foreground leading-none" title={`Build ${BUILD_ID}`}>v{APP_VERSION}{!collapsed && <span className="opacity-60"> · build {BUILD_ID}</span>}</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <TooltipProvider delayDuration={150}>
          {visibleMenus.map((item) => {
            const isActive = active === item.label;
            const hasChildren = !!item.children || !!item.lab;
            const isOpen = openGroups[item.label];

            const button = (
              <button
                onClick={() => {
                  if (hasChildren) {
                    if (collapsed) {
                      setCollapsed(false);
                      setOpenGroups({ [item.label]: true });
                    } else {
                      setOpenGroups((p) => ({ [item.label]: !p[item.label] }));
                    }
                  } else {
                    setOpenGroups({});
                    setActive(item.label);
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-accent text-primary"
                    : "text-foreground/70 hover:bg-accent/60 hover:text-primary"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex flex-1 items-center gap-2 text-left">{item.label}<EmConstrucao id={item.label} /></span>
                    {hasChildren && (
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isOpen ? "" : "-rotate-90"}`}
                      />
                    )}
                  </>
                )}
              </button>
            );

            return (
              <div key={item.label}>
                {collapsed || item.label === "Control" ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{button}</TooltipTrigger>
                    <TooltipContent side="right" className="max-w-xs">
                      {item.label === "Control"
                        ? "Control - Acesso ao programa da controladoria"
                        : item.label}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  button
                )}

                {hasChildren && isOpen && !collapsed && (
                  <div className="mt-1 space-y-1">
                    {(item.children ?? []).map((child: any, idx: number, lista: any[]) => {
                      if (child.nivel === 2 && !ctrlCfgOpen && active !== child.id) return null;
                      const childActive = active === (child.id ?? child.label) || ((child.id ?? child.label) === "Painel Orçamento" && active === "Simulação");
                      const grupoChave = child.grupo ? `${item.label}|${child.grupo}` : null;
                      const grupoAtivo = !!child.grupo && lista.some((c: any) => c.grupo === child.grupo && active === (c.id ?? c.label));
                      const grupoAberto = !!grupoChave && (subgrupoAberto[grupoChave] ?? grupoAtivo);
                      const GrupoIcone = child.grupo ? menuSubgroupIcons[child.grupo] ?? child.icon : null;
                      const cabecalho = child.grupo && lista[idx - 1]?.grupo !== child.grupo && GrupoIcone ? (
                        <button
                          key={`grupo-${child.grupo}`}
                          onClick={() => setSubgrupoAberto((p) => ({ ...p, [grupoChave!]: !grupoAberto }))}
                          aria-expanded={grupoAberto}
                          className={`w-full flex items-center gap-3 pl-9 pr-3 py-2 rounded-lg text-sm transition-colors ${grupoAtivo && !grupoAberto ? "bg-accent text-primary font-medium" : grupoAtivo ? "text-primary font-medium hover:bg-accent/60" : "text-foreground/60 hover:bg-accent/60 hover:text-primary"}`}
                        >
                          <GrupoIcone className="h-4 w-4 shrink-0" />
                          <span className="flex-1 text-left whitespace-nowrap">{child.grupo}</span>
                          <ChevronDown className={`h-4 w-4 transition-transform ${grupoAberto ? "" : "-rotate-90"}`} />
                        </button>
                      ) : null;
                      if (child.grupo && !grupoAberto) return cabecalho;
                      return (
                        <Fragment key={child.label}>
                        {cabecalho}
                        <button
                          key={child.label}
                          title={child.id === "Control · Bench C" ? BENCH_LONG_TEXT : child.id === "Control · DRE Gerencial PE" ? DRE_FULL_NAME : child.id === "Control · Dashboards" ? SLIDES_LONG_TEXT : undefined}
                          onClick={() => child.id === "__cfg_control__" ? setCtrlCfgOpen((o) => !o) : setActive((child.id ?? child.label))}
                          className={`w-full flex items-center gap-3 ${child.nivel === 2 || child.grupo ? "pl-14" : "pl-9"} pr-3 py-2 rounded-lg text-sm transition-colors ${
                            childActive
                              ? "bg-accent text-primary font-medium"
                              : "text-foreground/60 hover:bg-accent/60 hover:text-primary"
                          }`}
                        >
                          <child.icon className="h-4 w-4 shrink-0" />
                          <span className="whitespace-nowrap">{child.label}</span>
                          <EmConstrucao id={child.id} />
                        </button>
                        </Fragment>
                      );
                    })}
                  </div>
                )}

                {item.lab && isOpen && !collapsed && (
                  <div className="mt-1 space-y-1">
                    {item.lab.map((sub) => {
                      const subOpen = !!labOpen[sub.label];
                      const subActive = !sub.children && active === sub.label;
                      return (
                        <div key={sub.label}>
                          <button
                            onClick={() =>
                              sub.children
                                ? setLabOpen((p) => ({ [sub.label]: !p[sub.label] }))
                                : setActive(sub.label)
                            }
                            className={`w-full flex items-center gap-3 pl-9 pr-3 py-2 rounded-lg text-sm transition-colors ${
                              subActive
                                ? "bg-accent text-primary font-medium"
                                : "text-foreground/70 hover:bg-accent/60 hover:text-primary"
                            }`}
                          >
                            <sub.icon className="h-4 w-4 shrink-0" />
                            <span className="flex-1 text-left whitespace-nowrap">{sub.label}</span>
                            {sub.children && (
                              <ChevronDown className={`h-4 w-4 transition-transform ${subOpen ? "" : "-rotate-90"}`} />
                            )}
                          </button>
                          {sub.children && subOpen && (
                            <div className="mt-1 space-y-1">
                              {sub.children.map((child) => {
                                const key = child.id ?? child.label;
                                const childActive = active === key || (key === "Painel Orçamento" && active === "Simulação");
                                return (
                                  <button
                                    key={child.label}
                                    onClick={() => setActive(key)}
                                    className={`w-full flex items-center gap-3 pl-14 pr-3 py-2 rounded-lg text-sm transition-colors ${
                                      childActive
                                        ? "bg-accent text-primary font-medium"
                                        : "text-foreground/60 hover:bg-accent/60 hover:text-primary"
                                    }`}
                                  >
                                    <child.icon className="h-4 w-4 shrink-0" />
                                    <span className="whitespace-nowrap">{child.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          </TooltipProvider>
        </nav>

        <div className="p-3 border-t border-border flex justify-between items-center gap-2">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-primary transition-colors"
            aria-label="Recolher menu"
          >
            <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
          </button>
          {!collapsed && Object.values(openGroups).some(Boolean) && (
            <button
              onClick={() => setOpenGroups({})}
              className="h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-primary transition-colors"
              aria-label="Recolher todos os grupos"
              title="Recolher todos os grupos"
            >
              <ChevronsDownUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        {celular && <header className="h-14 border-b border-border bg-card flex items-center gap-3 px-3">
          <Button variant="ghost" size="icon" aria-label="Abrir menu" onClick={() => setMenuCelular(true)}><Menu className="h-5 w-5" /></Button>
          <h1 className="flex-1 truncate text-base font-semibold">{telaCelular ? appsCel.find(a => a.id === active)?.label : "AXIS"}</h1>
          <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center text-primary text-sm font-semibold">{(nome ?? "U").charAt(0).toUpperCase()}</div>
        </header>}
        <header className={`${celular ? "hidden" : ""} h-20 border-b border-border bg-card flex items-center justify-between px-8`}>
          <div>
            {active !== "Facchini" && <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground">{controlTitle ?? (active === "Uberaba Timeline" || active === UBERABA_RESULTADOS_COMERCIAIS ? "Proj. Uberaba" : labItems.find(g => g.label === "Imagem")?.children?.find(c => c.id === active)?.label ?? active)}<EmConstrucao id={active} /></h1>}
            {controlTitle ? controlSubtitle && <p className="text-xs text-muted-foreground">{controlSubtitle}</p> : <p className="text-xs text-muted-foreground">AXIS | Executive Intelligence Platform <span className="italic">by Dênis Santana</span></p>}
          </div>
          <div className="flex items-center gap-3">
            {!accessLoading && <PesquisaApp can={can} onAbrir={setActive} disabled={ctrlSimBusy} />}
            {can(SLIDES_ID) && <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon" aria-label="Slides" aria-pressed={active === SLIDES_ID} disabled={ctrlSimBusy}
                  onClick={() => setActive(SLIDES_ID)}
                  className={cn("h-9 w-9 shrink-0 text-muted-foreground hover:text-primary", active === SLIDES_ID && "bg-accent text-primary")}>
                  <Presentation className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Slides</TooltipContent>
            </Tooltip>}
            {(can("Configurações") || can(PLANO_CONTAS_ID)) && <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Configurações"
                  aria-pressed={active === "Configurações"}
                  disabled={ctrlSimBusy}
                  onClick={() => setActive("Configurações")}
                  className={cn("h-9 w-9 shrink-0 text-muted-foreground hover:text-primary", active === "Configurações" && "bg-accent text-primary")}
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Configurações</TooltipContent>
            </Tooltip>}
            <span className="text-sm text-muted-foreground">Olá, {nome ?? "Usuário"}</span>
            <div className="h-9 w-9 rounded-full bg-accent flex items-center justify-center text-primary text-sm font-semibold">
              {(nome ?? "U").charAt(0).toUpperCase()}
            </div>
            <button disabled={ctrlSimBusy} onClick={() => { if (!ctrlSimDirty || window.confirm("Há alterações não salvas. Deseja sair e descartá-las?")) signOut(); }} title="Sair"
              className="flex items-center gap-1.5 h-9 px-3 rounded-md text-sm text-muted-foreground hover:bg-accent hover:text-primary transition-colors">
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        </header>

        {celular ? <main className="flex-1 min-h-0 overflow-hidden">
          {accessLoading ? <p className="p-4 text-sm text-muted-foreground">Carregando acessos…</p> : telaCelular ? (active === "Carteira · Bench Vidas" ? <BenchVidasCelular /> : active === "Carteira · Área Geográfica" ? <AreaGeograficaCelular /> : active === "Carteira · Painel" ? <div className="h-full overflow-y-auto overscroll-contain p-3 pb-8"><PainelBeneficiario celular /></div> : active === "Control · Dashboards" ? <DashboardsCelular /> : active === "Control · Bench C" ? <CtrlBench celular /> : active === "Control · DRE Gerencial PE" ? <DRECelular /> : active === "Control · Orçamento Vigente" ? <OrcamentoCelular /> : active === "Financeiro · Fundos ANS" ? <FinanceiroFundosAns /> : <MovimentacaoCelular />) : <HomeCelular apps={appsCel} nome={nome} onAbrir={setActiveState} />}
        </main> : <main className={`flex-1 min-h-0 overflow-hidden flex ${LAB_IDS.has(active) ? "flex-row gap-4" : "flex-col"} ${LAB_IDS.has(active) ? "py-8 pl-2 pr-8" : active === "Home" ? "p-2" : active === "Carteira · Bench Vidas" ? "p-3 sm:p-8" : active === "Carteira · Área Geográfica" ? "p-3 sm:p-4" : "p-8"}`}>
          {LAB_IDS.has(active) && (
            <LaboratoryNav items={visibleLabs} active={active} canHome={can("Laboratory")} onSelect={setActive} onMenuOpenChange={setLabMenuAberto} />
          )}
          <div className="min-h-0 min-w-0 flex-1">
          {accessLoading ? <p className="text-sm text-muted-foreground">Carregando acessos…</p> : !can(active) ? <p className="text-sm text-muted-foreground">Nenhum menu autorizado. Solicite acesso ao administrador.</p> : active === "Vendas" ? (
            <Entradas />
          ) : active === "Vendas ate 08/2026" ? (
            <VendasMatriz />
          ) : active === "Cancelamentos" ? (
            <Cancelamentos />
          ) : active === "Painel" ? (
            <ConsultaBeneficiarioDenis />
          ) : active === "DRE Gerencial PE" ? (
            <DREGerencialPE />
          ) : active === "Orçamento" ? (
            <Orcamento />
          ) : active === "Uberaba" ? (
            <UberabaShell />
          ) : active === "Uberaba Timeline" ? (
            <UberabaTimeline />
          ) : active === UBERABA_RESULTADOS_COMERCIAIS ? (
            <UberabaTimeline key="resultados-comerciais" estudoSimulacoes />
          ) : active === "Uberaba Mapa" ? (
            <UberabaMapa />
          ) : active === "Gráficos" ? (
            <ContabilidadeGraficos />


          ) : active === "__removed_dre__" ? (
            <div />

          ) : active === "__removed_sin__" ? (
            <div />

          ) : active === "Planos/Empresas" ? (
            <SinistralidadeNova mode="beneficiario" />
          ) : active === "Período" ? (
            <SinistralidadePeriodo />
          ) : active === "Sinistralidade · Períodos" ? (
            <SinistralidadePeriodosMV />
          ) : active === "Proposta APB" ? (
            <EstudoApb podeAbrirAntigo={can("Proposta APB")} iniciarAntigo />
          ) : active === "Estudo APB" ? (
            <EstudoApb podeAbrirAntigo={can("Proposta APB")} />
          ) : active === "Simular Datas FM" ? (
            <SimularDatasFm />
          ) : active === "Produtos Lancers" ? (
            <ProdutosLancers />
          ) : active === "APB" ? (
            <SinistralidadeAPB />
          ) : active === "APB Top10" ? (
            <SinistralidadeAPBTop10 />
          ) : active === "APB Faturas" ? (
            <SinistralidadeAPBFaturas />
          ) : active === "APB Ativos" ? (
            <SinistralidadeAPBAtivos />
          ) : active === "Bensaúde U12|202606" ? (
            <Sinistralidade3100 />
          ) : active === "Bensaúde U12|202607" ? (
            <Sinistralidade3100
              dataUrl="/data/3100_v2_sinistralidade.json"
              mensalUrl="/data/3100_v2_mensal.json"
            />
          ) : active === "Ultra-X" ? (
            <Sinistralidade3100 key="ultrax" label="Ultra-X" splitTop dataUrl="/data/ultrax_sinistralidade.json" mensalUrl="/data/ultrax_mensal.json" />
          ) : active === "Cidades" ? (
            <SinistralidadeCidade />



          ) : active === "oculto.Empresa" ? (
            <section className="bg-card rounded-xl border border-border shadow-sm h-[calc(100vh-9rem)] flex items-center justify-center text-muted-foreground text-sm">
              Submenu oculto — processamento suspenso.
            </section>
          ) : active === "oculto.Beneficiário" ? (
            <section className="bg-card rounded-xl border border-border shadow-sm h-[calc(100vh-9rem)] flex items-center justify-center text-muted-foreground text-sm">
              Submenu oculto — processamento suspenso.
            </section>


          ) : active === "PBI U12" ? (
            <section className="bg-card rounded-xl border border-border shadow-sm h-[calc(100vh-9rem)] overflow-hidden">
              <iframe
                title="PBI U12"
                src="https://app.powerbi.com/view?r=eyJrIjoiYjJkNjQ3MTYtMjM0Ni00Y2I2LWJiOWItNTcyNWU0YWY0ZTc2IiwidCI6ImM0ZTU0ODgxLWQ1NDktNDQ2Ny1iOGFjLWQ0ZjI1MGM2NzhjNiJ9"
                className="w-full h-full border-0"
                allowFullScreen
              />
            </section>
          ) : active === "__removed_orc_dw__" ? (
            <div />

          ) : active === "Painel Orçamento" ? (
            <OrcamentoFaturamento home onSimulacao={(a) => { setAbaOrc(a); setActive("Simulação"); }} />
          ) : active === "Simulação" ? (
            <OrcamentoFaturamento key={abaOrc} abaInicial={abaOrc} onPainel={() => setActive("Painel Orçamento")} />
          ) : active === "Premiação 4T 2026" ? (
            <Promocoes />
          ) : active === "Administradoras" ? (
            <AdministradorasSim />
          ) : active === "Control · Simulador" ? (
            <CtrlSimulador onViewState={onControlSimulatorViewState} onDirty={setCtrlSimDirty} onBusy={setCtrlSimBusy} />
          ) : active === "Control · DRE Gerencial PE" ? (
            ctrlDreAba === "Histórico" ? <CtrlHistoricoDRE onAba={setCtrlDreAba} /> : ctrlDreAba === "DRE" ? <CtrlDRE onAba={setCtrlDreAba} /> : <CtrlDRE painel onAba={setCtrlDreAba} />
          ) : active === "Control · Bench C" ? (
            <div className="h-[calc(100vh-9rem)] min-h-0"><CtrlBench /></div>
          ) : active === "Control · Contas" ? (
            <ConfiguracoesTela aba="Plano de Contas" can={can} />
          ) : active === "Control · Orçamento Vigente" ? (
            ctrlOrcDre ? <CtrlOrcamento onAba={() => setCtrlOrcDre(false)} /> : <CtrlOrcamento painel onAba={() => setCtrlOrcDre(true)} />
          ) : active === "Relatório · Controladoria" ? (
            <RelatorioControladoriaVisao />
          ) : active === "Control · Dashboards" ? (
            <CtrlDashboards />
          ) : active === "Control · Slides Simulação" ? (
            <div className="h-[calc(100vh-9rem)] min-h-0"><Orcamento2027Dre /></div>
          ) : active === "Facchini" ? (
            <FacchiniSimulador />
          ) : active === "Gantt" ? (
            <Gantt />
          ) : active === "Slides Simulador 2027" ? (
            <div className="h-[calc(100vh-9rem)] min-h-0"><CtrlSlidesSimulacao key="lab" slides={SLIDES_SIMULADOR_2027} /></div>
          ) : active === "Control · Orçamento 2027" ? (
            ctrlAba ? (
              <ControlPainel key={ctrlAba} abaInicial={ctrlAba} onPainel={() => setCtrlAba(null)} />
            ) : (
              <ControlPainel home onSimulacao={(a) => setCtrlAba(a)} />
            )
          ) : active === "B.I. Overview" ? (
            <BIOverview />
          ) : active === "Mapa" ? (
            <CarteiraMapa />
          ) : active === "Gráfico Sinistralidade" ? (
            <SinistralidadeGraficos />
          ) : active === "Carteira · Entradas" ? (
            <EntradasComFaixas />
          ) : active === "Carteira · Saídas" ? (
            <CarteiraTrialES key="sai" modo="saidas" />
          ) : active === "Financeiro · Inadimplência" ? (
            <FinanceiroInadimplencia />
          ) : active === "Control · Governança" ? (
            <Governanca />
          ) : active === "Control · Balanço" ? (
            <BalancoPatrimonial />
          ) : active === "Financeiro · Inadimplência Compara" ? (
            <FinanceiroInadimplenciaCompara />
          ) : active === "Financeiro · Fundos ANS" ? (
            <FinanceiroFundosAns />
          ) : active === "Carteira · Tabelas" ? (
            <CarteiraTabelas />
          ) : active === "Carteira · Movimentação" ? (
            <MovimentacaoResponsiva />
          ) : active === "Evolução Produtos" || active === "Sinistralidade · Evolução Produtos" ? (
            <EvolucaoProdutos />
          ) : active === "Carteira · Evolução Mensal" ? (
            <MovimentacaoEvolucaoMensal />
          ) : active === "Carteira · Bench Vidas" ? (
            <div className="h-full min-h-0"><BenchVidas /></div>
          ) : active === "Carteira · Área Geográfica" ? (
            <CarteiraTrialGeo />
          ) : active === "Carteira · Consulta" ? (
            <CarteiraTrial />
          ) : active === "Carteira · Painel" ? (
            <PainelBeneficiario />
          ) : active === "Laboratory" ? (
            labMenuAberto ? null : <section className="rounded-lg border border-border bg-card p-8 shadow-sm" aria-labelledby="lab-home-title">
              <h2 id="lab-home-title" className="flex items-center gap-3 text-2xl font-semibold text-foreground"><FlaskConical className="h-6 w-6 text-primary" />Laboratory</h2>
              <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">
                O Laboratory é a área experimental do AXIS, uma incubadora de projetos. Aqui ficam protótipos, simulações, estudos e novas análises que ainda estão sendo testados e amadurecidos. Os dados e as telas podem mudar, e alguns resultados são preliminares. Quando um projeto se prova útil e confiável, ele sai do Laboratory e passa a fazer parte do AXIS.
              </p>
            </section>
          ) : active === "Configurações" ? (
            <ConfiguracoesTela aba={can("Configurações") ? "Acessos" : "Plano de Contas"} can={can} />
          ) : active === "Home" ? (
            <HomeView onNavigate={setActive} />
          ) : active === "Assistencial · Análise de Despesas Assistenciais" ? (
            <AnaliseDespesasAssistenciais />
          ) : active === "Assistencial · Procedimentos de Imagem" ? (
            <AssistencialImagemSoma key="mv" fonte="mv" />
          ) : active === "Assistencial · Imagem CSV" ? (
            <AssistencialImagemSoma key="sb" fonte="sb" />
          ) : active === "Assistencial · Imagem Hipo" ? (
            <AssistencialImagemSoma key="hipo" fonte="hipo" />
          ) : active === "Assistencial · Imagem Compara" ? (
            <AssistencialImagemCompara />
          ) : active === "Assistencial" ? (
            <Assistencial />
          ) : active === "Por Competência" ? (
            <AssistencialCompetencia />
          ) : active === "Consulta" ? (
            <AssistencialConsulta />
          ) : active === "Relatório Plano Executor" ? (
            <AssistencialRelatorioExecutor />
          ) : active === "2518 Despesas" ? (
            <AssistencialRelatorioExecutor source="csv2518" />
          ) : active === "2518 Declarações" ? (
            <AssistencialRelatorioExecutor source="csv2518" declaracoes />
          ) : active === "2518 Prestadores" ? (
            <Assistencial2518Prestadores />
          ) : active === "2518 Receitas" ? (
            <AssistencialReceitas2518 />



          ) : active === "Auditoria SSPMJR" ? (
            <AssistencialAuditoriaSSPMJR />
          ) : (
            <section className="bg-card rounded-xl border border-border shadow-sm h-[calc(100vh-9rem)] flex items-center justify-center text-muted-foreground text-sm">
              Selecione uma opção no menu lateral.
            </section>
          )}
          </div>
        </main>}
      </div>

      {showConsultaBadge && (
        <button
          onClick={() => setActive("Consulta")}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-full shadow-lg border border-border bg-card hover:bg-accent transition-colors text-xs"
          title="Voltar para Consulta Assistencial"
        >
          {consulta.loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-primary" />
          )}
          <span className="font-medium text-foreground">
            Consulta {consulta.periodo}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {Math.floor(consulta.elapsed / 60).toString().padStart(2, "0")}:
            {(consulta.elapsed % 60).toString().padStart(2, "0")}
          </span>
          {!consulta.loading && (
            <span className="text-primary font-medium">Pronto</span>
          )}
        </button>
      )}
    </div>
  );
};

/** Engrenagem Configurações: Acessos (administração) e Plano de Contas, cada aba pela sua permissão. */
function ConfiguracoesTela({ aba: inicial, can }: { aba: "Acessos" | "Plano de Contas"; can: (id: string) => boolean }) {
  const abas = ([["Acessos", "Configurações"], ["Plano de Contas", PLANO_CONTAS_ID]] as const).filter(([, id]) => can(id)).map(([a]) => a);
  const [aba, setAba] = useState<string>(abas.includes(inicial) ? inicial : abas[0]);
  return <div className="flex min-h-0 flex-1 flex-col gap-4">
    {abas.length > 1 && <div role="tablist" className="flex gap-6 border-b border-border">{abas.map(a => <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)} className={cn("-mb-px border-b-2 pb-2 text-sm", aba === a ? "border-primary font-medium text-primary" : "border-transparent text-muted-foreground hover:text-primary")}>{a}</button>)}</div>}
    {aba === "Acessos" ? <AxisSettings /> : <CtrlContas />}
  </div>;
}

export default Index;

// Celular (< 768 px) usa a visão própria; o computador continua com a tela original intacta.
function MovimentacaoResponsiva() {
  return useIsMobile() ? <MovimentacaoCelular /> : <CarteiraTrialMov />;
}
