import { useAxisAccess } from "@/hooks/useAxisAccess";
import { podeVerFontes } from "@/lib/axisAccess";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fontesDaTela } from "@/lib/fontesDados";

/** Mesmo indicador de fontes do Bench, para as demais telas: tabelas `public`, arquivos e links usados pela tela. */
export default function FontesDados({ id }: { id: string }) {
  const grupos = fontesDaTela(id);
  const { access } = useAxisAccess();
  if (!grupos.length || !podeVerFontes(access)) return null;
  return <Popover>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 rounded-full text-muted-foreground" aria-label="Fontes dos dados" title="Fontes dos dados"><Info className="h-4 w-4" /></Button></PopoverTrigger>
    <PopoverContent align="start" className="max-h-[70vh] w-96 max-w-[calc(100vw-2rem)] overflow-auto p-3 text-sm font-normal">
      <p className="mb-2 font-semibold">Fontes dos dados</p>
      <div className="space-y-3">{grupos.map(g => <div key={g.origem}>
        <p className="mb-1 text-xs font-medium text-muted-foreground">{g.origem}</p>
        <ul className="space-y-1.5">{g.fontes.map(f => <li key={f.nome}>
          {f.url ? <a href={f.url} target="_blank" rel="noreferrer" className="break-all text-primary underline">{f.nome}</a> : <span className="break-all font-mono text-xs text-foreground">{f.nome}</span>}
          <span className="block text-xs text-muted-foreground">{f.rotulo}</span>
        </li>)}</ul>
      </div>)}</div>
    </PopoverContent>
  </Popover>;
}
