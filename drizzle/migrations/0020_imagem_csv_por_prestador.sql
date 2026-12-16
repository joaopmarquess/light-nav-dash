CREATE FUNCTION public.imagem_csv_por_prestador(p_de integer, p_ate integer)
RETURNS TABLE (dscrdexe text, soma_vrevt numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT a.dscrdexe, COALESCE(SUM(a.vrevt), 0) AS soma_vrevt
  FROM public.assistencial_imagem a
  WHERE a.bscmp BETWEEN p_de AND p_ate
  GROUP BY a.dscrdexe
  ORDER BY 2 DESC, 1
$$;
REVOKE EXECUTE ON FUNCTION public.imagem_csv_por_prestador(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.imagem_csv_por_prestador(integer, integer) TO authenticated, service_role;