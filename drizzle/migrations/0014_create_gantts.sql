CREATE TABLE public.gantts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  acoes jsonb NOT NULL DEFAULT '[]'::jsonb,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gantts_user_idx ON public.gantts (user_id, atualizado_em DESC);
ALTER TABLE public.gantts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gantts TO authenticated;
CREATE POLICY "gantts_select" ON public.gantts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "gantts_insert" ON public.gantts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "gantts_update" ON public.gantts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "gantts_delete" ON public.gantts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));