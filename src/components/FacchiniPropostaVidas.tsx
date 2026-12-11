import { VIDAS_PROPOSTA_FACCHINI as V } from "@/lib/facchini/propostaVidas";

const n = (v: number) => v.toLocaleString("pt-BR");

export default function FacchiniPropostaVidas() {
  const tit = V.reduce((s, x) => s + x.tit, 0);
  const dep = V.reduce((s, x) => s + x.dep, 0);
  return (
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
          {V.map((x) => (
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
  );
}
