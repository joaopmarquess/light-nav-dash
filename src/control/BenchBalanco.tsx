import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CFile } from "./benchC";
import { montarBenchBalanco, resumoBenchBalanco, type NoBenchBalanco } from "./benchBalanco";
import { moedaBalanco } from "./balancoPatrimonial";

function Linha({ no, quarters, nivel = 0 }: { no: NoBenchBalanco; quarters: number[]; nivel?: number }) {
  const [aberto, setAberto] = useState(false);
  return <>
    <tr className={nivel === 0 ? "border-y border-border bg-muted font-semibold" : "border-b border-border/60 hover:bg-muted/30"}>
      <td className="px-2 py-1"><div className={`balanco-nivel-${Math.min(nivel, 7)}`}>
        {no.filhos.length ? <Button variant="ghost" aria-expanded={aberto} onClick={() => setAberto(v => !v)} className="h-auto min-h-10 w-full justify-start gap-2 whitespace-normal px-1 py-2 text-left">
          {aberto ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}<span><span className="mr-2 text-xs text-muted-foreground">{no.codigo}</span>{no.nome}</span>
        </Button> : <div className="flex min-h-10 items-center gap-2 px-1 py-2"><span className="w-4 shrink-0" /><span><span className="mr-2 text-xs text-muted-foreground">{no.codigo}</span>{no.nome}</span></div>}
      </div></td>
      {quarters.map(q => <td key={q} className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{moedaBalanco(no.saldos[q] ?? null)}</td>)}
    </tr>
    {aberto && no.filhos.map(f => <Linha key={f.codigo} no={f} quarters={quarters} nivel={nivel + 1} />)}
  </>;
}

export default function BenchBalanco({ files, reg, quarters, year, celular }: { files: Record<string, CFile>[]; reg: string; quarters: number[]; year?: number; celular: boolean }) {
  const raizes = useMemo(() => montarBenchBalanco(files, reg), [files, reg]);
  const ultimo = Math.max(...quarters);
  const resumo = resumoBenchBalanco(raizes, ultimo);
  if (!raizes.length) return <p className="p-6 text-sm text-muted-foreground">Nenhum saldo patrimonial disponível para esta operadora nos trimestres publicados.</p>;
  return <div className={celular ? "space-y-4" : "min-h-0 flex-1 space-y-4 overflow-y-auto pb-4"}>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[{ nome: "Ativo Total", valor: resumo.ativo }, { nome: "Passivo + Patrimônio Líquido", valor: resumo.passivoPL }, { nome: "Diferença de fechamento", valor: resumo.diferenca }].map(k => <div key={k.nome} className="min-w-0 rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{k.nome} · {ultimo}º tri/{year}</p><p className="mt-2 whitespace-nowrap text-lg font-semibold tabular-nums">{moedaBalanco(k.valor)}</p></div>)}
    </div>
    <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
      <thead className="sticky top-0 z-10 bg-card text-xs text-muted-foreground"><tr><th className="min-w-72 px-3 py-3 text-left font-medium">Conta patrimonial</th>{quarters.map(q => <th key={q} className="whitespace-nowrap px-4 py-3 text-right font-medium">{q}º tri/{year}</th>)}</tr></thead>
      <tbody>{raizes.map(no => <Linha key={`${reg}-${year}-${no.codigo}`} no={no} quarters={quarters} />)}</tbody>
    </table></div>
  </div>;
}
