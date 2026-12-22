DROP POLICY "outlook_kanban_select" ON public.outlook_kanban_cartoes;
DROP POLICY "outlook_kanban_insert" ON public.outlook_kanban_cartoes;
DROP POLICY "outlook_kanban_update" ON public.outlook_kanban_cartoes;

CREATE POLICY "outlook_kanban_select" ON public.outlook_kanban_cartoes FOR SELECT TO authenticated
  USING (criado_por = (select auth.uid()) AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));
CREATE POLICY "outlook_kanban_insert" ON public.outlook_kanban_cartoes FOR INSERT TO authenticated
  WITH CHECK (criado_por = (select auth.uid()) AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));
CREATE POLICY "outlook_kanban_update" ON public.outlook_kanban_cartoes FOR UPDATE TO authenticated
  USING (criado_por = (select auth.uid()) AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')))
  WITH CHECK (criado_por = (select auth.uid()) AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));

DROP INDEX public.outlook_kanban_cartoes_ordem_idx;
CREATE INDEX outlook_kanban_cartoes_dono_idx ON public.outlook_kanban_cartoes (criado_por, criado_em, id);