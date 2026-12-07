import { useMemo, useState } from "react";
import { ArrowLeft, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Switch } from "./ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { filtrarBeneficiariosEstudoApb, PLANOS_ESTUDO_APB, type BeneficiarioAtivoEstudoApb, type mensalidadesEstudoApb } from "@/lib/estudoApb";

type Props = { beneficiarios: BeneficiarioAtivoEstudoApb[]; mensalidades: ReturnType<typeof mensalidadesEstudoApb>; refCarteira: string; referencia: string; onVoltar: () => void };
const data = (v: string | null) => v ? v.slice(0, 10).split("-").reverse().join("/") : "—";
const moeda = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function EstudoApbBeneficiarios({ beneficiarios, mensalidades, refCarteira, referencia, onVoltar }: Props) {
  const [plano, setPlano] = useState("todos");
  const [busca, setBusca] = useState("");
  const [somenteSemMensalidade, setSomenteSemMensalidade] = useState(true);
  const linhas = useMemo(() => filtrarBeneficiariosEstudoApb(beneficiarios, mensalidades.positivas, plano, busca, somenteSemMensalidade), [beneficiarios, mensalidades.positivas, plano, busca, somenteSemMensalidade]);
  return <div className="flex h-full min-h-0 flex-col gap-3">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div><h2 className="flex items-center gap-2 text-xl font-semibold"><Users className="h-5 w-5 text-primary" />Beneficiários ativos por plano</h2><p className="mt-1 text-xs text-muted-foreground">Ativos em {data(refCarteira)} · Mensalidade: {referencia}</p></div>
      <Button variant="ghost" size="sm" onClick={onVoltar}><ArrowLeft className="mr-2 h-4 w-4" />Voltar ao resumo</Button>
    </header>
    <div className="flex shrink-0 flex-wrap items-end gap-3 border-y border-border py-3">
      <div className="w-36 space-y-1"><label className="text-xs text-muted-foreground" htmlFor="apb-plano">Plano</label><Select value={plano} onValueChange={setPlano}><SelectTrigger id="apb-plano" aria-label="Plano"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem>{PLANOS_ESTUDO_APB.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></div>
      <div className="min-w-48 flex-1 space-y-1"><label className="text-xs text-muted-foreground" htmlFor="apb-busca">Beneficiário, CPF ou matrícula</label><Input id="apb-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Pesquisar" /></div>
      <label className="flex min-h-10 items-center gap-2 text-sm"><Switch checked={somenteSemMensalidade} onCheckedChange={setSomenteSemMensalidade} aria-label="Somente sem mensalidade positiva" />Somente sem mensalidade positiva</label>
    </div>
    <p role="status" className="shrink-0 text-sm text-muted-foreground">{linhas.length.toLocaleString("pt-BR")} matrículas · {beneficiarios.length.toLocaleString("pt-BR")} ativos no total</p>
    <div className="min-h-0 flex-1 overflow-auto [scrollbar-gutter:stable]">
      <table aria-label="Beneficiários ativos por plano" className="w-full min-w-max text-sm">
        <thead className="sticky top-0 z-10 bg-background text-xs text-muted-foreground"><tr>{["Plano", "Beneficiário", "CPF", "Matrícula MV", "Matrícula antiga", "Vigência", "Cancelamento", "Reativação", "R$ Mensalidade"].map(h => <th key={h} className="border-b border-border px-3 py-2 text-left last:text-right">{h}</th>)}</tr></thead>
        <tbody>{linhas.map(r => <tr key={r.matriculaAntiga} className="border-b border-border hover:bg-muted/50"><td className="px-3 py-2 font-semibold">{r.plano}</td><td className="max-w-96 whitespace-normal px-3 py-2">{r.nome}</td><td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.cpf ? r.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : "—"}</td><td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.matricula}</td><td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.matriculaAntiga}</td><td className="whitespace-nowrap px-3 py-2">{data(r.vigencia)}</td><td className="whitespace-nowrap px-3 py-2">{data(r.cancelamento)}</td><td className="whitespace-nowrap px-3 py-2">{data(r.reativacao)}</td><td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{moeda(mensalidades.valores[r.matriculaAntiga] ?? 0)}</td></tr>)}{linhas.length === 0 && <tr><td colSpan={9} className="py-8 text-center text-muted-foreground">Nenhum beneficiário encontrado.</td></tr>}</tbody>
      </table>
    </div>
  </div>;
}