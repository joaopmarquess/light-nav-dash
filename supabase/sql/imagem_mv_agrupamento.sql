-- Executar somente na Hostinger. Substitui a imagem_mv_agrupamento_v2 na tela Imagem (a v2 pode ser removida depois).
-- Cidade do beneficiário: view_eassistencial.cd_matricula -> beneficiarios.cd_matricula -> beneficiarios.cd_cidade (código IBGE)
-- -> municipios_ibge.cod_ibge_municipio (UF-NOME). Sem nome no cadastro de municípios, mostra "IBGE <código>"; nunca usa a cidade do plano ou do executor.
-- Conta matrículas distintas: homônimos não são consolidados; nulos não contam como vida.
-- p_executor nulo devolve só total e executores; com executor devolve também cidades e procedimentos dele.
CREATE OR REPLACE FUNCTION public.imagem_mv_agrupamento_v3(p_de integer, p_ate integer, p_codigos bigint[], p_executor text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 WITH benef AS (
  SELECT DISTINCT ON (b.cd_matricula) b.cd_matricula, b.cd_cidade FROM public.beneficiarios b ORDER BY b.cd_matricula
 ), munic AS (
  SELECT DISTINCT ON (m.cod_ibge_municipio) m.cod_ibge_municipio, m.nm_sigla_uf, m.nm_municipio FROM public.municipios_ibge m ORDER BY m.cod_ibge_municipio
 ), eventos AS MATERIALIZED (
  SELECT coalesce(nullif(trim(v.nm_prestador::text),''),'Não informado') AS executor,
   CASE WHEN m.cod_ibge_municipio IS NOT NULL THEN upper(trim(m.nm_sigla_uf::text)) || '-' || upper(trim(m.nm_municipio::text))
        WHEN b.cd_cidade IS NOT NULL AND b.cd_cidade > 0 THEN 'IBGE ' || b.cd_cidade::text
        ELSE 'Não informado' END AS cidade,
   v.cd_procedimento::text AS codigo, coalesce(nullif(trim(v.ds_procedimento::text),''),'Não informado') AS descricao,
   coalesce(v.vl_total_pago,0) AS valor, v.cd_matricula AS beneficiario
  FROM public.view_eassistencial v
  LEFT JOIN benef b ON b.cd_matricula = v.cd_matricula
  LEFT JOIN munic m ON m.cod_ibge_municipio = b.cd_cidade
  WHERE v.dt_competencia BETWEEN p_de AND p_ate AND v.cd_procedimento = ANY(p_codigos)
   AND (p_executor IS NULL OR coalesce(nullif(trim(v.nm_prestador::text),''),'Não informado') = p_executor)
 ), agregados AS (
  SELECT CASE WHEN grouping(executor)=1 THEN 0 ELSE 1 END AS nivel, executor, NULL::text AS cidade, NULL::text AS codigo, NULL::text AS descricao,
   sum(valor) AS soma, count(DISTINCT beneficiario) AS beneficiarios
  FROM eventos GROUP BY GROUPING SETS ((),(executor))
  UNION ALL
  SELECT CASE WHEN grouping(codigo)=1 THEN 2 ELSE 3 END AS nivel, executor, cidade, codigo, descricao,
   sum(valor), count(DISTINCT beneficiario)
  FROM eventos WHERE p_executor IS NOT NULL GROUP BY GROUPING SETS ((executor,cidade),(executor,cidade,codigo,descricao))
 ) SELECT coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) FROM agregados a
$$;
GRANT EXECUTE ON FUNCTION public.imagem_mv_agrupamento_v3(integer,integer,bigint[],text) TO anon, authenticated;
