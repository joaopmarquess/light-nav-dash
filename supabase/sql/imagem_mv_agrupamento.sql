-- Executar somente na Hostinger (public.view_eassistencial), sem substituir a função do grid atual.
-- Cidade de beneficiário não existe nesta view; não usar cidade do plano ou do executor no lugar.
-- Conta nomes distintos, equivalente ao nmcli do anexo; homônimos contam uma vez.
CREATE OR REPLACE FUNCTION public.imagem_mv_agrupamento(p_de integer, p_ate integer, p_codigos bigint[])
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 WITH eventos AS (
  SELECT coalesce(nullif(trim(v.nm_prestador::text),''),'Não informado') AS executor,
   v.cd_procedimento::text AS codigo, coalesce(nullif(trim(v.ds_procedimento::text),''),'Não informado') AS descricao,
   coalesce(v.vl_total_pago,0) AS valor, nullif(trim(v.nm_beneficiario::text),'') AS beneficiario
  FROM public.view_eassistencial v WHERE v.dt_competencia BETWEEN p_de AND p_ate AND v.cd_procedimento = ANY(p_codigos)
 ), agregados AS (
  SELECT CASE WHEN grouping(executor)=1 THEN 0 WHEN grouping(codigo)=1 THEN 1 ELSE 3 END AS nivel,
   executor, codigo, descricao, sum(valor) AS soma, count(DISTINCT beneficiario) AS beneficiarios
  FROM eventos GROUP BY GROUPING SETS ((),(executor),(executor,codigo,descricao))
 ) SELECT coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) FROM agregados a
$$;
GRANT EXECUTE ON FUNCTION public.imagem_mv_agrupamento(integer,integer,bigint[]) TO anon, authenticated;
