import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FILTROS_PLANO_PROPOSTA, vidasPropostaPorRegiao, type FiltroPlanoProposta } from "@/lib/facchini/propostaVidas";

const n = (v: number) => v.toLocaleString("pt-BR");

export default function FacchiniPropostaVidas() {
  const [filtro, setFiltro] = useState<FiltroPlanoProposta>("Com Plano");
  const linhas = vidasPropostaPorRegiao(filtro);
  const vot = linhas.reduce((s, x) => s + x.votuporanga, 0);
  const rp = linhas.reduce((s, x) => s + x.rioPreto, 0);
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
              <th colSpan={2} className="px-2 py-1 text-center font-medium">Região Vidas em</th>
              <th rowSpan={2} className="px-2 py-1 text-right font-medium align-bottom">Total Vidas</th>
            </tr>
            <tr className="border-b text-muted-foreground">
              <th className="px-2 py-1 text-right font-medium">Votuporanga e Região</th>
              <th className="px-2 py-1 text-right font-medium">Rio Preto e Região</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((x) => (
              <tr key={x.faixa} className="border-b border-border/50">
                <td className="px-2 py-0.5">{x.faixa}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.votuporanga)}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.rioPreto)}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.votuporanga + x.rioPreto)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-2 py-1">Total</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(vot)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(rp)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(vot + rp)}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
