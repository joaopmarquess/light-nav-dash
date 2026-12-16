import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { BASE_IMAGEM_INICIAL, periodoImagem } from "@/lib/procedimentosImagem";
import { FONTES_IMAGEM_SOMA, ORDEM_FONTES_IMAGEM_COMPARA, type FonteImagemSoma } from "@/lib/imagemCsv";
import { carregarSomaImagem } from "@/lib/imagemCsvCarga";
import ImagemAgrupamento from "./ImagemAgrupamento";

type Periodo = { de: string; ate: string; vez: number };

/** One source container: same grid and query key as that source's own menu, so both screens share the loaded sums. */
function Base({ fonte, aplicado, onAbrir }: { fonte: FonteImagemSoma; aplicado: Periodo | null; onAbrir: () => void }) {
  const { rotulo, colunas } = FONTES_IMAGEM_SOMA[fonte];
  const query = useQuery({ queryKey: ["assistencial-imagem-soma", fonte, aplicado?.de, aplicado?.ate], enabled: !!aplicado, staleTime: 300_000, retry: false,
    queryFn: ({ signal }) => carregarSomaImagem(fonte, aplicado!.de, aplicado!.ate, signal) });
  const linhas = query.data?.linhas ?? [], pronto = !!aplicado && !query.isFetching && query.isSuccess;
  return <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card" aria-label={rotulo}>
    <h3 className="shrink-0 border-b border-border text-sm font-semibold"><button type="button" onClick={onAbrir} title={`Abrir agrupamento de ${rotulo}`} className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted/30">{rotulo}<ChevronRight className="h-4 w-4 text-muted-foreground" /></button></h3>
    {query.isError && <div className="shrink-0 p-2"><AvisoErroDados erro={query.error} onTentar={() => void query.refetch()} /></div>}
    <div className="min-h-0 flex-1 overflow-auto" aria-label={`Grid de ${rotulo}`} tabIndex={0}>
      <table className="w-full text-xs">
        <thead className="sticky top-0 z-10 bg-muted"><tr>{colunas.map((c, i) => <th key={c} className={`border-b border-border px-3 py-2 font-medium whitespace-nowrap ${i ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{!aplicado ? <tr><td colSpan={2} className="p-4 text-muted-foreground">Clique em Buscar.</td></tr> : query.isFetching ? <tr><td colSpan={2} className="p-4"><span className="flex items-center gap-2" role="status"><Loader2 className="h-4 w-4 animate-spin" />Carregando {rotulo}…</span></td></tr> : query.isError ? null : !linhas.length ? <tr><td colSpan={2} className="p-4 text-muted-foreground">Nenhum registro no período.</td></tr> : linhas.map(([nome, valor]) => <tr key={nome} className="border-b border-border hover:bg-muted/30"><td className="px-3 py-1.5">{nome}</td><td className="px-3 py-1.5 text-right tabular-nums whitespace-nowrap">{valor}</td></tr>)}</tbody>
        {pronto && linhas.length > 0 && <tfoot className="sticky bottom-0 bg-muted font-medium"><tr><td className="border-t border-border px-3 py-2">Total</td><td className="border-t border-border px-3 py-2 text-right tabular-nums whitespace-nowrap">{query.data.total}</td></tr></tfoot>}
      </table>
    </div>
    <div className="shrink-0 border-t border-border px-3 py-1.5 text-xs text-muted-foreground">{pronto ? `${linhas.length} executores` : "\u00a0"}</div>
  </section>;
}

export default function AssistencialImagemCompara() {
  const [params, setParams] = useSearchParams();
  const de = params.get("compara-de") ?? BASE_IMAGEM_INICIAL.de, ate = params.get("compara-ate") ?? BASE_IMAGEM_INICIAL.ate;
  const [aplicado, setAplicado] = useState<Periodo | null>(null), [erro, setErro] = useState<unknown>(null);
  const [fonteAberta, setFonteAberta] = useState<FonteImagemSoma | null>(null);
  function campo(chave: string, valor: string) { setParams(p => { p.set(chave, valor); return p; }, { replace: true }); }
  function buscar() {
    try { periodoImagem(de, ate); setErro(null); setFonteAberta(null); setAplicado(a => ({ de, ate, vez: (a?.vez ?? 0) + 1 })); }
    catch (e) { setErro(e); }
  }
  function abrir(fonte: FonteImagemSoma) {
    try {
      if (!aplicado) { periodoImagem(de, ate); setAplicado({ de, ate, vez: 1 }); }
      setErro(null); setFonteAberta(fonte);
    } catch (e) { setErro(e); }
  }
  return <div className="flex h-full min-h-0 flex-col gap-2" role="region" aria-label="Imagem">
    <div className="shrink-0 space-y-2 rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div><label htmlFor="compara-de" className="mb-0.5 block text-[11px] text-muted-foreground">COMP De</label><Input id="compara-de" type="month" className="h-8 w-56" value={de} onChange={e => campo("compara-de", e.target.value)} /></div>
        <div><label htmlFor="compara-ate" className="mb-0.5 block text-[11px] text-muted-foreground">COMP Até</label><Input id="compara-ate" type="month" className="h-8 w-56" value={ate} onChange={e => campo("compara-ate", e.target.value)} /></div>
        <Button size="sm" onClick={buscar}><Search className="mr-1.5 h-4 w-4" />Buscar</Button>
      </div>
      <AvisoErroDados erro={erro} />
    </div>
    <div className="grid min-h-0 flex-1 grid-cols-3 gap-2">{ORDEM_FONTES_IMAGEM_COMPARA.map(f => <Base key={f} fonte={f} aplicado={aplicado} onAbrir={() => abrir(f)} />)}</div>
    {fonteAberta && aplicado && <ImagemAgrupamento key={`${fonteAberta}-${aplicado.de}-${aplicado.ate}-${aplicado.vez}`} fonte={fonteAberta} de={aplicado.de} ate={aplicado.ate} onFechar={() => setFonteAberta(null)} />}
  </div>;
}
