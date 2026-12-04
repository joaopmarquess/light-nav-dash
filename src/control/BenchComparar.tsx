import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as Dica, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { compararDreAns, type GrupoComparar } from "@/control/benchC";
import { operatorFilterName } from "@/control/benchC";
import { formatDreMargin, dreMargin } from "./dreMargin";

export type OperadoraComparar = {
  reg: string; nome: string;
  linhas: { g1: string | null; g2: string | null; valor: number }[];
  /** DRE: faturamento, resultado e sinistralidade acumulados; Balanço: ativo, passivo + PL. */
  cards: { rotulo: string; valor: number | null; tipo?: "pct" }[];
  /** Série trimestral do gráfico de linhas (resultado ou ativo total). */
  serie: (number | null)[];
  base: number;
};

const CORES = ["--chart-vidas", "--chart-1", "--chart-4", "--chart-fin", "--chart-op", "--chart-desp", "--chart-copart", "--chart-adm"];
const cor = (i: number) => `hsl(var(${CORES[i % CORES.length]}))`;
const brl = (v: number | null) => v === null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const mi = (v: number) => `${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
const dicaEstilo = { background: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))", fontSize: 12 };

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(true);
  return <section className="bench-panel shrink-0">
    <div className="bench-panel-heading"><Button variant="ghost" onClick={() => setAberto(a => !a)} aria-expanded={aberto} className="h-10 w-full justify-start gap-2 text-sm font-semibold"><ChevronRight className={`h-4 w-4 transition-transform ${aberto ? "rotate-90" : ""}`} />{titulo}</Button></div>
    {aberto && <div className="bench-panel-body">{children}</div>}
  </section>;
}

/** Bench Contábil › Comparar: a visão selecionada (DRE, Gerencial ou Balanço) lado a lado entre as OPS, com cards, gráficos e grid. */
export default function BenchComparar({ ops, visao, ano, quarters }: { ops: OperadoraComparar[]; visao: string; ano?: number; quarters: number[] }) {
  const grupos = compararDreAns(ops.map(o => o.linhas));
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const balanco = visao === "Balanço";
  const ultimo = Math.max(...quarters);
  const periodo = balanco ? `posição no ${ultimo}º tri/${ano}` : `acumulado ${quarters.map(q => `${q}T`).join(" · ")} / ${ano}`;
  const serieRotulo = balanco ? "Ativo total por trimestre" : "Resultado por trimestre";
  const dadosLinha = quarters.map((q, qi) => Object.fromEntries([["tri", `${q}º tri`], ...ops.map(o => [o.reg, o.serie[qi]])]));
  const dadosBarra = grupos.map(g => Object.fromEntries([["grupo", g.rotulo], ...ops.map((o, i) => [o.reg, o.base ? Number(((g.valores[i] / Math.abs(o.base)) * 100).toFixed(1)) : null])]));
  const linha = (g: GrupoComparar, nivel: number) => <tr key={g.chave} className="border-b border-border/60">
    <td className="sticky left-0 z-[1] bg-card px-2 py-1" style={{ paddingLeft: 8 + nivel * 18 }}>
      {nivel === 0 && g.filhos.length > 0 ? <button type="button" aria-expanded={abertos.has(g.chave)} onClick={() => setAbertos(s => { const n = new Set(s); n.has(g.chave) ? n.delete(g.chave) : n.add(g.chave); return n; })} className="inline-flex items-center gap-1 text-left font-semibold">
        <ChevronRight className={`h-3.5 w-3.5 shrink-0 transition-transform ${abertos.has(g.chave) ? "rotate-90" : ""}`} />{g.rotulo}</button>
        : <span className={nivel === 0 ? "font-semibold" : "text-foreground/80"}>{g.rotulo}</span>}
    </td>
    {g.valores.map((v, i) => <Fragment key={i}><td className="px-2 py-1 text-right">{brl(v)}</td><td className="px-2 py-1 text-right text-muted-foreground">{formatDreMargin(dreMargin(v, ops[i].base))}</td></Fragment>)}
  </tr>;
  return <div className="bench-vidas min-h-0 flex-1 space-y-3 overflow-y-auto pb-2">
    <p className="text-center text-sm font-semibold">Comparando {ops.length} operadoras · {visao} <span className="font-normal text-muted-foreground">· {periodo}</span></p>
    <div aria-label="Operadoras comparadas" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {ops.map((o, i) => <div key={o.reg} className="bench-kpi" style={{ "--bench-tone": `var(${CORES[i % CORES.length]})` } as CSSProperties}>
        <p className="bench-kpi-title" title={`${o.nome} · ANS ${o.reg}`}><span className="truncate">{operatorFilterName(o.nome)}</span><span className="shrink-0 font-normal text-muted-foreground">ANS {o.reg}</span></p>
        <p className="bench-kpi-value">{brl(o.cards[0]?.valor ?? null)}</p>
        <p className="bench-kpi-date">{o.cards[0]?.rotulo} · {periodo}</p>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-xs tabular-nums">
          {o.cards.slice(1).map(c => <div key={c.rotulo}><dt className="text-muted-foreground">{c.rotulo}</dt><dd className="font-semibold">{c.valor === null ? "—" : c.tipo === "pct" ? `${c.valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : mi(c.valor)}</dd></div>)}
        </dl>
      </div>)}
    </div>
    <Bloco titulo="Gráficos">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-semibold">{serieRotulo}</p>
          <div className="h-64 w-full" role="img" aria-label={serieRotulo}><ResponsiveContainer width="100%" height="100%">
            <LineChart data={dadosLinha} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="tri" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} width={70} stroke="hsl(var(--muted-foreground))" tickFormatter={v => mi(Number(v))} />
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
              <Dica contentStyle={dicaEstilo} formatter={(v: number) => brl(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {ops.map((o, i) => <Line key={o.reg} name={operatorFilterName(o.nome)} dataKey={o.reg} stroke={cor(i)} strokeWidth={i === 0 ? 2.5 : 1.5} dot={{ r: 3 }} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer></div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Grupos em % {balanco ? "do ativo total" : "do faturamento"}</p>
          <div className="h-64 w-full" role="img" aria-label="Grupos em percentual por operadora"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={dadosBarra} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="grupo" tick={{ fontSize: 10 }} interval={0} stroke="hsl(var(--muted-foreground))" tickFormatter={v => String(v).slice(0, 14)} />
              <YAxis tick={{ fontSize: 11 }} width={50} stroke="hsl(var(--muted-foreground))" tickFormatter={v => `${v}%`} />
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" />
              <Dica contentStyle={dicaEstilo} formatter={(v: number) => v === null ? "—" : `${v.toLocaleString("pt-BR")}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {ops.map((o, i) => <Bar key={o.reg} name={operatorFilterName(o.nome)} dataKey={o.reg} fill={cor(i)} radius={[3, 3, 0, 0]}>{dadosBarra.map((_, k) => <Cell key={k} fill={cor(i)} />)}</Bar>)}
            </BarChart>
          </ResponsiveContainer></div>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Percentuais sobre {balanco ? "o ativo total" : "o faturamento (contas 3111)"} de cada operadora, para comparar portes diferentes.</p>
    </Bloco>
    <Bloco titulo={`Grid · ${visao} por operadora`}>
      <div className="overflow-auto">
        <table className="w-full min-w-[820px] border-collapse text-xs tabular-nums">
          <thead className="sticky top-0 z-[2] bg-card"><tr className="border-b border-border">
            <th className="sticky left-0 z-[3] bg-secondary px-2 py-1.5 text-left font-semibold">Conta</th>
            {ops.map((o, i) => <th key={o.reg} colSpan={2} className="px-2 py-1.5 text-right align-bottom font-semibold" title={o.nome}><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: cor(i) }} aria-hidden="true" />{operatorFilterName(o.nome)}<div className="text-[11px] font-normal text-muted-foreground">valor | % {balanco ? "ativo" : "fat."}</div></th>)}
          </tr></thead>
          <tbody>{grupos.map(g => <Fragment key={g.chave}>{linha(g, 0)}{abertos.has(g.chave) && g.filhos.map(f => linha(f, 1))}</Fragment>)}</tbody>
        </table>
      </div>
    </Bloco>
  </div>;
}
