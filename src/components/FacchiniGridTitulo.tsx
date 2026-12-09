import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FacchiniGridTitulo({ titulo, aberto, alternar }: { titulo: string; aberto: boolean; alternar: () => void }) {
  const Icone = aberto ? ChevronUp : ChevronDown;
  return <h3 className="flex items-center gap-1 bg-secondary px-2 py-1 text-sm font-semibold text-secondary-foreground">
    {titulo}<Button type="button" variant="ghost" size="icon" className="h-6 w-6" aria-expanded={aberto} aria-label={`${aberto ? "Recolher" : "Expandir"} ${titulo}`} title={`${aberto ? "Recolher" : "Expandir"} ${titulo}`} onClick={alternar}><Icone className="h-4 w-4" /></Button>
  </h3>;
}