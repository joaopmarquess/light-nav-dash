import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { consolidarTitulos } from "@/lib/inadimplencia";
import { lerContasReceber, competenciaDe } from "@/lib/contasReceberDados";
import { aberturaCompara, calcularCompara, dataFinalMesCompara, REFERENCIA_SISTEMA , type CalculoCompara } from "@/lib/inadimplenciaCompara";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { cn } from "@/lib/utils";

const moeda = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const br = (iso: string) => iso.split("-").reverse().join("/");

export default function FinanceiroInadimplenciaCompara() {
  const [mes, setMes] = useState(REFERENCIA_SISTEMA.data.slice(0, 7));
  const [calc, setCalc] = useState<{ r: CalculoCompara; data: string; desde: string; abertura: ReturnType<typeof aberturaCompara> } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [aberto2, setAberto2] = useState(false);
  const [erro, setErro] = useState<unknown>(null);

  const calcular = useCallback(async () => {
    setCarregando(true); setErro(null);
    try {
      const data = dataFinalMesCompara(mes);
      const ate = data.slice(0, 4) + data.slice(5, 7);
      const desde = competenciaDe(data, -24);
      const ts = consolidarTitulos(await lerContasReceber(desde < "201801" ? "201801" : desde, ate));
      setCalc({ r: calcularCompara(ts, data), data, desde, abertura: aberturaCompara(ts, data) });
    } catch (e) { setErro(e); } finally { setCarregando(false); }
  }, [mes]);
  useEffect(() => { void calcular(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const grade = useMemo(() => {
    const a = calc?.abertura;
    const mes = { pagos: a?.recebido[0].valor ?? 0, naoPagos: a?.saldo[0].valor ?? 0 };
    const ant = { pagos: a?.recebido[1].valor ?? 0, naoPagos: a?.saldo[1].valor ?? 0 };
    const l = (rotulo: string, sistema: number, p: { pagos: number; naoPagos: number }, forte = false) => ({ rotulo, sistema, forte, ...p, emitidos: p.pagos + p.naoPagos });
    return [
      l("1) Mês da Competência", REFERENCIA_SISTEMA.emitidos, mes),
      l("2) Meses anteriores à Competência", REFERENCIA_SISTEMA.anteriores, ant),
      l("3) Total", REFERENCIA_SISTEMA.total, { pagos: mes.pagos + ant.pagos, naoPagos: mes.naoPagos + ant.naoPagos }, true),
    ];
  }, [calc]);
  const pct = (base: number, v: number) => (base > 0 ? `${((v / base) * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "—");

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-6xl rounded-lg border bg-card shadow-sm">
        <div className="border-b px-5 py-3">
          <h2 className="text-lg font-semibold">Financeiro · Inadimplência Compara</h2>
        </div>
        <div className="flex flex-wrap items-end gap-4 border-b px-5 py-3 text-sm">
          <label className="flex flex-col gap-1"><span className="text-xs text-muted-foreground">Mês a comparar</span>
            <Input type="month" min="2018-01" value={mes} onChange={(e) => setMes(e.target.value)} className="h-8 w-44" disabled={carregando} /></label>
          <Button size="sm" onClick={() => void calcular()} disabled={carregando || !mes}>
            {carregando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Calculator className="mr-1 h-4 w-4" />}Calcular
          </Button>
        </div>
        {erro ? <div className="p-5"><AvisoErroDados erro={erro} onTentar={() => void calcular()} /></div> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">INDICADOR</th>
                <th className="px-4 py-2 text-right font-medium">SISTEMA BENSAÚDE · {br(REFERENCIA_SISTEMA.data)}</th>
                <th className="px-4 py-2 text-right font-medium">Emitidos</th>
                <th className="px-4 py-2 text-right font-medium">Pagos</th>
                <th className="px-4 py-2 text-right font-medium">Não Pagos</th>
                <th className="px-4 py-2 text-right font-medium">Taxa de Sucesso</th>
                <th className="px-4 py-2 text-right font-medium">Inadimplência</th>
              </tr>
            </thead>
            <tbody>
              {grade.map((l, i) => {
                const abre = i === 1 && !!calc && !carregando;
                const celulas = (emitidos: number, pagos: number, naoPagos: number) => (<>
                  <td className="px-4 py-2.5 text-right tabular-nums">{moeda(emitidos)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{moeda(pagos)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{moeda(naoPagos)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{pct(emitidos, pagos)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{pct(emitidos, naoPagos)}</td>
                </>);
                return (
                <Fragment key={l.rotulo}>
                <tr className={cn("border-b last:border-0", l.forte && "font-semibold", abre && "cursor-pointer hover:bg-muted/40")} onClick={abre ? () => setAberto2((a) => !a) : undefined}>
                  <td className="px-4 py-2.5">{i === 1 ? <span className="inline-flex items-center gap-1">{aberto2 && abre ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}{l.rotulo}</span> : l.rotulo}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{moeda(l.sistema)}</td>
                  {carregando || !calc ? <td colSpan={5} className="px-4 py-2.5">{carregando && <Loader2 className="ml-auto h-4 w-4 animate-spin" />}</td> : celulas(l.emitidos, l.pagos, l.naoPagos)}
                </tr>
                {abre && aberto2 && calc.abertura.competencias.map((c) => (
                  <tr key={c.competencia} className="border-b bg-muted/20 text-[13px]">
                    <td className="py-1.5 pl-12 pr-4">{c.competencia.slice(4)}/{c.competencia.slice(0, 4)} <span className="text-xs text-muted-foreground">({c.titulos.toLocaleString("pt-BR")} títulos)</span></td>
                    <td className="px-4 py-1.5 text-right text-muted-foreground">—</td>
                    {celulas(c.pagos + c.naoPagos, c.pagos, c.naoPagos)}
                  </tr>
                ))}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="border-t px-5 py-2 text-xs text-muted-foreground">
          {calc && `Atrasados considerados desde a competência ${calc.desde.slice(4)}/${calc.desde.slice(0, 4)}. `}
        </p>
      </div>
    </div>
  );
}
