import { useState } from "react";
import { CAMPOS_DESPESA_FACCHINI, gruposDespesasFacchini, type DespesaBeneficiario } from "@/lib/facchini/despesasBeneficiarios";
import FacchiniGridTitulo from "./FacchiniGridTitulo";
import type { VisaoVinculo } from "@/lib/facchini/vidasPlano";

const dinheiro = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const taxa = (v: number | null) => v == null ? "—" : `${dinheiro(v)}%`;
const campos = CAMPOS_DESPESA_FACCHINI;

export default function FacchiniMaioresDespesas({ linhas, visao, periodo }: { linhas: DespesaBeneficiario[] | null; visao: VisaoVinculo; periodo: string }) {
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const grupos = gruposDespesasFacchini(linhas ?? [], visao);
  return <section className="mt-3 w-full rounded-md border border-border bg-background" aria-label="Maiores despesas">
    <h2 className="bg-secondary px-2 py-2 text-sm font-semibold text-secondary-foreground">Maiores despesas</h2>
    {!linhas ? <p className="p-2 text-sm text-muted-foreground">Carregando despesas…</p> : <table className="w-full table-fixed text-xs">
      <caption className="sr-only">Plano 3008 — despesas por beneficiário de {periodo}, em ordem decrescente</caption>
      <colgroup><col className="w-[11%]" /><col className="w-[16%]" /><col className="w-[8%]" /><col className="w-[4%]" />{campos.map(c => <col key={c} />)}<col className="w-[8%]" /></colgroup>
      <thead className="bg-muted"><tr>{["cd_matricula_alternativa", "Nome beneficiário", "Titular ou Dependente", "Idade", "Desp. Internação", "Terapia", "Exames", "Consultas", "Emergências", "Outras despesas", "Total de despesas", "Sinistralidade"].map((c, i) => <th key={c} className={`px-1 py-1 align-bottom break-words leading-tight ${i < 3 ? "text-left" : "text-right"}`}>{c}</th>)}</tr></thead>
      {grupos.map(g => <tbody key={g.nome}>
        <tr className="border-t bg-muted/50 font-semibold"><td colSpan={4} className="px-1 py-0.5"><FacchiniGridTitulo titulo={g.nome} aberto={abertos[g.nome] ?? false} alternar={() => setAbertos(a => ({ ...a, [g.nome]: !a[g.nome] }))} /><span className="px-2 text-xs font-normal">{g.linhas.length} beneficiários</span></td>{g.totais.map((v, i) => <td key={campos[i]} className="px-1 py-1 text-right tabular-nums break-words">{dinheiro(v)}</td>)}<td className="px-1 py-1 text-right tabular-nums break-words">{taxa(g.sinistralidade)}</td></tr>
        {g.linhas.map(l => <tr key={l.id} hidden={!abertos[g.nome]} className="border-t hover:bg-muted/50">
        <td className="px-1 py-0.5 break-words">{l.matricula}</td><td className="px-1 py-0.5 break-words">{l.nome}</td><td className="px-1 py-0.5">{l.titular ? "Titular" : "Dependente"}</td><td className="px-1 py-0.5 text-right">{l.idade ?? "—"}</td>
        {campos.map(c => <td key={c} className="px-1 py-0.5 text-right tabular-nums break-words">{dinheiro(l[c])}</td>)}<td className="px-1 py-0.5 text-right tabular-nums break-words">{taxa(l.sinistralidade)}</td>
      </tr>)}
      </tbody>)}

    </table>}
  </section>;
}