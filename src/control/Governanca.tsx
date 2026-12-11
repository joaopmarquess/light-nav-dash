import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { hostinger } from "@/lib/hostingerClient";
import { fetchAll, loadMesesDemonstracoes } from "./dreHostinger";
import { CONTAS_GOV, calcularGov, formatarIndicador, periodosGov, type SaldoGov } from "./governanca";

const FONTE = "demonstracoes_contabeis_oracle_mv";
const anoAtual = new Date().getUTCFullYear();
async function carregar(ano: number) {
  const [linhas, meses]: [SaldoGov[], number[]] = await Promise.all([
    fetchAll(FONTE, q => q.select("cd_conta_contabil,nr_ano,nr_mes,vl_saldo_final").in("nr_ano", [ano - 1, ano]).in("cd_conta_contabil", Object.values(CONTAS_GOV)).order("nr_ano").order("nr_mes").order("cd_conta_contabil").order("vl_saldo_final")),
    ano === anoAtual ? loadMesesDemonstracoes(ano) : Promise.resolve(Array.from({ length: 12 }, (_, i) => i + 1)),
  ]);
  const comDados = Math.max(0, ...linhas.filter(l => Number(l.nr_ano) === ano).map(l => Number(l.nr_mes)));
  return { linhas, ultimo: Math.min(meses.length, comDados) };
}

/** Vidas ativas no último dia de cada mês (regra "Ativos em": soma de carteira_trial_geo). */
async function carregarVidas(ano: number, ultimo: number) {
  const datas = [ano - 1, ano].flatMap(a => Array.from({ length: ultimo }, (_, i) => ({ a, m: i + 1, d: new Date(Date.UTC(a, i + 1, 0)).toISOString().slice(0, 10) })));
  const vidas = new Map<string, number>();
  await Promise.all(datas.map(async x => {
    const { data, error } = await hostinger.rpc("carteira_trial_geo", { p_data: x.d });
    if (error) throw new Error(error.message);
    const n = (Array.isArray(data) ? data : []).reduce((t: number, r: any) => t + Number(r.ativos ?? 0), 0);
    if (n > 0) vidas.set(`${x.a}-${x.m}`, n);
  }));
  return vidas;
}

export default function Governanca() {
  const [ano, setAno] = useState(anoAtual);
  const [visao, setVisao] = useState<"Mensal" | "Trimestral">("Mensal");
  const q = useQuery({ queryKey: ["governanca-rn518", ano], queryFn: () => carregar(ano), staleTime: 10 * 60 * 1000 });
  const vidas = useQuery({ queryKey: ["governanca-vidas", ano, q.data?.ultimo], queryFn: () => carregarVidas(ano, q.data!.ultimo), enabled: !!q.data?.ultimo, staleTime: 30 * 60 * 1000 });
  const periodos = useMemo(() => q.data ? periodosGov(ano, q.data.ultimo, visao) : [], [q.data, ano, visao]);
  const grade = useMemo(() => q.data ? calcularGov(q.data.linhas, periodos, vidas.data) : [], [q.data, periodos, vidas.data]);
  return <div className="flex h-full flex-col gap-4 overflow-auto p-4">
    <div className="flex flex-wrap items-center gap-3">
      <div><h2 className="text-lg font-semibold">Indicadores Econômico-Financeiros · RN 518</h2><p className="text-xs text-muted-foreground">Bensaúde · balancete MV · somente meses fechados na contabilidade</p></div>
      <div className="ml-auto flex flex-wrap gap-2">
        <Select value={String(ano)} onValueChange={v => setAno(Number(v))}><SelectTrigger className="w-28" aria-label="Ano"><SelectValue /></SelectTrigger>
          <SelectContent>{Array.from({ length: anoAtual - 2012 }, (_, i) => anoAtual - i).map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent></Select>
        <div className="axis-segmented" role="group" aria-label="Visão dos indicadores">
          {(["Mensal", "Trimestral"] as const).map(v => <Button key={v} size="sm" variant={visao === v ? "default" : "outline"} aria-pressed={visao === v} onClick={() => setVisao(v)}>{v}</Button>)}
        </div>
      </div>
    </div>
    {q.isLoading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando balancete…</div>}
    {q.error && <div role="alert" className="flex items-center gap-3 border-l-4 border-destructive bg-muted p-4 text-sm"><span className="flex-1">Não foi possível carregar os indicadores. {q.error instanceof Error ? q.error.message : String(q.error)}</span><Button variant="outline" size="sm" onClick={() => q.refetch()}><RefreshCw className="mr-2 h-4 w-4" />Tentar de novo</Button></div>}
    {q.data && !periodos.length && <p className="text-sm text-muted-foreground">Nenhum mês fechado em {ano}.</p>}
    {q.data && !!periodos.length && <div className="overflow-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-primary text-primary-foreground"><tr><th className="px-3 py-2 text-left">Indicador</th>{periodos.map(p => <th key={p.id} className="whitespace-nowrap px-3 py-2 text-right">{p.rotulo}</th>)}</tr></thead>
        <tbody>{grade.map(({ ind, valores }) => <tr key={ind.sigla} className={`border-b ${ind.pendente ? "text-muted-foreground" : ""}`}>
          <td className="px-3 py-2"><div className="font-semibold">{ind.sigla} <span className="font-normal">· {ind.nome}</span></div><div className="text-xs text-muted-foreground">{ind.formula}</div></td>
          {valores.map((v, i) => <td key={periodos[i].id} title={v && v.numerador !== null ? `${v.numerador.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ÷ ${v.denominador?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) ?? "-"}` : undefined}
            className={`whitespace-nowrap px-3 py-2 text-right tabular-nums ${i === valores.length - 1 ? "bg-muted/50 font-semibold" : ""}`}>{ind.pendente ?? (ind.sigla === "IVC" && vidas.isLoading ? "Carregando vidas…" : ind.sigla === "IVC" && vidas.error ? "Vidas indisponíveis" : formatarIndicador(v?.valor, ind.tipo, ind.unidade))}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    <p className="text-xs text-muted-foreground">Resultados vêm acumulados no ano na base; o valor do mês ou trimestre é a diferença entre os acumulados. Contas patrimoniais usam o saldo no fim do período. Passe o mouse sobre um valor para ver a conta.</p>
  </div>;
}
