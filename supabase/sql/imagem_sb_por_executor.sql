CREATE OR REPLACE FUNCTION public.imagem_sb_por_executor(p_de integer, p_ate integer, p_visao text, p_executor text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
 SET work_mem TO '32MB'
AS $function$
WITH eventos AS MATERIALIZED (
 SELECT coalesce(nullif(trim(e.dscrdexe),''),'Não informado') AS executor,
 CASE WHEN p_visao='solicitante' THEN coalesce(nullif(trim(b.dscrdsol),''),'Não informado') ELSE coalesce(nullif(trim(b.dsbusca),''),'Não informado') END AS cidade,
 e.cdamb::text AS codigo,coalesce(nullif(trim(e.dsamb),''),'Não informado') AS descricao,
 coalesce(e.vrevt,0) AS valor,b.beneficiario,b.ide_assist AS beneficiario_importado
 FROM public.assistencial_imagem e LEFT JOIN public.assistencial_imagem_benef b ON e.ide_assist=b.ide_assist AND b.bscmp BETWEEN p_de AND p_ate
 WHERE e.bscmp BETWEEN p_de AND p_ate AND p_visao IN ('cidade','solicitante')
 AND (p_executor IS NULL OR coalesce(nullif(trim(e.dscrdexe),''),'Não informado')=p_executor)
), agregados AS (
 SELECT CASE WHEN grouping(executor)=1 THEN 0 ELSE 1 END AS nivel,executor,NULL::text AS cidade,NULL::text AS codigo,NULL::text AS descricao,sum(valor) AS soma,CASE WHEN count(beneficiario_importado)>0 THEN count(DISTINCT beneficiario) ELSE NULL::bigint END AS beneficiarios
 FROM eventos GROUP BY GROUPING SETS((),(executor))
 UNION ALL
 SELECT CASE WHEN grouping(codigo)=1 THEN 2 ELSE 3 END AS nivel,executor,cidade,codigo,descricao,sum(valor),CASE WHEN count(beneficiario_importado)>0 THEN count(DISTINCT beneficiario) ELSE NULL::bigint END
 FROM eventos WHERE p_executor IS NOT NULL GROUP BY GROUPING SETS((executor,cidade),(executor,cidade,codigo,descricao))
) SELECT coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) FROM agregados a;
$function$;
REVOKE ALL ON FUNCTION public.imagem_sb_por_executor(integer,integer,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.imagem_sb_por_executor(integer,integer,text,text) TO authenticated, service_role;
COMMENT ON FUNCTION public.imagem_sb_por_solicitante(integer,integer,text) IS 'DEPRECATED: replaced by imagem_sb_por_executor';
-- Tempo próprio da consulta: o limite padrão da API falhava quando o banco estava mais lento.
ALTER FUNCTION public.imagem_sb_por_executor(integer,integer,text,text) SET statement_timeout TO '30s';
