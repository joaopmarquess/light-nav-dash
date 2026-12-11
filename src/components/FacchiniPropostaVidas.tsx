import { useEffect, useState, type ReactNode } from "react";
import { carregarVidasPlano, carregarReceitasPlano, carregarExposicaoPlano, type LinhaVidasFaixa } from "@/lib/facchini/vidasPlano";
import { custosPerCapita } from "@/lib/facchini/custoAjustado";
import { PERIODO_PADRAO_FACCHINI } from "@/lib/facchini/periodo";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REFERENCIA_FACCHINI } from "@/lib/facchini/referenciaExcel";
import FacchiniGridTitulo from "./FacchiniGridTitulo";
import { Button } from "@/components/ui/button";
import { FILTROS_PLANO_PROPOSTA, vidasPropostaPorRegiao, vidasPublicoAlvo, tabelaDependentePorPrimeira, calculosProposta, valorCoparticipacaoProposta, type FiltroPlanoProposta } from "@/lib/facchini/propostaVidas";

const n = (v: number) => v.toLocaleString("pt-BR");

export default function FacchiniPropostaVidas({ seletorVisao }: { seletorVisao?: ReactNode }) {
  const [filtro, setFiltro] = useState<FiltroPlanoProposta>("Com Plano");
  const [alvo, setAlvo] = useState(true);
  const [abertoFaixas, setAbertoFaixas] = useState(false);
  const [abertoTabela, setAbertoTabela] = useState(false);
  const [abertoCopart, setAbertoCopart] = useState(false);
  const [variavelCopart, setVariavelCopart] = useState("0");
  const percentualCopart = Number(variavelCopart.replace(",", "."));
  const [primeira, setPrimeira] = useState("111,52");
  const [titular, setTitular] = useState("199,99");
  const [recuperacao, setRecuperacao] = useState("10");
  const [sinistralidade, setSinistralidade] = useState("85");
  const [anual, setAnual] = useState(false);
  const vPrimeira = Number(primeira.replace(/\./g, "").replace(",", "."));
  const tabelaDep = tabelaDependentePorPrimeira(Number.isFinite(vPrimeira) && vPrimeira > 0 ? vPrimeira : 111.52);
  const [bens, setBens] = useState<LinhaVidasFaixa[] | null>(null);
  const [erroBens, setErroBens] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    carregarVidasPlano("3008", new Date().toISOString().slice(0, 10), c.signal)
      .then((r) => { if (!c.signal.aborted) setBens(r.todos); })
      .catch((e) => { if (!c.signal.aborted) setErroBens(String(e?.message ?? e)); });
    return () => c.abort();
  }, []);
  const [tk, setTk] = useState<{ copart: number; rec: number; o: number; r: number; p: number } | null>(null);
  useEffect(() => {
    const c = new AbortController(), hoje = new Date().toISOString().slice(0, 10), P = PERIODO_PADRAO_FACCHINI;
    Promise.all([carregarReceitasPlano(3008, P.de, P.ate, c.signal, hoje), carregarExposicaoPlano("3008", P.de, P.ate, c.signal)]).then(([rec, ex]) => {
      if (c.signal.aborted) return;
      const f = rec.porFaixa.todos, s = (v: number[]) => v.reduce((a, b) => a + b, 0), cp = custosPerCapita(rec.beneficiarios.todos, ex.todos);
      setTk({ copart: s(f.copart), rec: s(f.rec), o: cp.tetos[1].perCapita, r: cp.tetos[2].perCapita, p: cp.bruto });
    }).catch(() => {});
    return () => c.abort();
  }, []);
  const linhas = alvo ? vidasPublicoAlvo() : vidasPropostaPorRegiao(filtro).map((x, i) =>
    filtro === "Com Plano" && bens ? { ...x, votTit: x.votTit + (bens[i]?.tit ?? 0), votDep: x.votDep + (bens[i]?.dep ?? 0) } : x);
  const carregando = !alvo && filtro === "Com Plano" && !bens && !erroBens;
  const k = ["votTit", "votDep", "rpTit", "rpDep"] as const;
  const tot = k.map((c) => linhas.reduce((s, x) => s + x[c], 0));
  const cel = "px-2 py-0.5 text-right tabular-nums";
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3" aria-label="Controles Facchini">
        {seletorVisao}
        <div className="flex items-end gap-2">
        <div className="facchini-field w-40">
        <label htmlFor="facchini-proposta-filtro" className="facchini-field-label">Filtro</label>
        <Select value={filtro} disabled={alvo} onValueChange={(v) => setFiltro(v as FiltroPlanoProposta)}>
          <SelectTrigger id="facchini-proposta-filtro" className="h-8 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {FILTROS_PLANO_PROPOSTA.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        </div>
        <div className="facchini-field">
        <span className="facchini-field-label" id="facchini-label-publico">Público</span>
        <div className="axis-segmented" role="group" aria-labelledby="facchini-label-publico">
          {([[true, "Alvo"], [false, "Geral"]] as const).map(([v, l]) => (
            <Button key={l} type="button" size="sm" variant={alvo === v ? "default" : "ghost"} aria-pressed={alvo === v} onClick={() => setAlvo(v)} className="h-8 rounded-none first:rounded-l-md last:rounded-r-md">{l}</Button>
          ))}
        </div>
        </div>
        </div>
        <label className="facchini-field w-36" htmlFor="facchini-valor-titular"><span className="facchini-field-label">Valor linear Titular</span>
          <input id="facchini-valor-titular" inputMode="decimal" value={titular} onChange={(e) => setTitular(e.target.value)} className="h-8 w-full rounded border border-input bg-background px-2 text-right text-sm tabular-nums" />
        </label>
        <label className="facchini-field w-36" htmlFor="facchini-valor-dependente"><span className="facchini-field-label">Dependente · 00 a 18</span>
          <input id="facchini-valor-dependente" aria-label="Valor da primeira faixa" inputMode="decimal" value={primeira} onChange={(e) => setPrimeira(e.target.value)} onBlur={() => setPrimeira(tabelaDep[0].toLocaleString("pt-BR", { minimumFractionDigits: 2 }))} className="h-8 w-full rounded border border-input bg-background px-2 text-right text-sm tabular-nums" />
        </label>
        <label className="facchini-field w-28" htmlFor="facchini-recuperacao"><span className="facchini-field-label">Recuperação</span>
          <span className="relative block"><input id="facchini-recuperacao" inputMode="decimal" value={recuperacao} onChange={(e) => setRecuperacao(e.target.value)} className="h-8 w-full rounded border border-input bg-background pl-2 pr-6 text-right text-sm tabular-nums" /><span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs">%</span></span>
        </label>
        <label className="facchini-field w-28" htmlFor="facchini-sinistralidade"><span className="facchini-field-label">Sinistralidade</span>
          <span className="relative block"><input id="facchini-sinistralidade" inputMode="decimal" value={sinistralidade} onChange={(e) => setSinistralidade(e.target.value)} className="h-8 w-full rounded border border-input bg-background pl-2 pr-6 text-right text-sm tabular-nums" /><span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs">%</span></span>
        </label>
        <div className="facchini-field">
        <span className="facchini-field-label" id="facchini-label-periodicidade">Periodicidade</span>
        <div className="axis-segmented" role="group" aria-labelledby="facchini-label-periodicidade">
          {([[false, "Mensal"], [true, "Anual"]] as const).map(([v, l]) => (
            <Button key={l} type="button" size="sm" variant={anual === v ? "default" : "ghost"} aria-pressed={anual === v} onClick={() => setAnual(v)} className="h-8 rounded-none first:rounded-l-md last:rounded-r-md">{l}</Button>
          ))}
        </div>
        </div>
      </div>
      <section className="rounded-md border border-border bg-background p-3">
        <FacchiniGridTitulo titulo="Vidas por Faixa Etária" aberto={abertoFaixas} alternar={() => setAbertoFaixas((v) => !v)} />
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th rowSpan={2} className="px-2 py-1 text-left font-medium align-bottom">Faixa</th>
              <th colSpan={3} className="px-2 py-1 text-center font-medium">{alvo ? "Rio Preto e Região · Com Plano" : "Votuporanga e Região"}</th>
              <th colSpan={3} className="px-2 py-1 text-center font-medium">{alvo ? "Rio Preto e Região · Sem Plano" : "Rio Preto e Região"}</th>
              <th rowSpan={2} className="px-2 py-1 text-right font-medium align-bottom">Total Vidas</th>
            </tr>
            <tr className="border-b text-muted-foreground">
              {["Titular", "Dependente", "Total", "Titular", "Dependente", "Total"].map((h, i) => <th key={i} className="px-2 py-1 text-right font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {linhas.map((x, i) => (
              <tr key={x.faixa} hidden={!abertoFaixas} className="border-b border-border/50">
                <td className="px-2 py-0.5">{x.faixa}</td>
                <td className={cel}>{n(x.votTit)}</td>
                <td className={cel}>{n(x.votDep)}</td>
                <td className={`${cel} font-medium`}>{n(x.votTit + x.votDep)}</td>
                <td className={cel}>{n(x.rpTit)}</td>
                <td className={cel}>{n(x.rpDep)}</td>
                <td className={`${cel} font-medium`}>{n(x.rpTit + x.rpDep)}</td>
                <td className={cel}>{n(x.votTit + x.votDep + x.rpTit + x.rpDep)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="px-2 py-1">Total</td>
              {[tot[0], tot[1], tot[0] + tot[1], tot[2], tot[3], tot[2] + tot[3]].map((v, i) => <td key={i} className="px-2 py-1 text-right tabular-nums">{n(v)}</td>)}
              <td className="px-2 py-1 text-right tabular-nums">{n(tot.reduce((a, b) => a + b, 0))}</td>
            </tr>
          </tbody>
        </table>
        {!alvo && filtro === "Com Plano" && <p className="mt-2 text-xs text-muted-foreground">{carregando ? "Carregando vidas Bensaúde…" : "Votuporanga e Região inclui as vidas Bensaúde (plano 3008, ativas hoje)."}</p>}
        {erroBens && <p className="mt-2 text-xs text-destructive">Não foi possível carregar as Vidas Bensaúde: {erroBens}</p>}
      </section>
      <div className="grid w-full min-w-0 grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
      <section className="w-full min-w-0 rounded-md border border-border bg-background p-3">
        <FacchiniGridTitulo titulo="Tabela Referência Dependente Proposta" aberto={abertoTabela} alternar={() => setAbertoTabela((v) => !v)} />
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="px-2 py-1 text-left font-medium">FE</th><th className="px-2 py-1 text-right font-medium">TABELA FÁCIL30</th></tr></thead>
          <tbody>
            {linhas.map((x, i) => (
              <tr key={x.faixa} hidden={i > 0 && !abertoTabela} className="border-b border-border/50">
                <td className="px-2 py-0.5">{x.faixa}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{tabelaDep[i].toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {(() => {
        const num = (t: string) => { const v = Number(t.replace(/\./g, "").replace(",", ".")); return Number.isFinite(v) ? v : 0; };
        const c = calculosProposta(linhas, tabelaDep, num(titular), num(recuperacao) / 100, num(sinistralidade) / 100, anual);
        const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const itens: [string, string][] = [
          ["Faturamento Dependente", brl(c.fatDep)], ["Faturamento Titular", brl(c.fatTit)], ["Faturamento Total", brl(c.fatTotal)],
          ["Recuperação Total", brl(c.recuperacao)], ["Despesas Total", brl(c.despesas)], ["Saldo", brl(c.saldo)],
          ["Sinistralidade Líquida", c.sinistralidadeLiquida == null ? "—" : (c.sinistralidadeLiquida * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%"],
        ];
        const vb = bens?.reduce((a, l) => ({ t: a.t + l.total, f: a.f + l.enf * (l.vlEnf ?? 0) + l.apt * (l.vlApt ?? 0) }), { t: 0, f: 0 });
        const tkm = vb?.t && tk ? vb.f / vb.t * (1 + (tk.rec ? tk.copart / tk.rec : 0)) : null;
        const dicas: Record<string, string> = { "TkM": "Ticket Médio: Ticket × (1 + Copart. Receita) — Estudo Carteira, plano 3008", "TkA-O": "Ticket Assistencial Otimista (despesa por beneficiário limitada ao P99) — Estudo Carteira, plano 3008", "TkA-R": "Ticket Assistencial Realista (despesa por beneficiário limitada a R$ 30 mil no período) — Estudo Carteira, plano 3008", "TkA-P": "Ticket Assistencial Pessimista (custo bruto, todas as despesas) — Estudo Carteira, plano 3008" };
        const ou = (v: number | null | undefined) => v == null ? "…" : brl(v);
        itens.push(["TkM", ou(tkm)], ["TkA-O", ou(tk?.o)], ["TkA-R", ou(tk?.r)], ["TkA-P", ou(tk?.p)]);
        return (
          <section className="w-full min-w-0 rounded-md border border-border bg-background p-3">
            <h3 className="mb-2 text-sm font-semibold">Cálculos</h3>
            <table className="w-full text-sm"><tbody>
              {itens.map(([r, v]) => (
                <tr key={r} className="border-b border-border/50"><td className="px-2 py-0.5" title={dicas[r]}>{r}</td><td className={`px-2 py-0.5 text-right tabular-nums ${r === "Saldo" && c.saldo < 0 ? "text-destructive" : ""}`}>{v}</td></tr>
              ))}
            </tbody></table>
          </section>
        );
      })()}
      <section className="w-full min-w-0 rounded-md border border-border bg-background p-3">
        <FacchiniGridTitulo titulo="Tabela de Coparticipação" aberto={abertoCopart} alternar={() => setAbertoCopart((v) => !v)} />
        <label htmlFor="facchini-variavel-copart" className="facchini-field my-2 w-28"><span className="facchini-field-label">Variável</span>
          <span className="relative block"><input id="facchini-variavel-copart" inputMode="decimal" value={variavelCopart} onChange={(e) => setVariavelCopart(e.target.value)} className="h-8 w-full rounded border border-input bg-background pl-2 pr-6 text-right text-sm tabular-nums" /><span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs">%</span></span>
        </label>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="px-2 py-1 text-left font-medium">Evento</th><th className="px-2 py-1 text-right font-medium">Valor</th></tr></thead>
          <tbody>
            {REFERENCIA_FACCHINI.coparticipacoes.map((c) => (
              <tr key={c.evento} hidden={!abertoCopart} className="border-b border-border/50">
                <td className="px-2 py-0.5">{c.evento}</td>
                <td className="px-2 py-0.5 text-right tabular-nums">{valorCoparticipacaoProposta(c.valor, Number.isFinite(percentualCopart) ? percentualCopart : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      </div>
    </div>
  );
}
