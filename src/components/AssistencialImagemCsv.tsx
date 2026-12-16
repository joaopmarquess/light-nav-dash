import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { BASE_IMAGEM_INICIAL, periodoImagem } from "@/lib/procedimentosImagem";
import { COLUNAS_IMAGEM_CSV, colunaNumericaImagemCsv } from "@/lib/imagemCsv";
import { carregarPaginaImagemCsv } from "@/lib/imagemCsvCarga";

const mesAno = (v: string) => `${v.slice(5)}/${v.slice(0, 4)}`;

export default function AssistencialImagemCsv() {
  const [params, setParams] = useSearchParams();
  const de = params.get("csv-de") ?? BASE_IMAGEM_INICIAL.de;
  const ate = params.get("csv-ate") ?? BASE_IMAGEM_INICIAL.ate;
  const [aplicado, setAplicado] = useState<{ de: string; ate: string } | null>(null);
  const [pagina, setPagina] = useState(0), [erro, setErro] = useState<unknown>(null);
  const query = useQuery({ queryKey: ["assistencial-imagem-csv", aplicado?.de, aplicado?.ate, pagina], enabled: !!aplicado, staleTime: 300_000, retry: false,
    queryFn: ({ signal }) => carregarPaginaImagemCsv(aplicado!.de, aplicado!.ate, pagina, signal) });
  const linhas = query.data?.linhas ?? [];
  function campo(chave: string, valor: string) { setParams(p => { p.set(chave, valor); return p; }, { replace: true }); }
  function buscar() {
    try { periodoImagem(de, ate); setErro(null); setPagina(0); setAplicado({ de, ate }); if (aplicado?.de === de && aplicado?.ate === ate && pagina === 0) void query.refetch(); }
    catch (e) { setErro(e); }
  }
  const n = COLUNAS_IMAGEM_CSV.length;
  return <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card" aria-label="Imagem CSV">
    <div className="shrink-0 space-y-2 border-b border-border p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div><label htmlFor="csv-de" className="mb-0.5 block text-[11px] text-muted-foreground">COMP De</label><Input id="csv-de" type="month" className="h-8 w-40" value={de} onChange={e => campo("csv-de", e.target.value)} /></div>
        <div><label htmlFor="csv-ate" className="mb-0.5 block text-[11px] text-muted-foreground">COMP Até</label><Input id="csv-ate" type="month" className="h-8 w-40" value={ate} onChange={e => campo("csv-ate", e.target.value)} /></div>
        <Button size="sm" onClick={buscar} disabled={query.isFetching}><Search className="mr-1.5 h-4 w-4" />Buscar</Button>
      </div>
      <AvisoErroDados erro={erro || query.error} onTentar={erro ? undefined : () => void query.refetch()} />
    </div>
    <div className="min-h-0 flex-1 overflow-auto" aria-label="Grid de Imagem CSV" tabIndex={0}>
      <table className="w-full min-w-[1700px] text-xs">
        <thead className="sticky top-0 z-10 bg-muted"><tr>{COLUNAS_IMAGEM_CSV.map((c, i) => <th key={c} className={`border-b border-border px-3 py-2 font-medium whitespace-nowrap ${colunaNumericaImagemCsv(i) ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{!aplicado ? <tr><td colSpan={n} className="p-5 text-muted-foreground">Clique em Buscar para carregar o período informado.</td></tr> : query.isFetching ? <tr><td colSpan={n} className="p-5"><span className="flex items-center gap-2" role="status"><Loader2 className="h-4 w-4 animate-spin" />Carregando Imagem CSV…</span></td></tr> : query.isError ? null : !linhas.length ? <tr><td colSpan={n} className="p-5 text-muted-foreground">Nenhum registro encontrado no período aplicado.</td></tr> : linhas.map((r, k) => <tr key={`${pagina}-${k}`} className="border-b border-border hover:bg-muted/30">{r.map((v, i) => <td key={i} className={`px-3 py-2 whitespace-nowrap ${colunaNumericaImagemCsv(i) ? "text-right tabular-nums" : ""}`}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
      <span>{aplicado && !query.isFetching && query.isSuccess ? `${linhas.length} registros nesta página · COMP aplicada: ${mesAno(aplicado.de)} a ${mesAno(aplicado.ate)}` : "Uma linha por evento, consultada por páginas."}</span>
      <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={!aplicado || pagina === 0 || query.isFetching} onClick={() => setPagina(p => p - 1)}>Anterior</Button><span>Página {pagina + 1}</span><Button size="sm" variant="outline" disabled={!query.data?.proxima || query.isFetching || query.isError} onClick={() => setPagina(p => p + 1)}>Próxima</Button></div>
    </div>
  </section>;
}
