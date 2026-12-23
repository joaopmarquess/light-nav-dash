REVOKE ALL ON TABLE public.controladoria_consideracoes FROM anon, authenticated;
GRANT SELECT ON TABLE public.controladoria_consideracoes TO authenticated;
GRANT ALL ON TABLE public.controladoria_consideracoes TO service_role;