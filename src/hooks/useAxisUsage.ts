import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Registra cada tela aberta pelo usuário (controle de utilização); falhas não afetam a navegação. */
export function useAxisUsage(active?: string, allowed = true) {
  const { user } = useAuth();
  const last = useRef<string>();
  useEffect(() => {
    const visit = `${user?.id}:${active}`;
    if (!user || !allowed || !active || active.startsWith("__") || last.current === visit) return;
    last.current = visit;
    void supabase.rpc("axis_record_usage", { p_menu: active }).then(({ error }) => { if (error) console.error("Não foi possível registrar a utilização", error.message); });
  }, [user?.id, active, allowed]);
}
