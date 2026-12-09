import { useEffect, useState } from "react";
import { carregarVidasPlano, carregarReceitasPlano, type LinhaVidasFaixa, type VisaoVinculo } from "@/lib/facchini/vidasPlano";

const PLANO = "3008";
export default function FacchiniVidasPlano() {
  const hoje = new Date().toISOString().slice(0, 10);
  const [visao, setVisao] = useState<VisaoVinculo>("todos");
  const [vidas, setVidas] = useState<Record<VisaoVinculo, LinhaVidasFaixa[]> | null>(null);
  const [fin3, setFin3] = useState<Record<VisaoVinculo, { cpp: number[]; copart: number[]; rec: number[]; desp: number[] }> | null>(null);
  const linhas = vidas?.[visao] ?? null, rec = fin3?.[visao] ?? null;
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    carregarVidasPlano(PLANO, hoje, c.signal).then(setVidas).catch(e => { if (!c.signal.aborted) setErro(String(e?.message ?? e)); });
    carregarReceitasPlano(Number(PLANO), 202510, 202609, c.signal).then(setFin3).catch(e => { if (!c.signal.aborted) setErro(String(e?.message ?? e)); });
    return () => c.abort();
  }, [hoje]);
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
  ];
  return () => c.abort();
  }, [hoje]);
  const tot = (linhas ?? []).reduce((a, l) => ({ enf: a.enf + l.enf, apt: a.apt + l.apt, tit: a.tit + l.tit, dep: a.dep + l.dep, total: a.total + l.total }), { enf: 0, apt: 0, tit: 0, dep: 0, total: 0 });
  const fatEnf = (linhas ?? []).reduce((a, l) => a + l.enf * (l.vlEnf ?? 0), 0);
  const fatApt = (linhas ?? []).reduce((a, l) => a + l.apt * (l.vlApt ?? 0), 0);
  const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
  const pct = (d: number, r: number) => r ? (d / r * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%" : "—";
  const fin = (cp: number, co: number, r: number, d: number) => <><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(cp)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(co)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(r)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(d)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(r - d)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{pct(d, r)}</td></>;
  const m = (v: number | null) => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const n = (v: number) => v.toLocaleString("pt-BR");
  const somaIdT = (linhas ?? []).reduce((a, l) => a + l.somaIdTit, 0), somaIdD = (linhas ?? []).reduce((a, l) => a + l.somaIdDep, 0);
  const idade = (s: number, q: number) => q ? (s / q).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " anos" : "—";
  const indicadores: [string, string][] = [
    ["Taxa de Apartamento (Vidas Apartamento / Enfermaria)", pct(tot.apt, tot.enf)],
    ["Taxa de Dependência (Dependentes / Titulares)", pct(tot.dep, tot.tit)],
    ["Ticket Médio Enfermaria", tot.enf ? "R$ " + m(fatEnf / tot.enf) : "—"],
    ["Ticket Médio Apartamento", tot.apt ? "R$ " + m(fatApt / tot.apt) : "—"],
    ["Idade Média Titular", idade(somaIdT, tot.tit)],
    ["Idade Média Dependente", idade(somaIdD, tot.dep)],
    ["Idade Média Geral", idade(somaIdT + somaIdD, tot.tit + tot.dep)],
    ["% Coparticipação sobre Despesa", rec ? pct(soma(rec.copart), soma(rec.desp)) : "…"],
    ["% Coparticipação sobre Receita", rec ? pct(soma(rec.copart), soma(rec.rec)) : "…"],
  ];
  return (
    <section className="w-full">
      <div className="mb-2 flex justify-end">
        <div role="group" aria-label="Visão" className="inline-flex overflow-hidden rounded-md border text-sm">
          {([["titular", "Titular"], ["dependente", "Dependente"], ["todos", "Todos"]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={visao === v} onClick={() => setVisao(v)} className={`px-3 py-1 ${visao === v ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{l}</button>
          ))}
        </div>
      </div>
      {erro ? <p className="text-sm text-destructive">Não foi possível carregar a carteira: {erro}</p> : !linhas ? <p className="text-sm text-muted-foreground">Carregando…</p> : (
        <table className="w-full table-fixed border text-sm">
          <thead className="bg-muted"><tr><th className="px-2 py-0.5 align-bottom leading-tight text-left">Faixa</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Vidas Enfermaria</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Vidas Apartamento</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Titulares</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Dependentes</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Total de Vidas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Valor Unit. Enfermaria</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Valor Unit. Apartamento</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">CPP</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Copart.</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Receitas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Despesas</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Saldo</th><th className="px-2 py-0.5 align-bottom leading-tight text-right">Sinistralidade</th></tr></thead>
          <tbody>
            {linhas.map((l, i) => <tr key={l.faixa} className="border-t"><td className="px-2 py-0.5 whitespace-nowrap">{l.faixa}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.enf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.apt)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.tit)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.dep)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(l.total)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(l.vlEnf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(l.vlApt)}</td>{rec ? fin(rec.cpp[i] ?? 0, rec.copart[i] ?? 0, rec.rec[i] ?? 0, rec.desp[i] ?? 0) : <td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={6}>…</td>}</tr>)}
            <tr className="border-t font-semibold bg-muted/50"><td className="px-2 py-0.5 whitespace-nowrap">Total</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.enf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.apt)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.tit)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.dep)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{n(tot.total)}</td><td /><td />{rec ? fin(soma(rec.cpp), soma(rec.copart), soma(rec.rec), soma(rec.desp)) : <td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={6}>…</td>}</tr>
            <tr className="border-t font-semibold"><td className="px-2 py-0.5 whitespace-nowrap" colSpan={6}>Faturamento (Vidas × Valor por faixa)</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(fatEnf)}</td><td className="px-2 py-0.5 whitespace-nowrap text-right">{m(fatApt)}</td><td colSpan={6} /></tr>
            <tr className="border-t font-semibold bg-muted/50"><td className="px-2 py-0.5 whitespace-nowrap" colSpan={6}>Faturamento Total (Enfermaria + Apartamento)</td><td className="px-2 py-0.5 whitespace-nowrap text-right" colSpan={2}>R$ {m(fatEnf + fatApt)}</td><td colSpan={6} /></tr>
          </tbody>
        </table>
      )}
      {linhas && !erro && (
        <div className="mt-4 rounded-md border">
          <table className="w-full table-fixed text-sm">
            <thead className="bg-muted"><tr><th className="px-2 py-0.5 text-left">Indicadores</th><th className="px-2 py-0.5 text-right">Titular</th><th className="px-2 py-0.5 text-right">Dependentes</th><th className="px-2 py-0.5 text-right">Carteira</th></tr></thead>
            <tbody>{indicadores.map(([k, vs]) => <tr key={k} className="border-t"><td className="px-2 py-0.5">{k}</td>{vs.map((v, i) => <td key={i} className="px-2 py-0.5 text-right whitespace-nowrap">{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
