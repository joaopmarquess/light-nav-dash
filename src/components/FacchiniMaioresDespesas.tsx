import type { DespesaBeneficiario } from "@/lib/facchini/despesasBeneficiarios";
import type { VisaoVinculo } from "@/lib/facchini/vidasPlano";

const dinheiro = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const taxa = (v: number | null) => v == null ? "—" : `${dinheiro(v)}%`;
const campos = ["internacao", "terapia", "exames", "consultas", "emergencias", "outras", "total"] as const;

export default function FacchiniMaioresDespesas({ linhas, visao, periodo }: { linhas: DespesaBeneficiario[] | null; visao: VisaoVinculo; periodo: string }) {
  const ls = (linhas ?? []).filter(l => visao === "todos" || l.titular === (visao === "titular"));
  const totais = campos.map(c => ls.reduce((s, l) => s + l[c], 0));
  const receitas = ls.reduce((s, l) => s + l.receitas, 0);
  return <section className="mt-4 w-full" aria-label="Maiores despesas">
    <h2 className="mb-2 text-sm font-semibold">Maiores despesas</h2>
    {!linhas ? <p className="text-sm text-muted-foreground">Carregando despesas…</p> : <table className="w-full table-fixed border text-xs">
      <caption className="sr-only">Plano 3008 — despesas por beneficiário de {periodo}, em ordem decrescente</caption>
      <colgroup><col className="w-[11%]" /><col className="w-[16%]" /><col className="w-[8%]" /><col className="w-[4%]" />{campos.map(c => <col key={c} />)}<col className="w-[8%]" /></colgroup>
      <thead className="bg-muted"><tr>{["cd_matricula_alternativa", "Nome beneficiário", "Titular ou Dependente", "Idade", "Desp. Internação", "Terapia", "Exames", "Consultas", "Emergências", "Outras despesas", "Total de despesas", "Sinistralidade"].map((c, i) => <th key={c} className={`px-1 py-1 align-bottom break-words leading-tight ${i < 3 ? "text-left" : "text-right"}`}>{c}</th>)}</tr></thead>
      <tbody>{ls.length === 0 ? <tr><td colSpan={12} className="p-3 text-center text-muted-foreground">Nenhum beneficiário com despesas neste grupo.</td></tr> : ls.map(l => <tr key={l.id} className="border-t hover:bg-muted/50">
        <td className="px-1 py-0.5 break-words">{l.matricula}</td><td className="px-1 py-0.5 break-words">{l.nome}</td><td className="px-1 py-0.5">{l.titular ? "Titular" : "Dependente"}</td><td className="px-1 py-0.5 text-right">{l.idade ?? "—"}</td>
        {campos.map(c => <td key={c} className="px-1 py-0.5 text-right tabular-nums break-words">{dinheiro(l[c])}</td>)}<td className="px-1 py-0.5 text-right tabular-nums break-words">{taxa(l.sinistralidade)}</td>
      </tr>)}</tbody>
      {ls.length > 0 && <tfoot className="border-t bg-muted font-semibold"><tr><td colSpan={4} className="px-1 py-1">Total — {ls.length} beneficiários com despesas</td>{totais.map((v, i) => <td key={campos[i]} className="px-1 py-1 text-right tabular-nums break-words">{dinheiro(v)}</td>)}<td className="px-1 py-1 text-right tabular-nums break-words">{taxa(receitas ? totais[6] / receitas * 100 : null)}</td></tr></tfoot>}
    </table>}
  </section>;
}