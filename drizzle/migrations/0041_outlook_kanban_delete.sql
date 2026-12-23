GRANT DELETE ON public.outlook_kanban_cartoes TO authenticated;

CREATE POLICY "outlook_kanban_delete" ON public.outlook_kanban_cartoes
  FOR DELETE TO authenticated
  USING (
    criado_por = (select auth.uid())
    AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban'))
  );