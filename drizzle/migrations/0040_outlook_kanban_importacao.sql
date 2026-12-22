ALTER TABLE public.outlook_kanban_cartoes
  ADD COLUMN email_id text CHECK (email_id IS NULL OR length(btrim(email_id)) > 0),
  ADD COLUMN pasta_origem text NOT NULL DEFAULT '',
  ADD COLUMN importado_em timestamptz;

CREATE UNIQUE INDEX outlook_kanban_cartoes_email_idx ON public.outlook_kanban_cartoes (criado_por, email_id) WHERE email_id IS NOT NULL;

-- Dados da importação: gravados só pela função de importação (sem usuário conectado) e nunca alterados depois.
CREATE OR REPLACE FUNCTION public.outlook_kanban_cartoes_regras() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.criado_por := OLD.criado_por;
    NEW.criado_em := OLD.criado_em;
    NEW.email_id := OLD.email_id;
    NEW.pasta_origem := OLD.pasta_origem;
    NEW.importado_em := OLD.importado_em;
  ELSIF auth.uid() IS NOT NULL OR NEW.email_id IS NULL THEN
    NEW.email_id := NULL;
    NEW.pasta_origem := '';
    NEW.importado_em := NULL;
  ELSE
    NEW.importado_em := now();
  END IF;
  NEW.atualizado_em := now();
  IF NEW.status = 'concluido' THEN
    NEW.concluido_em := COALESCE(NEW.concluido_em, (now() AT TIME ZONE 'America/Sao_Paulo')::date);
  ELSE
    NEW.concluido_em := NULL;
  END IF;
  RETURN NEW;
END $$;