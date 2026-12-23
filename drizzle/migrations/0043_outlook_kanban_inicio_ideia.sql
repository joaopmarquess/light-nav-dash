ALTER TABLE public.outlook_kanban_cartoes ALTER COLUMN status SET DEFAULT 'ideia';
CREATE FUNCTION public.outlook_kanban_cartao_inicial() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.status := 'ideia';
  NEW.concluido_em := NULL;
  RETURN NEW;
END $$;
CREATE TRIGGER outlook_kanban_cartoes_inicial BEFORE INSERT ON public.outlook_kanban_cartoes FOR EACH ROW EXECUTE FUNCTION public.outlook_kanban_cartao_inicial();