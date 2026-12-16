CREATE FUNCTION public.imagem_agrupamento(p_fonte text, p_de integer, p_ate integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE resultado jsonb;
BEGIN
 IF p_fonte NOT IN ('sb','hipo') OR p_fonte IS NULL OR p_de IS NULL OR p_ate IS NULL OR p_de > p_ate THEN RAISE EXCEPTION 'Fonte ou período inválido'; END IF;
 WITH eventos AS (
 SELECT coalesce(nullif(trim(dscrdexe),''),'Não informado') AS executor, cdamb::text AS codigo, coalesce(nullif(trim(dsamb),''),'Não informado') AS descricao, coalesce(vrevt,0) AS valor FROM public.assistencial_imagem WHERE p_fonte='sb' AND bscmp BETWEEN p_de AND p_ate
 UNION ALL
 SELECT coalesce(nullif(trim(dscrd),''),'Não informado'), cdamb::text, coalesce(nullif(trim(dsamb),''),'Não informado'), coalesce(valor,0) FROM public.assistencial_imagem_hipo WHERE p_fonte='hipo' AND comp BETWEEN p_de AND p_ate
 ), agregados AS (
 SELECT CASE WHEN grouping(executor)=1 THEN 0 WHEN grouping(codigo)=1 THEN 1 ELSE 3 END AS nivel, executor, codigo, descricao, sum(valor) AS soma, NULL::bigint AS beneficiarios FROM eventos GROUP BY GROUPING SETS ((), (executor), (executor,codigo,descricao))
 ) SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) INTO resultado FROM agregados a;
 RETURN resultado;
END $$;
REVOKE ALL ON FUNCTION public.imagem_agrupamento(text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.imagem_agrupamento(text,integer,integer) TO authenticated, service_role;