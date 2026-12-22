CREATE TABLE public.outlook_kanban_cartoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL CHECK (length(btrim(titulo)) > 0),
  descricao text NOT NULL DEFAULT '',
  remetente text NOT NULL DEFAULT '',
  assunto text NOT NULL DEFAULT '',
  recebido_em date,
  responsavel text NOT NULL DEFAULT '',
  prazo date,
  prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta')),
  status text NOT NULL DEFAULT 'a_fazer' CHECK (status IN ('a_fazer','em_andamento','aguardando_terceiros','concluido')),
  link_email text CHECK (link_email IS NULL OR link_email ~* '^https?://'),
  concluido_em date,
  criado_por uuid NOT NULL DEFAULT auth.uid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outlook_kanban_cartoes_ordem_idx ON public.outlook_kanban_cartoes (criado_em, id);

GRANT SELECT, INSERT, UPDATE ON public.outlook_kanban_cartoes TO authenticated;
GRANT ALL ON public.outlook_kanban_cartoes TO service_role;
ALTER TABLE public.outlook_kanban_cartoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "outlook_kanban_select" ON public.outlook_kanban_cartoes FOR SELECT TO authenticated
  USING ((select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));
CREATE POLICY "outlook_kanban_insert" ON public.outlook_kanban_cartoes FOR INSERT TO authenticated
  WITH CHECK (criado_por = (select auth.uid()) AND (select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));
CREATE POLICY "outlook_kanban_update" ON public.outlook_kanban_cartoes FOR UPDATE TO authenticated
  USING ((select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')))
  WITH CHECK ((select public.axis_can_access((select auth.uid()), 'Outlook Control · Kanban')));

-- Data de conclusão: registrada ao entrar em Concluído (dia de Brasília) e apagada ao sair.
CREATE FUNCTION public.outlook_kanban_cartoes_regras() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.criado_por := OLD.criado_por;
    NEW.criado_em := OLD.criado_em;
  END IF;
  NEW.atualizado_em := now();
  IF NEW.status = 'concluido' THEN
    NEW.concluido_em := COALESCE(NEW.concluido_em, (now() AT TIME ZONE 'America/Sao_Paulo')::date);
  ELSE
    NEW.concluido_em := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER outlook_kanban_cartoes_regras BEFORE INSERT OR UPDATE ON public.outlook_kanban_cartoes
  FOR EACH ROW EXECUTE FUNCTION public.outlook_kanban_cartoes_regras();