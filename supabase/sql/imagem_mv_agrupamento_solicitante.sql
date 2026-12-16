-- Executar somente na Hostinger; não instalar no Lovable Cloud.
-- Complementa a imagem_mv_agrupamento_v3 sem alterá-la: Cidade continua na v3.
-- Executor -> Solicitante (nm_prestador_solicitante) -> Procedimento.
-- Não faz junções; preserva todos os eventos, valores negativos e matrículas distintas.
-- p_executor nulo devolve total e executores; preenchido inclui níveis 2 e 3.
CREATE OR REPLACE FUNCTION public.imagem_mv_agrupamento_solicitante(
 p_de integer, p_ate integer, p_codigos bigint[], p_executor text DEFAULT NULL
)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 WITH eventos AS MATERIALIZED (
  SELECT coalesce(nullif(trim(v.nm_prestador::text),''),'Não informado') AS executor,
   coalesce(nullif(trim(v.nm_prestador_solicitante::text),''),'Não informado') AS cidade,
   v.cd_procedimento::text AS codigo,
   coalesce(nullif(trim(v.ds_procedimento::text),''),'Não informado') AS descricao,
   coalesce(v.vl_total_pago,0) AS valor, v.cd_matricula AS beneficiario
  FROM public.view_eassistencial v
  WHERE v.dt_competencia BETWEEN p_de AND p_ate AND v.cd_procedimento = ANY(p_codigos)
   AND (p_executor IS NULL OR coalesce(nullif(trim(v.nm_prestador::text),''),'Não informado') = p_executor)
 ), agregados AS (
  SELECT CASE WHEN grouping(executor)=1 THEN 0 ELSE 1 END AS nivel,
   executor, NULL::text AS cidade, NULL::text AS codigo, NULL::text AS descricao,
   sum(valor) AS soma, count(DISTINCT beneficiario) AS beneficiarios
  FROM eventos GROUP BY GROUPING SETS ((),(executor))
  UNION ALL
  SELECT CASE WHEN grouping(codigo)=1 THEN 2 ELSE 3 END AS nivel,
   executor, cidade, codigo, descricao, sum(valor), count(DISTINCT beneficiario)
  FROM eventos WHERE p_executor IS NOT NULL
  GROUP BY GROUPING SETS ((executor,cidade),(executor,cidade,codigo,descricao))
 ) SELECT coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) FROM agregados a
$$;
GRANT EXECUTE ON FUNCTION public.imagem_mv_agrupamento_solicitante(integer,integer,bigint[],text) TO anon, authenticated;
NOTIFY pgrst, 'reload schema';