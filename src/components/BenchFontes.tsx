import { useState } from "react";
import { ArrowRightLeft, ChevronDown, ChevronRight, Info } from "lucide-react";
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

const SALA_PAINEL = "https://www.ans.gov.br/pentaho/api/repos/:public:Sala%20Externo:Perfil%20do%20Setor.wcdf/generatedContent?userid=penanoprod&password=PRDAUpent001";
// Recortes do painel ao vivo (1150 px de largura): Vidas = Resumo + contratação; Contábil = Receita/Despesa no Ano.
const RECORTES = { vidas: { x: 0, y: 50, w: 1150, h: 445 }, contabil: { x: 583, y: 508, w: 560, h: 362 } } as const;

export function SalaSituacao({ tipo }: { tipo: keyof typeof RECORTES }) {
  const [aberta, setAberta] = useState(true);
  const r = RECORTES[tipo];
  return <div className="rounded-lg border border-border bg-card p-2 shadow-sm">
    <div className="flex items-center gap-2">
      <Button variant="ghost" aria-expanded={aberta} onClick={() => setAberta(a => !a)} className="h-7 gap-1 px-2 text-sm font-semibold">{aberta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}Setor · Sala de Situação ANS</Button>
      <a href={FONTES_BENCH.salaSituacao.url} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground underline">abrir na ANS</a>
    </div>
    {aberta && <div className="mt-1 max-w-full overflow-x-auto"><div className="relative overflow-hidden" style={{ width: r.w, height: r.h }}>
      <iframe title="Sala de Situação ANS" src={SALA_PAINEL} scrolling="no" loading="lazy" className="absolute border-0" style={{ left: -r.x, top: -r.y, width: 1150, height: 2000 }} />
    </div></div>}
  </div>;
}
