import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { BASE_IMAGEM_INICIAL, periodoImagem } from "@/lib/procedimentosImagem";
import { FONTES_IMAGEM_SOMA, type FonteImagemSoma } from "@/lib/imagemCsv";
import { carregarSomaImagem } from "@/lib/imagemCsvCarga";

const mesAno = (v: string) => `${v.slice(5)}/${v.slice(0, 4)}`;

export default function AssistencialImagemSoma({ fonte }: { fonte: FonteImagemSoma }) {
  const { rotulo, colunas } = FONTES_IMAGEM_SOMA[fonte], kDe = `${fonte}-de`, kAte = `${fonte}-ate`;
  const [params, setParams] = useSearchParams();
  const de = params.get(kDe) ?? BASE_IMAGEM_INICIAL.de;
  const ate = params.get(kAte) ?? BASE_IMAGEM_INICIAL.ate;
  const [aplicado, setAplicado] = useState<{ de: string; ate: string } | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const query = useQuery({ queryKey: ["assistencial-imagem-soma", fonte, aplicado?.de, aplicado?.ate], enabled: !!aplicado, staleTime: 300_000, retry: false,
    queryFn: ({ signal }) => carregarSomaImagem(fonte, aplicado!.de, aplicado!.ate, signal) });
  const linhas = query.data?.linhas ?? [];
  function campo(chave: string, valor: string) { setParams(p => { p.set(chave, valor); return p; }, { replace: true }); }
  function buscar() {
    try { periodoImagem(de, ate); setErro(null); setAplicado({ de, ate }); if (aplicado?.de === de && aplicado?.ate === ate) void query.refetch(); }
    catch (e) { setErro(e); }
  }
  const n = colunas.length;
  return <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card" aria-label={rotulo}>
    <div className="shrink-0 space-y-2 border-b border-border p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div><label htmlFor={kDe} className="mb-0.5 block text-[11px] text-muted-foreground">COMP De</label><Input id={kDe} type="month" className="h-8 w-40" value={de} onChange={e => campo(kDe, e.target.value)} /></div>
        <div><label htmlFor={kAte} className="mb-0.5 block text-[11px] text-muted-foreground">COMP Até</label><Input id={kAte} type="month" className="h-8 w-40" value={ate} onChange={e => campo(kAte, e.target.value)} /></div>
        <Button size="sm" onClick={buscar} disabled={query.isFetching}><Search className="mr-1.5 h-4 w-4" />Buscar</Button>
      </div>
      <AvisoErroDados erro={erro || query.error} onTentar={erro ? undefined : () => void query.refetch()} />
    </div>
    <div className="min-h-0 flex-1 overflow-auto" aria-label={`Grid de ${rotulo}`} tabIndex={0}>
      <table className="w-full max-w-3xl text-xs">
        <thead className="sticky top-0 z-10 bg-muted"><tr>{colunas.map((c, i) => <th key={c} className={`border-b border-border px-3 py-2 font-medium whitespace-nowrap ${i ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{!aplicado ? <tr><td colSpan={n} className="p-5 text-muted-foreground">Clique em Buscar para carregar o período informado.</td></tr> : query.isFetching ? <tr><td colSpan={n} className="p-5"><span className="flex items-center gap-2" role="status"><Loader2 className="h-4 w-4 animate-spin" />Carregando {rotulo}…</span></td></tr> : query.isError ? null : !linhas.length ? <tr><td colSpan={n} className="p-5 text-muted-foreground">Nenhum registro encontrado no período aplicado.</td></tr> : linhas.map(([nome, valor]) => <tr key={nome} className="border-b border-border hover:bg-muted/30"><td className="px-3 py-2">{nome}</td><td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{valor}</td></tr>)}</tbody>
        {aplicado && !query.isFetching && query.isSuccess && linhas.length > 0 && <tfoot className="sticky bottom-0 bg-muted font-medium"><tr><td className="border-t border-border px-3 py-2">Total</td><td className="border-t border-border px-3 py-2 text-right tabular-nums whitespace-nowrap">{query.data.total}</td></tr></tfoot>}
      </table>
    </div>
    <div className="shrink-0 border-t border-border px-3 py-2 text-xs text-muted-foreground">
      {aplicado && !query.isFetching && query.isSuccess ? `${linhas.length} executores · COMP aplicada: ${mesAno(aplicado.de)} a ${mesAno(aplicado.ate)}` : "Soma do valor do evento por executor, no período informado."}
    </div>
  </section>;
}
