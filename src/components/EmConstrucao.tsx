import { Construction } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export const AVISO_CONSTRUCAO = "Esta aplicação está em desenvolvimento e pode apresentar inconsistências temporárias";
/** Telas/menus/visões em construção (ids do menu ou chaves de visão). */
export const EM_CONSTRUCAO = new Set(["Teste X", "Control · Balanço", "Control · Governança", "Relatório · Controladoria", "Financeiro", "Financeiro · Inadimplência", "Financeiro · Inadimplência Compara", "Financeiro · Fundos ANS", "Bench Contábil · Balanço", "Assistencial · Imagem Compara"]);
/** Único ícone "em construção" do AXIS: sempre com o mesmo aviso no tooltip. */
export function EmConstrucao({ id, iconClassName = "h-3 w-3" }: { id?: string | null; iconClassName?: string }) {
  if (!id || !EM_CONSTRUCAO.has(id)) return null;
  return <Tooltip><TooltipTrigger asChild><span role="img" title={AVISO_CONSTRUCAO} aria-label={AVISO_CONSTRUCAO} className="inline-flex shrink-0 cursor-help opacity-60"><Construction className={iconClassName} /></span></TooltipTrigger><TooltipContent className="max-w-xs text-xs font-normal">{AVISO_CONSTRUCAO}</TooltipContent></Tooltip>;
}
