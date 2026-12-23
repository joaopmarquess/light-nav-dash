LOCK TABLE public.outlook_kanban_cartoes IN ACCESS EXCLUSIVE MODE;
ALTER TABLE public.outlook_kanban_cartoes DROP CONSTRAINT outlook_kanban_cartoes_status_check;
ALTER TABLE public.outlook_kanban_cartoes ADD CONSTRAINT outlook_kanban_cartoes_status_check CHECK (status IN ('ideia', 'a_fazer', 'em_andamento', 'concluido'));