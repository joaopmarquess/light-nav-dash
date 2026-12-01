import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { consolidarTitulos } from "@/lib/inadimplencia";
import { lerContasReceber, competenciaDe } from "@/lib/contasReceberDados";
import { aberturaCompara, calcularCompara, dataFinalMesCompara, REFERENCIA_SISTEMA, type CalculoCompara } from "@/lib/inadimplenciaCompara";
import { AvisoErroDados } from "@/components/AvisoErroDados";
import { cn } from "@/lib/utils";

const moeda = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const br = (iso: string) => iso.split("-").reverse().join("/");
const ITENS: { k: keyof CalculoCompara; rotulo: string; forte?: boolean }[] = [
  { k: "emitidos", rotulo: "1) Títulos emitidos no mês do parâmetro" },
  { k: "anteriores", rotulo: "2) Títulos em aberto de meses anteriores" },
  { k: "total", rotulo: "3) TOTAL DE TÍTULOS EM ABERTO (ITEM 1 + 2)", forte: true },
  { k: "recebido", rotulo: "4) Recebimento no mês" },
  { k: "saldo", rotulo: "5) SALDO TOTAL NO PERÍODO (ITEM 3 − 4)", forte: true },
  { k: "indice", rotulo: "6) Índice de inadimplência (%)" },
];

export default function FinanceiroInadimplenciaCompara() {
  const [mes, setMes] = useState(REFERENCIA_SISTEMA.data.slice(0, 7));
  const [calc, setCalc] = useState<{ r: CalculoCompara; data: string; desde: string; abertura: ReturnType<typeof aberturaCompara> } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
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

  const mesmaData = calc?.data === REFERENCIA_SISTEMA.data;
  const fmt = (_k: keyof CalculoCompara, v: number | null | undefined) => (v == null ? "—" : moeda(v));
  const linhas = useMemo(() => ITENS, []);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl rounded-lg border bg-card shadow-sm">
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
                <th className="px-5 py-2 text-left font-medium">Item</th>
                <th className="px-5 py-2 text-right font-medium">Sistema · {br(REFERENCIA_SISTEMA.data)} (Crédito)</th>
                <th className="px-5 py-2 text-right font-medium">Cálculo da tabela · {calc ? br(calc.data) : "—"}</th>
                <th className="px-5 py-2 text-right font-medium">Diferença</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(({ k, rotulo, forte }) => {
                const ref = REFERENCIA_SISTEMA[k as keyof typeof REFERENCIA_SISTEMA] as number;
                const v = calc?.r[k] as number | null | undefined;
                const abre = (k === "recebido" || k === "saldo") && !!calc && !carregando;
                const aberto2 = !!abertos[k];
                return (
                  <Fragment key={k}>
                  <tr className={cn("border-b last:border-0", forte && "font-semibold", abre && "cursor-pointer hover:bg-muted/40")} onClick={abre ? () => setAbertos((a) => ({ ...a, [k]: !a[k] })) : undefined}>
                    <td className="px-5 py-2.5">{(k === "recebido" || k === "saldo") ? (
                      <span className="inline-flex items-center gap-1">{aberto2 && abre ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}{rotulo}</span>
                    ) : rotulo}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{moeda(ref)}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{carregando ? <Loader2 className="ml-auto h-4 w-4 animate-spin" /> : fmt(k, v)}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-muted-foreground">{!carregando && mesmaData && v != null ? moeda(v - ref) : "—"}</td>
                  </tr>
                  {abre && aberto2 && calc.abertura[k as "recebido" | "saldo"].map((a) => (
                    <tr key={a.rotulo} className="border-b bg-muted/20 text-[13px]">
                      <td className="py-1.5 pl-12 pr-5">{a.rotulo} <span className="text-xs text-muted-foreground">({a.titulos.toLocaleString("pt-BR")} títulos)</span></td>
                      <td className="px-5 py-1.5 text-right text-muted-foreground">—</td>
                      <td className="px-5 py-1.5 text-right tabular-nums">{moeda(a.valor)}</td>
                      <td className="px-5 py-1.5 text-right text-muted-foreground">—</td>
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
