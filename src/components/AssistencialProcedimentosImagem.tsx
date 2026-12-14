import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { BASE_IMAGEM_INICIAL, COLUNAS_IMAGEM, periodoImagem } from "@/lib/procedimentosImagem";
import { PROCEDIMENTOS_IMAGEM } from "@/lib/procedimentosImagemCodigos";
import { carregarPaginaImagem, ultimaBaseImagem } from "@/lib/procedimentosImagemCarga";

export default function AssistencialProcedimentosImagem() {
  const [params, setParams] = useSearchParams();
  const de = params.get("imagem-de") ?? BASE_IMAGEM_INICIAL.de;
  const ate = params.get("imagem-ate") ?? BASE_IMAGEM_INICIAL.ate;
  const [aplicado, setAplicado] = useState<{ de: string; ate: string } | null>(null);
  const [pagina, setPagina] = useState(0), [erro, setErro] = useState<unknown>(null);
  const query = useQuery({ queryKey: ["assistencial-procedimentos-imagem", aplicado?.de, aplicado?.ate, pagina],
    enabled: !!aplicado, staleTime: 300_000, retry: false,
    queryFn: ({ signal }) => carregarPaginaImagem(aplicado!.de, aplicado!.ate, pagina, signal) });
  const cobertura = useQuery({ queryKey: ["assistencial-imagem-ultima-base"], enabled: !!aplicado,
    staleTime: 300_000, retry: false, queryFn: ({ signal }) => ultimaBaseImagem(signal) });
  function campo(chave: string, valor: string) { setParams(p => { p.set(chave, valor); return p; }, { replace: true }); }
  function buscar() {
    try { periodoImagem(de, ate); setErro(null); setPagina(0); setAplicado({ de, ate }); if (aplicado?.de === de && aplicado?.ate === ate && pagina === 0) void query.refetch(); }
    catch (e) { setErro(e); }
  }
  const linhas = query.data?.linhas ?? [];
  return <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card" aria-label="Procedimentos de Imagem">
    <div className="shrink-0 space-y-2 border-b border-border p-3">
      <div className="flex flex-wrap items-end gap-3">
        <h2 className="mr-auto pb-1 text-base font-semibold">Procedimentos de Imagem</h2>
        <div><label htmlFor="imagem-de" className="mb-0.5 block text-[11px] text-muted-foreground">Base De</label><Input id="imagem-de" type="month" className="h-8 w-40" value={de} onChange={e => campo("imagem-de", e.target.value)} /></div>
        <div><label htmlFor="imagem-ate" className="mb-0.5 block text-[11px] text-muted-foreground">Base Até</label><Input id="imagem-ate" type="month" className="h-8 w-40" value={ate} onChange={e => campo("imagem-ate", e.target.value)} /></div>
        <Button size="sm" onClick={buscar} disabled={query.isFetching}><Search className="mr-1.5 h-4 w-4" />Buscar</Button>
      </div>
      <p className="text-xs text-muted-foreground">Somente os {PROCEDIMENTOS_IMAGEM.length} procedimentos do arquivo imagem.csv. Fontes: assistencial + carteira_beneficiario. Base = competência (bscmp); data executada = dtexe; valor do evento = vrevt.</p>
      <p className="text-xs text-muted-foreground">Cidades do executor e do solicitante: cadastro prestadores_cidades.csv, pelo código do prestador. Códigos ausentes no cadastro aparecem como “Não informado”.</p>
      {aplicado && cobertura.data && cobertura.data < Number(aplicado.ate.replace("-", "")) && <p role="note" className="text-xs text-muted-foreground">A tabela assistencial está disponível até {String(cobertura.data).slice(4)}/{String(cobertura.data).slice(0, 4)}. As bases posteriores do período solicitado ainda não estão nessa fonte.</p>}
      <AvisoErroDados erro={erro || query.error} onTentar={erro ? undefined : () => void query.refetch()} />
      <AvisoErroDados erro={cobertura.error} onTentar={() => void cobertura.refetch()} />
    </div>
    <div className="min-h-0 flex-1 overflow-auto" aria-label="Grid de procedimentos de imagem" tabIndex={0}>
      <table className="w-full min-w-[2550px] text-xs">
        <thead className="sticky top-0 z-10 bg-muted"><tr>{COLUNAS_IMAGEM.map((c, i) => <th key={c} className={`border-b border-border px-3 py-2 font-medium whitespace-nowrap ${i === COLUNAS_IMAGEM.length - 1 ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{!aplicado ? <tr><td colSpan={COLUNAS_IMAGEM.length} className="p-5 text-muted-foreground">Clique em Buscar para carregar o período informado.</td></tr> : query.isFetching ? <tr><td colSpan={COLUNAS_IMAGEM.length} className="p-5"><span className="flex items-center gap-2" role="status"><Loader2 className="h-4 w-4 animate-spin" />Carregando procedimentos…</span></td></tr> : query.isError ? null : !linhas.length ? <tr><td colSpan={COLUNAS_IMAGEM.length} className="p-5 text-muted-foreground">Nenhum procedimento encontrado no período aplicado.</td></tr> : linhas.map(r => <tr key={r.id} className="border-b border-border hover:bg-muted/30">{r.valores.map((v, i) => <td key={i} className={`px-3 py-2 whitespace-nowrap ${i === COLUNAS_IMAGEM.length - 1 ? "text-right tabular-nums" : ""}`}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
      <span>{aplicado && !query.isFetching && query.isSuccess ? `${linhas.length} registros nesta página · Base aplicada: ${aplicado.de.slice(5)}/${aplicado.de.slice(0,4)} a ${aplicado.ate.slice(5)}/${aplicado.ate.slice(0,4)}` : "Consulta por páginas, sem carregar toda a base."}{linhas.some(r => r.semCadastro) && " · Há beneficiários sem cadastro único correspondente."}</span>
      <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={!aplicado || pagina === 0 || query.isFetching} onClick={() => setPagina(p => p - 1)}>Anterior</Button><span>Página {pagina + 1}</span><Button size="sm" variant="outline" disabled={!query.data?.proxima || query.isFetching || query.isError} onClick={() => setPagina(p => p + 1)}>Próxima</Button></div>
    </div>
  </section>;
}