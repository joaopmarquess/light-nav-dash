import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import { compararDreAns, type GrupoComparar } from "@/control/benchC";
import { formatDreMargin, dreMargin } from "./dreMargin";

export type OperadoraComparar = { reg: string; nome: string; linhas: { g1: string | null; g2: string | null; valor: number }[]; faturamento: number; sinistralidade: number | null };

const brl = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const pct = (v: number, fat: number) => formatDreMargin(dreMargin(v, fat));

/** Bench Contábil › Comparar: DRE acumulada do ano, uma coluna (valor e % do faturamento) por operadora. */
export default function BenchComparar({ ops, ano, quarters }: { ops: OperadoraComparar[]; ano?: number; quarters: number[] }) {
  const grupos = compararDreAns(ops.map(o => o.linhas));
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const resultado = ops.map((_, i) => grupos.reduce((t, g) => t + g.valores[i], 0));
  const linha = (g: GrupoComparar, nivel: number) => <tr key={g.chave} className="border-b border-border/60">
    <td className="sticky left-0 z-[1] bg-card px-3 py-1.5" style={{ paddingLeft: 12 + nivel * 18 }}>
      {nivel === 0 && g.filhos.length > 0 ? <button type="button" aria-expanded={abertos.has(g.chave)} onClick={() => setAbertos(s => { const n = new Set(s); n.has(g.chave) ? n.delete(g.chave) : n.add(g.chave); return n; })} className="inline-flex items-center gap-1 font-semibold">
        <ChevronRight className={`h-3.5 w-3.5 transition-transform ${abertos.has(g.chave) ? "rotate-90" : ""}`} />{g.rotulo}</button>
        : <span className={nivel === 0 ? "font-semibold" : "text-foreground/80"}>{g.rotulo}</span>}
    </td>
    {g.valores.map((v, i) => <Fragment key={i}><td className="px-3 py-1.5 text-right tabular-nums">{brl(v)}</td><td className="px-2 py-1.5 text-right text-xs tabular-nums text-muted-foreground">{pct(v, ops[i].faturamento)}</td></Fragment>)}
  </tr>;
  const rodape = (titulo: string, cels: [string, string][]) => <tr className="border-t border-border bg-muted/40 font-semibold">
    <td className="sticky left-0 z-[1] bg-muted px-3 py-2">{titulo}</td>
    {cels.map(([a, b], i) => <Fragment key={i}><td className="px-3 py-2 text-right tabular-nums">{a}</td><td className="px-2 py-2 text-right text-xs tabular-nums">{b}</td></Fragment>)}
  </tr>;
  return <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-border bg-card">
    <p className="px-3 pt-2 text-center text-sm font-semibold">Comparando {ops.length} operadoras <span className="font-normal text-muted-foreground">· Acumulado {quarters.map(q => `${q}T`).join(" · ")} / {ano}</span></p>
    <table className="w-full min-w-[820px] text-sm">
      <thead className="sticky top-0 z-[2] bg-card"><tr className="border-b border-border">
        <th className="sticky left-0 z-[3] bg-card px-3 py-2 text-left">Conta</th>
        {ops.map(o => <th key={o.reg} colSpan={2} className="px-3 py-2 text-right align-bottom" title={o.nome}><div className="max-w-56 whitespace-normal">{o.nome}</div><div className="text-xs font-normal text-muted-foreground">ANS {o.reg} · valor | % fat.</div></th>)}
      </tr></thead>
      <tbody>
        {grupos.map(g => <Fragment key={g.chave}>{linha(g, 0)}{abertos.has(g.chave) && g.filhos.map(f => linha(f, 1))}</Fragment>)}
        {rodape("Faturamento (3111)", ops.map(o => [brl(o.faturamento), ""]))}
        {rodape("RESULTADO", resultado.map((r, i) => [brl(r), pct(r, ops[i].faturamento)]))}
        {rodape("Sinistralidade Contábil", ops.map(o => [o.sinistralidade === null ? "-" : `${o.sinistralidade.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`, ""]))}
      </tbody>
    </table>
  </div>;
}
