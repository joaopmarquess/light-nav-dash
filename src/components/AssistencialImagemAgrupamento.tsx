import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { NIVEIS_AGRUPAMENTO_IMAGEM, type GrupoImagem } from "@/lib/procedimentosImagemAgrupamento";
import { valorEventoImagem } from "@/lib/procedimentosImagem";

export default function AssistencialImagemAgrupamento({ grupos, total, eventos, semValor }: { grupos: GrupoImagem[]; total: number; eventos: number; semValor: number }) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  function alternar(chave: string) { setAbertos(atual => { const novo = new Set(atual); if (novo.has(chave)) novo.delete(chave); else novo.add(chave); return novo; }); }
  function linhas(lista: GrupoImagem[]) {
    return lista.map(g => <Fragment key={g.chave}>
      <tr className="border-b border-border hover:bg-muted/30" data-nivel={g.nivel}>
        <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{g.nivel} · {NIVEIS_AGRUPAMENTO_IMAGEM[g.nivel - 1]}</td>
        <td className="py-2 pr-3" style={{ paddingLeft: `${12 + (g.nivel - 1) * 20}px` }}>
          {g.filhos.length ? <button type="button" className="flex items-center gap-2 text-left" aria-expanded={abertos.has(g.chave)} aria-label={`${abertos.has(g.chave) ? "Recolher" : "Expandir"} ${NIVEIS_AGRUPAMENTO_IMAGEM[g.nivel - 1]}: ${g.nome}`} onClick={() => alternar(g.chave)}>
            {abertos.has(g.chave) ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}{g.nome}</button> : <span>{g.nome}</span>}
        </td>
        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums" title={g.semValor ? `${g.semValor} eventos sem valor informado; soma apenas dos valores disponíveis.` : undefined}>{valorEventoImagem(g.semValor === g.eventos ? null : g.valor)}</td>
      </tr>
      {abertos.has(g.chave) && linhas(g.filhos)}
    </Fragment>);
  }
  return <>
    <div className="border-b border-border p-3 text-xs text-muted-foreground">
      <p>{eventos.toLocaleString("pt-BR")} eventos do período aplicado · Soma dos eventos em ordem decrescente em todos os níveis.</p>
      {semValor > 0 && <p>{semValor.toLocaleString("pt-BR")} eventos sem valor informado; a soma considera somente valores disponíveis.</p>}
    </div>
    <table className="w-full text-xs" aria-label="Grid agrupamento de procedimentos">
      <thead className="sticky top-0 z-10 bg-muted"><tr><th className="px-3 py-2 text-left">Nível</th><th className="px-3 py-2 text-left">Agrupamento</th><th className="px-3 py-2 text-right">Valor</th></tr></thead>
      <tbody>{linhas(grupos)}{!grupos.length && <tr><td colSpan={3} className="p-4 text-muted-foreground">Nenhum procedimento encontrado no período aplicado.</td></tr>}</tbody>
      <tfoot className="sticky bottom-0 bg-muted font-semibold"><tr><td colSpan={2} className="px-3 py-2">Total do período</td><td className="px-3 py-2 text-right tabular-nums">{valorEventoImagem(eventos > 0 && semValor === eventos ? null : total)}</td></tr></tfoot>
    </table>
  </>;
}