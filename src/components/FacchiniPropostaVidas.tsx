import { useEffect, useState } from "react";
import { carregarVidasPlano, type LinhaVidasFaixa } from "@/lib/facchini/vidasPlano";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FILTROS_PLANO_PROPOSTA, vidasPropostaPorRegiao, type FiltroPlanoProposta } from "@/lib/facchini/propostaVidas";

const n = (v: number) => v.toLocaleString("pt-BR");

export default function FacchiniPropostaVidas() {
  const [filtro, setFiltro] = useState<FiltroPlanoProposta>("Com Plano");
  const linhas = vidasPropostaPorRegiao(filtro);
  const [bens, setBens] = useState<LinhaVidasFaixa[] | null>(null);
  const [erroBens, setErroBens] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    carregarVidasPlano("3008", new Date().toISOString().slice(0, 10), c.signal)
      .then((r) => { if (!c.signal.aborted) setBens(r.todos); })
      .catch((e) => { if (!c.signal.aborted) setErroBens(String(e?.message ?? e)); });
    return () => c.abort();
  }, []);
  const bT = (bens ?? []).reduce((a, l) => ({ tit: a.tit + l.tit, dep: a.dep + l.dep }), { tit: 0, dep: 0 });
  const nb = (v?: number) => (bens ? n(v ?? 0) : "…");
  const k = ["votTit", "votDep", "rpTit", "rpDep"] as const;
  const tot = k.map((c) => linhas.reduce((s, x) => s + x[c], 0));
  const cel = "px-2 py-0.5 text-right tabular-nums";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <label htmlFor="facchini-proposta-filtro" className="text-sm font-medium text-muted-foreground">Filtro</label>
        <Select value={filtro} onValueChange={(v) => setFiltro(v as FiltroPlanoProposta)}>
          <SelectTrigger id="facchini-proposta-filtro" className="h-8 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {FILTROS_PLANO_PROPOSTA.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <section className="rounded-md border border-border bg-background p-3">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th rowSpan={2} className="px-2 py-1 text-left font-medium align-bottom">Faixa</th>
              <th colSpan={3} className="px-2 py-1 text-center font-medium">Votuporanga e Região</th>
              <th colSpan={3} className="px-2 py-1 text-center font-medium">Rio Preto e Região</th>
              <th rowSpan={2} className="px-2 py-1 text-right font-medium align-bottom">Total Vidas</th>
              <th colSpan={3} className="px-2 py-1 text-center font-medium">Vidas Bensaúde</th>
            </tr>
            <tr className="border-b text-muted-foreground">
              {["Titular", "Dependente", "Total", "Titular", "Dependente", "Total"].map((h, i) => <th key={i} className="px-2 py-1 text-right font-medium">{h}</th>)}
              {["Titular", "Dependente", "Total"].map((h, i) => <th key={"b" + i} className="px-2 py-1 text-right font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {linhas.map((x, i) => (
              <tr key={x.faixa} className="border-b border-border/50">
                <td className="px-2 py-0.5">{x.faixa}</td>
                <td className={cel}>{n(x.votTit)}</td>
                <td className={cel}>{n(x.votDep)}</td>
                <td className={`${cel} font-medium`}>{n(x.votTit + x.votDep)}</td>
                <td className={cel}>{n(x.rpTit)}</td>
                <td className={cel}>{n(x.rpDep)}</td>
                <td className={`${cel} font-medium`}>{n(x.rpTit + x.rpDep)}</td>
                <td className={cel}>{n(x.votTit + x.votDep + x.rpTit + x.rpDep)}</td>
                <td className={cel}>{nb(bens?.[i]?.tit)}</td>
                <td className={cel}>{nb(bens?.[i]?.dep)}</td>
                <td className={`${cel} font-medium`}>{nb(bens?.[i]?.total)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-2 py-1">Total</td>
              {[tot[0], tot[1], tot[0] + tot[1], tot[2], tot[3], tot[2] + tot[3]].map((v, i) => <td key={i} className="px-2 py-1 text-right tabular-nums">{n(v)}</td>)}
              <td className="px-2 py-1 text-right tabular-nums">{n(tot.reduce((a, b) => a + b, 0))}</td>
              <td className="px-2 py-1 text-right tabular-nums">{nb(bT.tit)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{nb(bT.dep)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{nb(bT.tit + bT.dep)}</td>
            </tr>
          </tbody>
        </table>
        {erroBens && <p className="mt-2 text-xs text-destructive">Não foi possível carregar as Vidas Bensaúde: {erroBens}</p>}
      </section>
    </div>
  );
}
