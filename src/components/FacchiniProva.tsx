import { useState } from "react";
import { FileSignature } from "lucide-react";
import { Button } from "@/components/ui/button";
import PdfPreview from "@/components/PdfPreview";
import { carregarLogoBensaude } from "@/lib/pdfCapaProposta";
import { loadTimbrado } from "@/lib/pdfTimbrado";
import { brl, fator, pct, qtd } from "@/lib/facchini/engine";
import { provaFacchini, PENDENCIAS_FACCHINI } from "@/lib/facchini/prova";
import { buildFacchiniPropostaPdf } from "@/lib/facchini/propostaPdf";

export default function FacchiniProva() {
  const [pdf, setPdf] = useState(false);
  const p = provaFacchini();
  return <div className="space-y-5 py-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-semibold">Facchini · Prova da proposta</h2><p className="text-xs text-muted-foreground">{p.referencia.fonte} · Fácil 30 · Enfermaria</p></div>
      <Button size="sm" variant="outline" disabled={!p.confere} onClick={() => setPdf(true)}><FileSignature className="mr-2 h-4 w-4" />Gerar Proposta</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["Vidas",qtd(p.resultado.producao.vidas)],["Faturamento mensal",brl(p.resultado.producao.total)],["Patrocínio da empresa",brl(p.resultado.patrocinio.empresa)],["Beneficiários",brl(p.resultado.patrocinio.beneficiarios)]].map(([l,v]) => <div key={l} className="rounded-md border bg-card p-3"><p className="text-xs text-muted-foreground">{l}</p><p className="whitespace-nowrap text-lg font-semibold">{v}</p></div>)}
    </div>
    <section><h3 className="mb-2 font-semibold">Conferência com o Excel · {p.linhas.filter(l => l.confere).length}/{p.linhas.length} indicadores</h3>
      <div className="overflow-x-auto"><table className="w-full min-w-[660px] text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 text-left">Indicador</th><th>Célula #ESTUDO</th><th className="text-right">Excel</th><th className="text-right">Calculado</th><th className="text-right">Diferença</th><th className="text-right">Conferência</th></tr></thead><tbody>
        {p.linhas.map(l => { const fmt = (n: number) => l.tipo === "quantidade" ? qtd(n) : l.tipo === "fator" ? fator(n) : l.tipo === "percentual" ? pct(n / 100) : brl(n); return <tr key={l.celula} className="border-b"><td className="py-2">{l.indicador}</td><td className="text-center text-muted-foreground">{l.celula}</td><td className="whitespace-nowrap text-right tabular-nums">{fmt(l.excel)}</td><td className="whitespace-nowrap text-right tabular-nums">{fmt(l.calculado)}</td><td className="text-right tabular-nums">{Math.abs(l.diferenca) < 1e-8 ? "0" : fmt(l.diferenca)}</td><td className={`text-right ${l.confere ? "text-foreground" : "text-destructive"}`}>{l.confere ? "OK" : "Divergente"}</td></tr>; })}
      </tbody></table></div>
    </section>
    <section className="space-y-2"><h3 className="font-semibold">Ajustes aprovados</h3><p className="text-sm">Empresa: 50% dos titulares e 100% dos dependentes, inclusive com o campo de dependentes em 0% no Excel.</p><p className="text-sm">Margem de {brl(p.margem.minimo)} a {brl(p.margem.maximo)} · referência {brl(p.margem.ticketCheia)} na faixa 34 a 38 · desconto efetivo {pct(p.margem.descontoEfetivo / 100)}.</p></section>
    <p className="text-sm">Taxa de adesão aprovada: cobrança somente com diluição de 0%; neste estudo, 1%, sem cobrança.</p>
    <section className="space-y-2 border-t pt-4"><h3 className="font-semibold">Minuta · indicação provisória e bases de cálculo</h3>{PENDENCIAS_FACCHINI.map(s => <p key={s} className="text-sm text-muted-foreground">{s}</p>)}</section>
    {pdf && <PdfPreview fileName="Facchini_Proposta_Facil30.pdf" onClose={() => setPdf(false)} build={async () => { const [papel,logo] = await Promise.all([loadTimbrado(),carregarLogoBensaude()]); return buildFacchiniPropostaPdf(papel,logo); }} />}
  </div>;
}