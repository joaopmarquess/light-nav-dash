CREATE TABLE public.fundos_ans_fundos (
  codigo text PRIMARY KEY,
  banco text NOT NULL,
  descricao text NOT NULL,
  fantasia text NOT NULL,
  ordem integer NOT NULL UNIQUE
);
CREATE TABLE public.fundos_ans_extratos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  caminho text NOT NULL,
  sha256 text NOT NULL UNIQUE,
  banco text,
  inicio date,
  fim date,
  lido jsonb NOT NULL,
  importado_por uuid NOT NULL DEFAULT auth.uid(),
  importado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fundos_ans_extratos_importado_idx ON public.fundos_ans_extratos (importado_em);
CREATE TABLE public.fundos_ans_relatorios (
  versao integer PRIMARY KEY,
  nome text NOT NULL,
  gerado_em timestamptz NOT NULL DEFAULT now(),
  usuario uuid NOT NULL DEFAULT auth.uid(),
  usuario_email text,
  periodo_inicio date,
  periodo_fim date,
  arquivos jsonb NOT NULL,
  criterios jsonb NOT NULL,
  resultados jsonb NOT NULL
);
CREATE TABLE public.fundos_ans_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now(),
  usuario uuid NOT NULL DEFAULT auth.uid(),
  evento text NOT NULL,
  detalhe jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX fundos_ans_auditoria_criado_idx ON public.fundos_ans_auditoria (criado_em DESC);

GRANT SELECT ON public.fundos_ans_fundos TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.fundos_ans_extratos TO authenticated;
GRANT SELECT, INSERT ON public.fundos_ans_relatorios TO authenticated;
GRANT SELECT, INSERT ON public.fundos_ans_auditoria TO authenticated;
GRANT ALL ON public.fundos_ans_fundos, public.fundos_ans_extratos, public.fundos_ans_relatorios, public.fundos_ans_auditoria TO service_role;

ALTER TABLE public.fundos_ans_fundos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundos_ans_extratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundos_ans_relatorios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundos_ans_auditoria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fundos_ans_fundos_select" ON public.fundos_ans_fundos FOR SELECT TO authenticated USING (public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_extratos_select" ON public.fundos_ans_extratos FOR SELECT TO authenticated USING (public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_extratos_insert" ON public.fundos_ans_extratos FOR INSERT TO authenticated WITH CHECK (importado_por = (select auth.uid()) AND public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_extratos_delete" ON public.fundos_ans_extratos FOR DELETE TO authenticated USING (public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_relatorios_select" ON public.fundos_ans_relatorios FOR SELECT TO authenticated USING (public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_relatorios_insert" ON public.fundos_ans_relatorios FOR INSERT TO authenticated WITH CHECK (usuario = (select auth.uid()) AND public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_auditoria_select" ON public.fundos_ans_auditoria FOR SELECT TO authenticated USING (public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_auditoria_insert" ON public.fundos_ans_auditoria FOR INSERT TO authenticated WITH CHECK (usuario = (select auth.uid()) AND public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));

CREATE POLICY "fundos_ans_pdf_select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'fundos-ans' AND public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));
CREATE POLICY "fundos_ans_pdf_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fundos-ans' AND public.axis_can_access((select auth.uid()), 'Financeiro · Fundos ANS'));

INSERT INTO public.fundos_ans_fundos (codigo, banco, descricao, fantasia, ordem) VALUES
  ('7', 'Santander', 'ANS Santander', 'Santander ANS #1', 1),
  ('806', 'Santander', 'RF Crédito Privado', 'Santander ANS #2', 2),
  ('807', 'XP', 'ANS FIRF CP', 'Banco XP ANS', 3);