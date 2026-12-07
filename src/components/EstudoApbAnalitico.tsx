import { Users, UserCheck, CalendarDays, FileSpreadsheet } from "lucide-react";
import type { carregarCarteiraEstudoApb } from "@/lib/estudoApbCarga";
import type { resumoSinistralidadeApb } from "@/lib/estudoApb";

type Carteira = Awaited<ReturnType<typeof carregarCarteiraEstudoApb>>;
const numero = (v: number) => v.toLocaleString("pt-BR");
const percentual = (v: number, total: number) => total ? `${(v / total * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "—";

export default function EstudoApbAnalitico({ carteira, sinistralidade, referencia }: { carteira: Carteira; sinistralidade: ReturnType<typeof resumoSinistralidadeApb>; referencia: string }) {
  const { total, planos } = carteira.resumo;
  const cards = [
    { label: "Vidas ativas", icon: Users, value: numero(total.vidas) },
    { label: "Titulares", icon: UserCheck, value: numero(total.titulares), sub: percentual(total.titulares, total.vidas) },
    { label: "Dependentes", icon: Users, value: numero(total.dependentes), sub: percentual(total.dependentes, total.vidas) },
    { label: "Idade média", icon: CalendarDays, value: total.idadeMedia == null ? "—" : `${total.idadeMedia.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} anos` },
  ];
  const cabecalhos = ["Plano", "Vidas", "% vidas", "Titulares", "Dependentes", "Enfermaria", "Apartamento"];
  const cells = (r: typeof total) => [numero(r.vidas), percentual(r.vidas, total.vidas), numero(r.titulares), numero(r.dependentes), numero(r.enfermaria), numero(r.apartamento)];
  const moeda = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const colunasSin = ["Plano", "Vidas Mensalidades", "R$ Mensalidades", "Vidas Copart.", "R$ Copart", "R$ Receitas", "Vidas Despesas", "R$ Despesas", "R$ Saldo", "% Sinistralidade"];
  const cellsSin = (r: typeof sinistralidade.total) => [numero(r.vidasMensalidades), moeda(r.recMensalidades), numero(r.vidasCopart), moeda(r.recCopart), moeda(r.receitas), numero(r.vidasDespesas), moeda(r.despesas), moeda(r.saldo), r.sinistralidade == null ? "—" : `${moeda(r.sinistralidade)}%`];
  return <div className="h-full space-y-3 overflow-y-auto text-sm [scrollbar-gutter:stable]">
    <header className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xl font-semibold"><FileSpreadsheet className="h-6 w-6 text-primary" />Estudo APB</h2><div className="text-sm font-semibold text-muted-foreground">Planos Atuais · Analítico</div></header>
    <p className="text-xs text-muted-foreground">Posição da carteira: {carteira.ref.split("-").reverse().join("/")} · CPFs únicos · Fontes: public.beneficiarios e public.view_ecarteira</p>
    {carteira.semCpf > 0 && <p role="status" className="text-xs text-muted-foreground">{numero(carteira.semCpf)} matrículas sem CPF informado não entram nas contagens de vidas.</p>}
    <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(c => <div key={c.label} className="min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-center shadow-sm"><div className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><c.icon className="h-4 w-4 shrink-0 text-primary" />{c.label}</div><div className="mt-1 whitespace-nowrap text-lg font-semibold">{c.value}</div>{c.sub && <div className="text-xs text-muted-foreground">{c.sub}</div>}</div>)}
    </section>
    <section className="border-y border-border py-3"><h3 className="mb-2 font-semibold">Resumo por plano</h3><div className="overflow-x-auto"><table className="w-full min-w-max"><thead className="text-xs text-muted-foreground"><tr>{cabecalhos.map(h => <th key={h} className="px-3 py-2 text-right first:text-left">{h}</th>)}</tr></thead><tbody>{[...planos, { plano: "Total", ...total }].map(r => <tr key={r.plano} className={`border-t border-border ${r.plano === "Total" ? "bg-muted font-semibold" : ""}`}><td className="px-3 py-2 font-semibold">{r.plano}</td>{cells(r).map((v, i) => <td key={i} className="whitespace-nowrap px-3 py-2 text-right">{v}</td>)}</tr>)}</tbody></table></div></section>
    <section aria-label="Sinistralidade" className="border-b border-border pb-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Sinistralidade</h3><span className="text-xs text-muted-foreground">{referencia} · public.view_eard_mensal</span></div><div className="overflow-x-auto"><table className="w-full min-w-max"><thead className="text-xs text-muted-foreground"><tr>{colunasSin.map(h => <th key={h} className="px-3 py-2 text-right first:text-left">{h}</th>)}</tr></thead><tbody>{[...sinistralidade.planos, sinistralidade.total].map(r => <tr key={r.plano} className={`border-t border-border ${r.plano === "Total" ? "bg-muted font-semibold" : ""}`}><td className="px-3 py-2 font-semibold">{r.plano}</td>{cellsSin(r).map((v, i) => <td key={i} className="whitespace-nowrap px-3 py-2 text-right">{v}</td>)}</tr>)}</tbody></table></div><p className="mt-2 text-xs text-muted-foreground">Vidas: CPFs únicos com valor positivo em cada categoria no período. Receitas incluem outras receitas.</p></section>
  </div>;
}
