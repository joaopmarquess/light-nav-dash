import { supabase } from "@/integrations/supabase/client";
import { dataBrKanban } from "@/lib/outlookKanban";

export type FavoritoKanban = {
  id: string; titulo: string; prazo: string | null; concluido_em: string | null; status: string; link_email?: string | null;
};

/** Pendentes mostram o prazo; concluídos, a conclusão efetivamente registrada. */
export function dataFavoritoKanban(c: FavoritoKanban): string {
  if (c.status === "concluido" && c.concluido_em) return `Concluído em ${dataBrKanban(c.concluido_em)}`;
  return c.prazo ? `Prazo de conclusão: ${dataBrKanban(c.prazo)}` : "Prazo de conclusão: não informado";
}

export async function carregarFavoritosKanban(usuario: string): Promise<FavoritoKanban[]> {
  const todos: FavoritoKanban[] = [];
  for (;;) {
    const { data, error } = await supabase.from("outlook_kanban_cartoes")
      .select("id,titulo,prazo,concluido_em,status,link_email").eq("criado_por", usuario).eq("favorito", true)
      .order("prazo", { nullsFirst: false }).order("id").range(todos.length, todos.length + 999);
    if (error) throw error;
    if (!data?.length) return todos;
    todos.push(...data);
  }
}