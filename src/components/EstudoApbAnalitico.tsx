import { useState } from "react";
import { Users, UserCheck, CalendarDays, Wallet, Receipt, FileSpreadsheet, ChevronRight, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import PropostaApbSinistralidade from "./PropostaApbSinistralidade";
import type { carregarCarteiraEstudoApb } from "@/lib/estudoApbCarga";
import type { LinhaEmp } from "@/lib/sinistralidadeEmpresas";

type Carteira = Awaited<ReturnType<typeof carregarCarteiraEstudoApb>>;
const numero = (v: number) => v.toLocaleString("pt-BR");
const moeda = (v: number | null) => v == null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const percentual = (v: number, total: number) => total ? `${(v / total * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "—";

export default function EstudoApbAnalitico({ carteira, financeiras, referencia, meses }: { carteira: Carteira; financeiras: LinhaEmp[]; referencia: string; meses: number }) {
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const { total, planos } = carteira.resumo;
  const ticketMens = total.vidas ? total.mensalidade / total.vidas : null;
  const ticketCopart = total.vidas && meses ? financeiras.reduce((s, l) => s + l.recCopart, 0) / meses / total.vidas : null;
  const cards = [
    { label: "Vidas ativas", icon: Users, value: numero(total.vidas) },
    { label: "Titulares", icon: UserCheck, value: numero(total.titulares), sub: percentual(total.titulares, total.vidas) },
    { label: "Dependentes", icon: Users, value: numero(total.dependentes), sub: percentual(total.dependentes, total.vidas) },
    { label: "Idade média", icon: CalendarDays, value: total.idadeMedia == null ? "—" : `${total.idadeMedia.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} anos` },
    { label: "Mensalidade total", icon: Wallet, value: moeda(total.mensalidade), sub: `Anual: ${moeda(total.mensalidade * 12)}` },
  ];
  const cabecalhos = ["Plano", "Vidas", "% vidas", "Titulares", "Dependentes", "Enfermaria", "Apartamento", "Mensalidade", "% receita", "Ticket médio"];
  const cells = (r: typeof total) => [numero(r.vidas), percentual(r.vidas, total.vidas), numero(r.titulares), numero(r.dependentes), numero(r.enfermaria), numero(r.apartamento), moeda(r.mensalidade), percentual(r.mensalidade, total.mensalidade), moeda(r.vidas ? r.mensalidade / r.vidas : null)];
  return <div className="h-full space-y-3 overflow-y-auto text-sm [scrollbar-gutter:stable]">
    <header className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xl font-semibold"><FileSpreadsheet className="h-6 w-6 text-primary" />Estudo APB</h2><div className="text-sm font-semibold text-muted-foreground">Planos Atuais · Analítico</div></header>
    <p className="text-xs text-muted-foreground">Posição da carteira: {carteira.ref.split("-").reverse().join("/")} · Fontes: public.beneficiarios e public.view_ecarteira · Financeiro: public.view_eard_mensal ({referencia})</p>
    {total.semMensalidade > 0 && <p className="text-xs text-destructive">{numero(total.semMensalidade)} beneficiários sem mensalidade informada na carteira.</p>}
    <section className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {cards.map(c => <div key={c.label} className="min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-center shadow-sm"><div className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><c.icon className="h-4 w-4 shrink-0 text-primary" />{c.label}</div><div className="mt-1 whitespace-nowrap text-lg font-semibold">{c.value}</div>{c.sub && <div className="text-xs text-muted-foreground">{c.sub}</div>}</div>)}
      <div className="min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-center shadow-sm"><div className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><Receipt className="h-4 w-4 text-primary" />Ticket</div><div className="mt-1 grid grid-cols-3 gap-2">{([ ["Mens", ticketMens], ["Copar", ticketCopart], ["Médio", ticketMens == null || ticketCopart == null ? null : ticketMens + ticketCopart] ] as const).map(([label, value]) => <div key={label}><div className="text-[11px] text-muted-foreground">{label}</div><div className="whitespace-nowrap text-xs font-semibold">{moeda(value)}</div></div>)}</div></div>
    </section>
    <section className="border-y border-border py-3"><h3 className="mb-2 font-semibold">Resumo por plano</h3><div className="overflow-x-auto"><table className="w-full min-w-max"><thead className="text-xs text-muted-foreground"><tr>{cabecalhos.map(h => <th key={h} className="px-3 py-2 text-right first:text-left">{h}</th>)}</tr></thead><tbody>{[...planos, { plano: "Total", ...total }].map(r => <tr key={r.plano} className={`border-t border-border ${r.plano === "Total" ? "bg-muted font-semibold" : ""}`}><td className="px-3 py-2 font-semibold">{r.plano}</td>{cells(r).map((v, i) => <td key={i} className="whitespace-nowrap px-3 py-2 text-right">{v}</td>)}</tr>)}</tbody></table></div></section>
    <div className="grid items-start gap-3 xl:grid-cols-2"><div className="space-y-2">{planos.map(p => <section key={p.plano} className="rounded-lg border border-border bg-card"><Button variant="ghost" className="flex h-auto w-full justify-between gap-2 rounded-none px-3 py-3" aria-expanded={!!abertos[p.plano]} onClick={() => setAbertos(a => ({ ...a, [p.plano]: !a[p.plano] }))}><span className="flex items-center gap-2">{abertos[p.plano] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}Plano {p.plano}</span><span className="text-xs text-muted-foreground">{numero(p.vidas)} vidas · {moeda(p.mensalidade)}</span></Button>{abertos[p.plano] && <div className="overflow-x-auto px-3 pb-3"><table className="w-full min-w-max text-xs"><thead className="text-muted-foreground"><tr>{["Faixa", "Vidas", "Titulares", "Dependentes", "Enfermaria", "Apartamento", "Mensalidade"].map(h => <th key={h} className="px-2 py-2 text-right first:text-left">{h}</th>)}</tr></thead><tbody>{p.faixas.filter(f => f.vidas > 0).map(f => <tr key={f.faixa} className="border-t border-border"><td className="px-2 py-2">{f.faixa}</td>{[f.vidas, f.titulares, f.dependentes, f.enfermaria, f.apartamento].map((v, i) => <td key={i} className="px-2 py-2 text-right">{numero(v)}</td>)}<td className="px-2 py-2 text-right">{moeda(f.mensalidade)}</td></tr>)}</tbody></table></div>}</section>)}</div><PropostaApbSinistralidade baseExterna={financeiras} referencia={referencia} /></div>
  </div>;
}