import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CARTEIRA_PADRAO_PROPOSTA,
  CARTEIRAS_PROPOSTA_FACCHINI,
  vidasPropostaPorCarteira,
  type FiltroCarteiraProposta,
} from "@/lib/facchini/propostaVidas";

const n = (v: number) => v.toLocaleString("pt-BR");

export default function FacchiniPropostaVidas() {
  const [carteira, setCarteira] = useState<FiltroCarteiraProposta>(CARTEIRA_PADRAO_PROPOSTA);
  const linhas = vidasPropostaPorCarteira(carteira);
  const tit = linhas.reduce((s, x) => s + x.tit, 0);
  const dep = linhas.reduce((s, x) => s + x.dep, 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <label htmlFor="facchini-proposta-carteira" className="text-sm font-medium text-muted-foreground">
          Carteira
        </label>
        <Select value={carteira} onValueChange={(v) => setCarteira(v as FiltroCarteiraProposta)}>
          <SelectTrigger id="facchini-proposta-carteira" className="h-8 w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CARTEIRAS_PROPOSTA_FACCHINI.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
            <SelectItem value="todas">Todas</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <section className="rounded-md border border-border bg-background p-3">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="px-2 py-1 text-left font-medium">Faixa</th>
              <th className="px-2 py-1 text-right font-medium">Titular Vidas</th>
              <th className="px-2 py-1 text-right font-medium">Dependente</th>
              <th className="px-2 py-1 text-right font-medium">Total Vidas</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((x) => (
              <tr key={x.faixa} className="border-b border-border/50">
                <td className="px-2 py-0.5">{x.faixa}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.tit)}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.dep)}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{n(x.tit + x.dep)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-2 py-1">Total</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(tit)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(dep)}</td>
              <td className="px-2 py-1 text-right tabular-nums">{n(tit + dep)}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
