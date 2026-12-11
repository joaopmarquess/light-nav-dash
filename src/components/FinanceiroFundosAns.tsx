import { Fragment, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ChevronDown, ChevronRight, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { br, calcular, dias2, moeda, pct, type Indicador } from "@/lib/fundosAns/calculo";
import { FUNDOS_ANS, fantasia, type Lancamento } from "@/lib/fundosAns/extrato";
import { comparacaoFundos, textosFundos } from "@/lib/fundosAns/textos";
import { abrirPdf, excluirExtrato, importarPdf, listarExtratos, listarVersoes, registrarVersao, type ResultadoImportacao } from "@/lib/fundosAns/dados";
import { blobRelatorioFundos } from "@/lib/fundosAns/relatorioDocx";

const CORES_RANK = ["#C9A227", "#5B8DD6", "#9AA3AF"];
function Rank({ pos }: { pos: number | null | undefined }) {
  if (!pos) return null;
  return <span title={`${pos}º lugar`} aria-label={`${pos}º lugar`} className="ml-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: CORES_RANK[pos - 1] }} />;
}
const Secao = ({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) => (
  <section className="rounded-md border border-border bg-background p-4">
    <h3 className="mb-3 text-base font-bold text-[#1F3A5F] dark:text-sky-200">{n}. {titulo}</h3>{children}
  </section>
);
const Txt = ({ children }: { children: React.ReactNode }) => <p className="mb-2 text-justify text-sm leading-relaxed text-foreground">{children}</p>;

/** Tabela no computador, cartões no celular — mesma informação. */
function Grade({ cab, linhas, destaque }: { cab: string[]; linhas: { cel: React.ReactNode[]; forte?: boolean; recuo?: boolean; key: string }[]; destaque?: boolean }) {
  return <>
    <table className="hidden w-full table-fixed text-xs md:table">
      <thead><tr className="bg-[#1F3A5F] text-white">{cab.map((c, i) => <th key={c} className={cn("px-2 py-1.5 font-semibold", i ? "text-right" : "text-left", i === 0 && "w-[30%]")}>{c}</th>)}</tr></thead>
      <tbody>{linhas.map((l) => <tr key={l.key} className={cn("border-b border-border", l.forte && "bg-secondary font-semibold")}>{l.cel.map((c, i) => <td key={i} className={cn("px-2 py-1 tabular-nums", i ? "text-right" : "text-left", i === 0 && l.recuo && "pl-5 text-muted-foreground")}>{c}</td>)}</tr>)}</tbody>
    </table>
    <div className="space-y-2 md:hidden">{linhas.map((l) => <div key={l.key} className={cn("rounded border border-border p-2 text-xs", l.forte && "bg-secondary", l.recuo && "ml-3")}>
      <div className="mb-1 font-semibold">{l.cel[0]}</div>
      <dl className="grid grid-cols-2 gap-x-2 gap-y-0.5">{cab.slice(1).map((c, i) => <Fragment key={c}><dt className="text-muted-foreground">{c}</dt><dd className="text-right tabular-nums">{l.cel[i + 1]}</dd></Fragment>)}</dl>
    </div>)}</div>
    {destaque ? null : null}
  </>;
}
const linhaInd = (h: Indicador) => [<>{h.rotulo}{h.parcial && <span className="ml-1 text-[10px] text-muted-foreground">(parcial)</span>}</>, dias2(h.dias), moeda(h.saldoInicial), moeda(h.rendimento), moeda(h.saldoFinal), pct(h.rentabilidade)];

function Lancamentos({ ls, caminhoDe }: { ls: Lancamento[]; caminhoDe: (arq: string) => string | undefined }) {
  return <div className="mt-2 max-h-72 overflow-y-auto rounded border border-border">
    <table className="w-full table-fixed text-[11px]"><tbody>{ls.map((l, i) => <tr key={i} className="border-b border-border">
      <td className="w-20 px-1.5 py-0.5">{br(l.data)}</td><td className="truncate px-1.5">{l.descricao}{l.conferir && <AlertTriangle className="ml-1 inline h-3 w-3 text-amber-500" />}</td>
      <td className="w-20 px-1.5 text-muted-foreground">{l.tipo}</td><td className="w-28 px-1.5 text-right tabular-nums">{moeda(l.valor)}</td>
      <td className="w-14 px-1.5 text-right">{caminhoDe(l.arquivo) ? <button type="button" className="text-primary underline" onClick={() => void abrirPdf(caminhoDe(l.arquivo)!, l.pagina)}>p. {l.pagina}</button> : `p. ${l.pagina}`}</td>
    </tr>)}</tbody></table>
  </div>;
}

export default function FinanceiroFundosAns() {
  const qc = useQueryClient(); const { user } = useAuth();
  const [visao, setVisao] = useState<"desempenho" | "importar">("desempenho");
  const [ref, setRef] = useState<string | undefined>();
  const [importando, setImportando] = useState(false); const [resultados, setResultados] = useState<ResultadoImportacao[]>([]);
  const [aberto, setAberto] = useState<number | null>(null); const [gerando, setGerando] = useState(false); const [erroGer, setErroGer] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const q = useQuery({ queryKey: ["fundos-ans-extratos"], queryFn: listarExtratos });
  const versoes = useQuery({ queryKey: ["fundos-ans-versoes"], queryFn: listarVersoes });
  const extratos = useMemo(() => q.data ?? [], [q.data]);
  const r = useMemo(() => (extratos.length ? calcular(extratos.map((e) => e.lido), ref) : null), [extratos, ref]);
  const textos = useMemo(() => (r ? textosFundos(r) : null), [r]);
  const comp = useMemo(() => (r ? comparacaoFundos(r) : []), [r]);
  const caminhoDe = (arq: string) => extratos.find((e) => e.nome === arq)?.caminho;

  async function importar(files: FileList | null) {
    if (!files?.length) return; setImportando(true);
    const out: ResultadoImportacao[] = []; let atuais = extratos;
    for (const f of [...files]) { out.push(await importarPdf(f, atuais)); setResultados([...out]); atuais = await listarExtratos(); }
    await qc.invalidateQueries({ queryKey: ["fundos-ans-extratos"] }); setImportando(false); if (input.current) input.current.value = "";
  }
  async function gerar() {
    if (!r || !textos) return; setGerando(true); setErroGer(null);
    try {
      const arquivos = extratos.map((e) => e.nome);
      const criterios = { referencia: r.equivalente?.referencia, regras: "centavos inteiros; rendimento = rendimentos + estornos; rentabilidade simples sobre saldo inicial; capital equivalente diário" };
      const resultados = { global: { ...r.global, lancamentos: undefined }, historico: r.historico.map((h) => ({ ...h, lancamentos: undefined })), comparacao: comp, alertas: r.alertas };
      const versao = await registrarVersao({ email: user?.email ?? null, periodo: r.periodo, arquivos, criterios, resultados });
      const blob = await blobRelatorioFundos({ r, textos, comparacao: comp, versao, usuario: user?.email ?? "—", geradoEm: new Date().toLocaleString("pt-BR"), arquivos });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Desempenho_Fundos_ANS_v${versao}.docx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      void qc.invalidateQueries({ queryKey: ["fundos-ans-versoes"] });
    } catch (e) { setErroGer(e instanceof Error ? e.message : String(e)); } finally { setGerando(false); }
  }

  return <div className="h-full overflow-y-auto overflow-x-hidden"><div className="mx-auto max-w-6xl space-y-4 p-3 md:p-5">
    <header className="flex flex-wrap items-center gap-2">
      <h2 className="mr-auto text-lg font-bold text-[#1F3A5F] dark:text-sky-200">Desempenho dos Fundos ANS</h2>
      <div className="axis-segmented text-xs" role="group" aria-label="Visão dos Fundos ANS">{(["desempenho", "importar"] as const).map((v) => <Button key={v} type="button" size="sm" variant="ghost" aria-pressed={visao === v} onClick={() => setVisao(v)} className="h-8 px-3 text-xs">{v === "desempenho" ? "Desempenho" : "Importar Extratos"}</Button>)}</div>
      <Button size="sm" onClick={() => void gerar()} disabled={!r || gerando} className="bg-[#1F3A5F] text-white hover:bg-[#1F3A5F]/90">{gerando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <FileText className="mr-1 h-4 w-4" />}Gerar Relatório Executivo</Button>
    </header>
    {erroGer && <p className="text-sm text-destructive">{erroGer}</p>}
    {q.error && <AvisoErroDados erro={q.error} onTentar={() => void q.refetch()} />}
    {q.isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando extratos…</p>}

    {visao === "importar" && <section className="space-y-3 rounded-md border border-border p-4">
      <h3 className="text-base font-bold text-[#1F3A5F] dark:text-sky-200">Importar Extratos</h3>
      <input ref={input} type="file" accept="application/pdf" multiple className="hidden" onChange={(e) => void importar(e.target.files)} />
      <Button size="sm" variant="outline" onClick={() => input.current?.click()} disabled={importando}>{importando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}Selecionar PDFs</Button>
      {resultados.length > 0 && <ul className="text-xs">{resultados.map((x, i) => <li key={i}><b>{x.nome}</b>: {x.status === "importado" ? "importado" : x.status === "repetido" ? "já importado" : "erro"}{x.mensagem ? ` — ${x.mensagem}` : ""}{x.lido?.avisos.length ? ` — ${x.lido.avisos.join(" ")}` : ""}</li>)}</ul>}
      <Grade cab={["Arquivo", "Banco", "Aplicações", "Data inicial", "Data final", "Lançamentos", "Status", ""]} linhas={extratos.map((e) => ({ key: e.id, cel: [
        <button type="button" className="text-left text-primary underline" onClick={() => void abrirPdf(e.caminho, 1)}>{e.nome}</button>, e.lido.banco,
        e.lido.secoes.map((s) => FUNDOS_ANS.some((f) => f.codigo === s.codigo) ? fantasia(s.codigo) : `${s.codigo} (ignorada)`).join(", "),
        e.lido.inicio ? br(e.lido.inicio) : "—", e.lido.fim ? br(e.lido.fim) : "—", String(e.lido.secoes.reduce((a, s) => a + s.lancamentos.length, 0)),
        e.lido.avisos.length ? "Divergente" : "Processado",
        <button type="button" aria-label={`Excluir ${e.nome}`} onClick={() => { if (confirm(`Excluir ${e.nome} dos cálculos? O PDF original continua guardado.`)) void excluirExtrato(e).then(() => qc.invalidateQueries({ queryKey: ["fundos-ans-extratos"] })); }}><Trash2 className="h-3.5 w-3.5 text-muted-foreground" /></button>,
      ] }))} />
      {!!versoes.data?.length && <div className="text-xs"><b>Versões geradas:</b> {versoes.data.map((v) => `${v.nome} (${new Date(v.gerado_em).toLocaleString("pt-BR")}, ${v.usuario_email ?? "—"})`).join(" · ")}</div>}
    </section>}

    {visao === "desempenho" && !q.isLoading && !r && <p className="text-sm text-muted-foreground">Nenhum extrato importado. Use <b>Importar Extratos</b> para enviar os PDFs.</p>}
    {visao === "desempenho" && r && textos && <>
      {r.alertas.length > 0 && <details className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><summary className="cursor-pointer font-semibold">{r.alertas.length} alertas de importação e conferência</summary><ul className="mt-2 list-disc pl-5">{r.alertas.map((a, i) => <li key={i}>{a.texto}</li>)}</ul></details>}
      <Secao n={1} titulo="Introdução">{textos.introducao.map((t, i) => <Txt key={i}>{t}</Txt>)}</Secao>
      <Secao n={2} titulo="Resultado Financeiro Global">
        <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-5">{[["Saldo inicial", moeda(r.global.saldoInicial)], ["Saldo final", moeda(r.global.saldoFinal)], ["Rendimento efetivo", moeda(r.global.rendimento)], ["Rentabilidade simples", pct(r.global.rentabilidade)], ["Dias com rendimento", dias2(r.global.dias)]].map(([k, v]) => <div key={k} className="rounded border border-border bg-secondary/50 p-2"><div className="text-[11px] text-muted-foreground">{k}</div><div className="text-sm font-bold text-[#1F3A5F] tabular-nums dark:text-sky-200">{v}</div></div>)}</div>
        <p className="mb-2 text-[11px] text-muted-foreground">{br(r.periodo[0])} a {br(r.periodo[1])} · IR {moeda(r.global.ir)} · Resgates {moeda(r.global.resgates)} · {r.global.diasCorridos} dias corridos, {r.global.diasUteis} dias úteis (seg–sex, sem feriados).</p>
        <Grade cab={["Fundo", "Dias", "Saldo inicial", "Rendimento", "Saldo final", "Rentab."]} linhas={r.individuais.map(({ fundo, ind }) => ({ key: fundo.codigo, cel: [`${fundo.fantasia} (${br(ind.inicio)} a ${br(ind.fim)})`, ...linhaInd(ind).slice(1)] }))} />
      </Secao>
      <Secao n={3} titulo="Evolução Histórica">
        <Grade cab={["Competência", "Dias", "Saldo inicial", "Rendimento", "Saldo final", "Rentab."]} linhas={r.historico.map((h, i) => ({ key: String(i), forte: h.tipo === "subtotal", recuo: h.tipo === "detalhe", cel: linhaInd(h) }))} />
        <p className="mt-2 text-[11px] text-muted-foreground">Saldos consolidados somam apenas fundos já com movimentação documentada na mesma data. IR e resgates alteram saldos e não entram no rendimento.</p>
      </Secao>
      <Secao n={4} titulo="Comparação por Capital Equivalente">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs"><span>Fundo de referência:</span>
          <select className="rounded border border-border bg-background px-2 py-1" value={r.referencia ?? ""} onChange={(e) => setRef(e.target.value)}>{r.fundos.map((f) => <option key={f.codigo} value={f.codigo}>{f.fantasia}{f.codigo === r.referenciaPadrao ? " (menor capital)" : ""}</option>)}</select></div>
        <Txt>Rendimento equivalente diário = (rendimento do fundo ÷ saldo inicial do fundo na data) × saldo inicial do {fantasia(r.referencia ?? "")} na mesma data. Só entram datas a partir de {r.equivalente?.desde ? br(r.equivalente.desde) : "—"}, quando a referência tem saldo documentado. Valores equivalentes não são rendimentos recebidos.</Txt>
        <Grade cab={["Competência / Fundo", "Efetivo", "Equivalente", "Rentab.", "Dif. referência"]} linhas={comp.flatMap((c) => c.linhas.map((l, i) => ({ key: c.mes + l.codigo, recuo: i > 0, cel: [`${i === 0 ? `${c.mes.slice(5)}/${c.mes.slice(0, 4)} · ` : ""}${l.fantasia}`, moeda(l.efetivo), <>{moeda(l.equivalente)}<Rank pos={l.posicao} /></>, pct(l.rentabilidade), moeda(l.diferenca)] })))} />
        {r.equivalente && <p className="mt-2 text-xs">Acumulado equivalente: {r.equivalente.porFundo.filter((p) => p.dias.length).map((p) => `${fantasia(p.codigo)} ${moeda(p.acumulado)} (efetivo no período comparável ${moeda(p.acumuladoEfetivo)})`).join(" · ")}</p>}
      </Secao>
      <Secao n={5} titulo="Ranking">
        <p className="mb-2 text-xs text-muted-foreground">Posição pelo rendimento equivalente acumulado; a ordem dos fundos é fixa. <Rank pos={1} /> 1º <Rank pos={2} /> 2º <Rank pos={3} /> 3º</p>
        {r.equivalente && (() => { const ps = r.equivalente.porFundo.filter((p) => p.dias.length); const ord = [...ps].sort((a, b) => b.acumulado - a.acumulado); return <Grade cab={["Fundo", "Equivalente acumulado", "Datas comparadas"]} linhas={ps.map((p) => ({ key: p.codigo, cel: [fantasia(p.codigo), <>{moeda(p.acumulado)}<Rank pos={ps.length > 1 ? ord.indexOf(p) + 1 : null} /></>, dias2(p.dias.length)] }))} />; })()}
      </Secao>
      <Secao n={6} titulo="Análise Crítica">
        <p className="mb-1 text-xs font-semibold text-[#1F3A5F] dark:text-sky-200">Fatos calculados</p><ul className="mb-2 list-disc pl-5">{textos.fatos.map((t, i) => <li key={i} className="text-justify text-sm">{t}</li>)}</ul>
        <p className="mb-1 text-xs font-semibold text-[#1F3A5F] dark:text-sky-200">Hipóteses explicativas (não comprovadas)</p><ul className="list-disc pl-5">{textos.hipoteses.map((t, i) => <li key={i} className="text-justify text-sm">{t}</li>)}</ul>
      </Secao>
      <Secao n={7} titulo="Conclusão Gerencial">{textos.conclusao.map((t, i) => <Txt key={i}>{t}</Txt>)}</Secao>
      <Secao n={8} titulo="Conferência Financeira">
        <p className="mb-2 text-xs text-muted-foreground">Clique num indicador para ver os lançamentos que o compõem e abrir o PDF na página.</p>
        <div className="space-y-1">{r.conferencia.map((c, i) => <div key={i} className="border-b border-border text-xs">
          <button type="button" onClick={() => setAberto(aberto === i ? null : i)} className="grid w-full grid-cols-2 gap-1 py-1 text-left md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
            <span className="flex items-center gap-1 font-medium">{aberto === i ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}{c.fundo} · {c.indicador}<span className="ml-1 text-[10px] text-muted-foreground">{c.arquivo}</span></span>
            <span className="text-right tabular-nums">Extrato {moeda(c.informado)}</span><span className="text-right tabular-nums">Recalc. {moeda(c.recalculado)}</span>
            <span className="text-right tabular-nums">Dif. {c.informado !== null && c.recalculado !== null ? moeda(c.recalculado - c.informado) : "—"}</span>
            <span className={cn("text-right font-semibold", c.status === "Conferido" ? "text-sky-700 dark:text-sky-300" : c.status === "Divergente" ? "text-destructive" : "text-amber-600")}>{c.status}</span>
          </button>
          {aberto === i && <Lancamentos ls={c.lancamentos} caminhoDe={caminhoDe} />}
        </div>)}</div>
      </Secao>
    </>}
  </div></div>;
}
