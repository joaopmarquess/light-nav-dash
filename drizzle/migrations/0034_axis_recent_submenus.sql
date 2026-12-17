CREATE TABLE public.axis_recent_submenus (user_id uuid PRIMARY KEY, destinations text[] NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT recent_limit CHECK (cardinality(destinations) <= 5));
GRANT SELECT, INSERT, UPDATE ON public.axis_recent_submenus TO authenticated;
GRANT ALL ON public.axis_recent_submenus TO service_role;
ALTER TABLE public.axis_recent_submenus ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own recent submenus" ON public.axis_recent_submenus FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Insert own recent submenus" ON public.axis_recent_submenus FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Update own recent submenus" ON public.axis_recent_submenus FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.axis_record_recent_submenu(p_destination text) RETURNS text[] LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE result text[];
BEGIN
 IF auth.uid() IS NULL OR p_destination IN ('Home', 'Laboratory', 'Configurações') OR length(p_destination) > 200 OR NOT public.axis_can_access(auth.uid(), p_destination) THEN RAISE EXCEPTION 'Submenu não autorizado'; END IF;
 INSERT INTO public.axis_recent_submenus AS r (user_id, destinations) VALUES (auth.uid(), ARRAY[p_destination])
 ON CONFLICT (user_id) DO UPDATE SET destinations = (ARRAY[p_destination] || array_remove(r.destinations, p_destination))[1:5], updated_at = now()
 RETURNING destinations INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.axis_record_recent_submenu(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.axis_record_recent_submenu(text) TO authenticated;
COMMENT ON TABLE public.axis_recent_submenus IS 'Up to five distinct recently accessed submenu destinations, newest first, per signed-in account.';