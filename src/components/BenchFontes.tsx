import { useAxisAccess } from "@/hooks/useAxisAccess";
import { podeVerFontes } from "@/lib/axisAccess";
import { ArrowRightLeft, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type FonteBench = { rotulo: string; url: string };

export const FONTES_BENCH = {
  vidasMensal: { rotulo: "Beneficiários mensais (desde 05/2021)", url: "https://dadosabertos.ans.gov.br/FTP/PDA/informacoes_consolidadas_de_beneficiarios-024/" },
  vidasTrimestral: { rotulo: "Beneficiários trimestrais (desde 06/2011)", url: "https://dadosabertos.ans.gov.br/FTP/Base_de_dados/Microdados/dados_dbc/beneficiarios/operadoras/" },
  contabil: { rotulo: "Demonstrações contábeis trimestrais", url: "https://dadosabertos.ans.gov.br/FTP/PDA/demonstracoes_contabeis/" },
  cadop: { rotulo: "Cadastro de operadoras ativas", url: "https://dadosabertos.ans.gov.br/FTP/PDA/operadoras_de_plano_de_saude_ativas/Relatorio_cadop.csv" },
  salaSituacao: { rotulo: "Sala de Situação (ANS)", url: "https://www.ans.gov.br/images/stories/Materiais_para_pesquisa/Perfil_setor/sala-de-situacao.html" },
} satisfies Record<string, FonteBench>;

export default function BenchFontes({ fontes }: { fontes: FonteBench[] }) {
  const { access } = useAxisAccess();
  if (!podeVerFontes(access)) return null;
  return <Popover>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground" aria-label="Fontes dos dados" title="Fontes dos dados"><Info className="h-4 w-4" /></Button></PopoverTrigger>
    <PopoverContent className="w-96 max-w-[calc(100vw-2rem)] p-3 text-sm">
      <p className="mb-2 font-semibold">Fontes · ANS</p>
      <ul className="space-y-2">{fontes.map(f => <li key={f.url}><span className="block text-muted-foreground">{f.rotulo}</span><a href={f.url} target="_blank" rel="noreferrer" className="break-all text-primary underline">{f.url}</a></li>)}</ul>
    </PopoverContent>
  </Popover>;
}

const OUTRO = { contabil: { id: "Carteira · Bench Vidas", rotulo: "Ir para Bench Vidas" }, vidas: { id: "Control · Bench C", rotulo: "Ir para Bench Contábil" } } as const;

export function BenchAtalho({ de }: { de: keyof typeof OUTRO }) {
  const o = OUTRO[de];
  return <Button variant="ghost" size="sm" className="h-7 gap-1 rounded-full px-2 text-xs text-muted-foreground" title={o.rotulo} onClick={() => window.dispatchEvent(new CustomEvent("axis-abrir", { detail: o.id }))}><ArrowRightLeft className="h-3.5 w-3.5" />{de === "contabil" ? "Vidas" : "Contábil"}</Button>;
}
