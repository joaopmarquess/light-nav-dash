import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { homeSubmenus } from "@/lib/homeNavigation";

let writes = Promise.resolve();
export function useRecentSubmenus(active?: string, allowed = true) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ["axis-recent-submenus", user?.id];
  const query = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: async () => {
    const { data, error } = await supabase.from("axis_recent_submenus").select("destinations").eq("user_id", user!.id).maybeSingle();
    if (error) throw error;
    return data?.destinations ?? [];
  } });
  const last = useRef<string>();
  useEffect(() => {
    const visit = `${user?.id}:${active}`;
    if (!user || !allowed || !active || last.current === visit || !homeSubmenus().some(s => s.destination === active)) return;
    last.current = visit;
    writes = writes.catch(() => {}).then(async () => {
      const { error } = await supabase.rpc("axis_record_recent_submenu", { p_destination: active });
      if (error) { console.error("Não foi possível atualizar Recente", error.message); return; }
      await client.invalidateQueries({ queryKey: ["axis-recent-submenus", user.id] });
    });
  }, [user?.id, active, allowed, client]);
  // Returning to Home permits recording the same submenu on the next visit.
  useEffect(() => { if (active === "Home") last.current = undefined; }, [active]);
  return query;
}
