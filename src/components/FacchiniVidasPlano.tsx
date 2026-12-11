import { useEffect, useState, type ReactNode } from "react";
import { carregarVidasPlano, carregarReceitasPlano, carregarExposicaoPlano, type LinhaVidasFaixa, type VisaoVinculo } from "@/lib/facchini/vidasPlano";
import type { DespesaBeneficiario } from "@/lib/facchini/despesasBeneficiarios";
import FacchiniMaioresDespesas from "./FacchiniMaioresDespesas";
import FacchiniGridTitulo from "./FacchiniGridTitulo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { dataVidasFacchini, mesFacchini, periodoFacchini, PERIODO_PADRAO_FACCHINI, type ModoVidasFacchini } from "@/lib/facchini/periodo";
import { custosPerCapita, type ExposicaoPeriodo } from "@/lib/facchini/custoAjustado";
import { carregarUltimaCompetenciaValida } from "@/lib/sinistralidadeValida";

const PLANO = "3008";
export default function FacchiniVidasPlano({ seletorVisao }: { seletorVisao?: ReactNode }) {
  const [abertoVidas, setAbertoVidas] = useState(false);
  const [abertoIndicadores, setAbertoIndicadores] = useState(false);
  const hoje = new Date().toISOString().slice(0, 10);
  const [visao, setVisao] = useState<VisaoVinculo>("todos");
  const [modoVidas, setModoVidas] = useState<ModoVidasFacchini>("hoje");
  const [de, setDe] = useState(mesFacchini(PERIODO_PADRAO_FACCHINI.de));
  const [ate, setAte] = useState(mesFacchini(PERIODO_PADRAO_FACCHINI.ate));
  const [periodo, setPeriodo] = useState(PERIODO_PADRAO_FACCHINI);
  const [erroFiltro, setErroFiltro] = useState<string | null>(null);
  const [validando, setValidando] = useState(false);
  const refVidas = dataVidasFacchini(modoVidas, periodo.ate, hoje);
  const [vidas, setVidas] = useState<Record<VisaoVinculo, LinhaVidasFaixa[]> | null>(null);
  const [fin3, setFin3] = useState<Record<VisaoVinculo, { cpp: number[]; copart: number[]; rec: number[]; desp: number[] }> | null>(null);
  const [despesas, setDespesas] = useState<Record<VisaoVinculo, DespesaBeneficiario[]> | null>(null);
  const linhas = vidas?.[visao] ?? null, rec = fin3?.[visao] ?? null;
  const [erroVidas, setErroVidas] = useState<string | null>(null);
  const [erroFinanceiro, setErroFinanceiro] = useState<string | null>(null);
  const erro = erroVidas ?? erroFinanceiro;
  useEffect(() => {
    const c = new AbortController();
    setVidas(null);
    setErroVidas(null);
    carregarVidasPlano(PLANO, refVidas, c.signal).then(resultado => { if (!c.signal.aborted) setVidas(resultado); }).catch(e => { if (!c.signal.aborted) setErroVidas(String(e?.message ?? e)); });
    return () => c.abort();
  }, [refVidas]);
  useEffect(() => {
    const c = new AbortController();
    setFin3(null);
    setDespesas(null);
    setErroFinanceiro(null);
    carregarReceitasPlano(Number(PLANO), periodo.de, periodo.ate, c.signal, hoje).then(resultado => { if (!c.signal.aborted) { setFin3(resultado.porFaixa); setDespesas(resultado.beneficiarios); } }).catch(e => { if (!c.signal.aborted) setErroFinanceiro(String(e?.message ?? e)); });
    return () => c.abort();
  }, [hoje, periodo]);
  const [exposicao, setExposicao] = useState<Record<VisaoVinculo, ExposicaoPeriodo> | null>(null);
  useEffect(() => {
    const c = new AbortController();
    setExposicao(null);
    carregarExposicaoPlano(PLANO, periodo.de, periodo.ate, c.signal).then(r => { if (!c.signal.aborted) setExposicao(r); }).catch(() => {});
    return () => c.abort();
  }, [periodo]);
  const buscar = async (event: React.FormEvent) => {
    event.preventDefault();
    setErroFiltro(null);
    setValidando(true);
    try {
      periodoFacchini(de, ate);
      const ultima = await carregarUltimaCompetenciaValida();
      if (!ultima) throw new Error("Não foi possível identificar o último mês fechado da sinistralidade.");
      setPeriodo(periodoFacchini(de, ate, ultima.ano * 100 + ultima.mes));
    } catch (e) {
      setErroFiltro(e instanceof Error ? e.message : String(e));
    } finally { setValidando(false); }
  };
  const tot = (linhas ?? []).reduce((a, l) => ({ enf: a.enf + l.enf, apt: a.apt + l.apt, tit: a.tit + l.tit, dep: a.dep + l.dep, total: a.total + l.total }), { enf: 0, apt: 0, tit: 0, dep: 0, total: 0 });
  const fatEnf = (linhas ?? []).reduce((a, l) => a + l.enf * (l.vlEnf ?? 0), 0);
  const fatApt = (linhas ?? []).reduce((a, l) => a + l.apt * (l.vlApt ?? 0), 0);
  const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
  const pct = (d: number, r: number) => r ? (d / r * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%" : "—";
  const fin = (cp: number, co: number, r: number, d: number) => <><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(cp)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(co)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(r)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(d)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(r - d)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{pct(d, r)}</td></>;
  const m = (v: number | null) => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const n = (v: number) => v.toLocaleString("pt-BR");
  const grupo = (v: VisaoVinculo) => {
    const ls = vidas?.[v] ?? [], f = fin3?.[v];
    const t = ls.reduce((a, l) => ({ tot: a.tot + l.total, apt: a.apt + l.apt, fat: a.fat + l.enf * (l.vlEnf ?? 0) + l.apt * (l.vlApt ?? 0), id: a.id + l.somaIdTit + l.somaIdDep }), { tot: 0, apt: 0, fat: 0, id: 0 });
    return { ...t, copart: f ? soma(f.copart) : null, rec: f ? soma(f.rec) : null, desp: f ? soma(f.desp) : null };
  };
  const gs = (["titular", "dependente", "todos"] as const).map(grupo), base = gs[2].tot;
  const idade = (s: number, q: number) => q ? (s / q).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " anos" : "—";
  const rp = (a: number | null, b: number | null) => a == null || b == null ? "…" : pct(a, b);
  const indicadores: [string, string[]][] = [
    ["Ticket", gs.map(g => g.tot ? "R$ " + m(g.fat / g.tot) : "—")],
    ["Titularidade", gs.map(g => pct(g.tot, base))],
    ["Apartamento", gs.map(g => pct(g.apt, base))],
    ["Idade Média", gs.map(g => idade(g.id, g.tot))],
    ["Copart. Receita", gs.map(g => rp(g.copart, g.rec))],
    ["Copart. Despesa", gs.map(g => rp(g.copart, g.desp))],
    ["Sinistralidade", gs.map(g => rp(g.desp, g.rec))],
  ];
  const custos = (["titular", "dependente", "todos"] as const).map(v => despesas && exposicao ? custosPerCapita(despesas[v], exposicao[v]) : null);
  const rs = (v: number | null | undefined) => v == null ? "…" : "R$ " + m(v);
  const dicas: Record<string, string> = { "TkM": "Ticket Médio: Ticket × (1 + Copart. Receita)", "TkA-O": "Ticket Assistencial Otimista (despesa por beneficiário limitada ao P99)", "TkA-R": "Ticket Assistencial Realista (despesa por beneficiário limitada a R$ 30 mil no período)", "TkA-P": "Ticket Assistencial Pessimista (custo bruto, todas as despesas)" };
  indicadores.push(["TkM", gs.map(g => !g.tot ? "—" : g.copart == null || g.rec == null ? "…" : rs(g.fat / g.tot * (1 + (g.rec ? g.copart / g.rec : 0))))]);
  indicadores.push(["TkA-O", custos.map(c => rs(c?.tetos[1].perCapita))]);
  indicadores.push(["TkA-R", custos.map(c => rs(c?.tetos[2].perCapita))]);
  indicadores.push(["TkA-P", custos.map(c => rs(c?.bruto))]);
  return (
    <section className="w-full">
      <div className="mb-3 flex flex-wrap items-end gap-3" aria-label="Controles Facchini">
        {seletorVisao}
        <form onSubmit={buscar} className="flex flex-wrap items-end gap-2" aria-label="Período da sinistralidade">
          <label className="facchini-field w-28"><span className="facchini-field-label">De</span><Input aria-label="De" placeholder="MM/AAAA" maxLength={7} value={de} onChange={e => setDe(e.target.value)} className="h-8 w-full text-right" /></label>
          <label className="facchini-field w-28"><span className="facchini-field-label">Até</span><Input aria-label="Até" placeholder="MM/AAAA" maxLength={7} value={ate} onChange={e => setAte(e.target.value)} className="h-8 w-full text-right" /></label>
          <Button type="submit" variant="outline" size="sm" className="h-8" disabled={validando}><Search />Buscar</Button>
        </form>
        <div className="flex flex-wrap items-center gap-3">
          <div className="facchini-field">
          <span className="facchini-field-label">Data das vidas</span>
          <div role="group" aria-label="Data das vidas" className="axis-segmented">
            {([["hoje", "Hoje"], ["periodo", "No Período"]] as const).map(([v, l]) => <Button key={v} type="button" size="sm" variant={modoVidas === v ? "default" : "ghost"} aria-pressed={modoVidas === v} onClick={() => setModoVidas(v)} className="h-8 rounded-none first:rounded-l-md last:rounded-r-md">{l}</Button>)}
          </div>
          </div>
        <div className="facchini-field">
        <span className="facchini-field-label">Vínculo</span>
        <div role="group" aria-label="Visão" className="axis-segmented text-sm">
          {([["titular", "Titular"], ["dependente", "Dependente"], ["todos", "Todos"]] as const).map(([v, l]) => (
            <Button key={v} type="button" size="sm" variant={visao === v ? "default" : "ghost"} aria-pressed={visao === v} onClick={() => setVisao(v)} className="h-8 rounded-none">{l}</Button>
          ))}
        </div>
        </div>
        </div>
      </div>
      {erroFiltro && <p role="alert" className="mb-2 text-sm text-destructive">{erroFiltro}</p>}
      <section aria-label="Vidas e Sinistralidade" className="w-full rounded-md border border-border bg-background">
      <FacchiniGridTitulo titulo="Vidas e Sinistralidade" aberto={abertoVidas} alternar={() => setAbertoVidas(v => !v)} />
      {erro ? <p className="text-sm text-destructive">Não foi possível carregar a carteira: {erro}</p> : !linhas ? <p className="text-sm text-muted-foreground">Carregando…</p> : (
        <table className="w-full table-fixed text-sm">
          <thead className="bg-muted"><tr><th className="px-2 py-0.5 align-bottom leading-tight text-left">Faixa</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Vidas Enfermaria</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Vidas Apartamento</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Titulares</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Dependentes</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Total de Vidas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Valor Unit. Enfermaria</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Valor Unit. Apartamento</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">CPP</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Copart.</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Receitas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Despesas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Saldo</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Sinistralidade</th></tr></thead>
          <tbody>
            {linhas.map((l, i) => <tr key={l.faixa} hidden={!abertoVidas} className="border-t"><td className="px-2 py-0.5 whitespace-nowrap">{l.faixa}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.enf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.apt)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.tit)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.dep)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.total)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(l.vlEnf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(l.vlApt)}</td>{rec ? fin(rec.cpp[i] ?? 0, rec.copart[i] ?? 0, rec.rec[i] ?? 0, rec.desp[i] ?? 0) : <td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={6}>…</td>}</tr>)}
            <tr className="border-t font-semibold bg-muted/50"><td className="px-2 py-0.5 whitespace-nowrap">Total</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.enf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.apt)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.tit)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.dep)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.total)}</td><td /><td />{rec ? fin(soma(rec.cpp), soma(rec.copart), soma(rec.rec), soma(rec.desp)) : <td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={6}>…</td>}</tr>
            <tr className="border-t font-semibold"><td className="px-2 py-0.5 whitespace-nowrap" colSpan={6}>Faturamento (Vidas × Valor por faixa)</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(fatEnf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(fatApt)}</td><td colSpan={6} /></tr>
            <tr className="border-t font-semibold bg-muted/50"><td className="px-2 py-0.5 whitespace-nowrap" colSpan={6}>Faturamento Total (Enfermaria + Apartamento)</td><td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={2}>R$ {m(fatEnf + fatApt)}</td><td colSpan={6} /></tr>
          </tbody>
        </table>
      )}
      </section>
      <section aria-label="Indicadores" className="mt-3 w-full rounded-md border border-border bg-background">
      <FacchiniGridTitulo titulo="Indicadores" aberto={abertoIndicadores} alternar={() => setAbertoIndicadores(v => !v)} />
      {linhas && !erro ? (
          <table className="w-full table-fixed text-sm">
            <thead className="bg-muted"><tr><th className="px-2 py-0.5 text-left">Indicadores</th><th className="px-2 py-0.5 text-right">Titular</th><th className="px-2 py-0.5 text-right">Dependentes</th><th className="px-2 py-0.5 text-right">Carteira</th></tr></thead>
            <tbody>{indicadores.map(([k, vs]) => <tr key={k} hidden={!abertoIndicadores && k !== "Sinistralidade"} className="border-t"><td className="px-2 py-0.5" title={dicas[k]}>{k}</td>{vs.map((v, i) => <td key={i} className="px-2 py-0.5 text-right whitespace-nowrap">{v}</td>)}</tr>)}</tbody>
          </table>
      ) : <p className="p-2 text-sm text-muted-foreground">{erro ? "Indicadores indisponíveis." : "Carregando indicadores…"}</p>}
      </section>
      {!erro && <FacchiniMaioresDespesas linhas={despesas?.[visao] ?? null} visao={visao} periodo={periodo.label} />}
    </section>
  );
}
