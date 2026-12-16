CREATE TABLE public.assistencial_imagem_hipo (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  comp integer NOT NULL,
  regiao text,
  cdcrdexe bigint,
  dscrd text,
  local text,
  cdamb bigint,
  dsamb text,
  qtd numeric,
  valor numeric
);
COMMENT ON TABLE public.assistencial_imagem_hipo IS 'Aba "imagem" da planilha de procedimentos de imagem Rio Preto/Região enviada em 16/12/2026; alimenta Assistencial › Imagem Hipo.';
CREATE INDEX assistencial_imagem_hipo_comp_idx ON public.assistencial_imagem_hipo (comp);
GRANT SELECT ON public.assistencial_imagem_hipo TO authenticated;
GRANT ALL ON public.assistencial_imagem_hipo TO service_role;
ALTER TABLE public.assistencial_imagem_hipo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Imagem Hipo: leitura por quem tem o menu" ON public.assistencial_imagem_hipo FOR SELECT TO authenticated
  USING ((SELECT public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem Hipo')));

CREATE FUNCTION public.imagem_hipo_por_prestador(p_de integer, p_ate integer)
RETURNS TABLE (nome text, soma numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT h.dscrd, COALESCE(SUM(h.valor), 0)
  FROM public.assistencial_imagem_hipo h
  WHERE h.comp BETWEEN p_de AND p_ate
  GROUP BY h.dscrd
  ORDER BY 2 DESC, 1
$$;
REVOKE EXECUTE ON FUNCTION public.imagem_hipo_por_prestador(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.imagem_hipo_por_prestador(integer, integer) TO authenticated, service_role;