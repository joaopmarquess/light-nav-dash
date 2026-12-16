CREATE TABLE public.assistencial_imagem_benef (
  ide_assist bigint PRIMARY KEY,
  bscmp integer NOT NULL,
  beneficiario uuid,
  dsbusca text
);
COMMENT ON TABLE public.assistencial_imagem_benef IS 'Cidade do beneficiário (dsbusca) e identificação anônima (md5 do nmcli) de cada evento de assistencial_imagem, importadas de assistencial.xlsx; o nome não é guardado.';
CREATE INDEX assistencial_imagem_benef_bscmp_idx ON public.assistencial_imagem_benef (bscmp, ide_assist);
GRANT SELECT ON public.assistencial_imagem_benef TO authenticated;
GRANT ALL ON public.assistencial_imagem_benef TO service_role;
ALTER TABLE public.assistencial_imagem_benef ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Imagem: leitura por quem tem o menu" ON public.assistencial_imagem_benef FOR SELECT TO authenticated
  USING ((SELECT (public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem CSV') OR public.axis_can_access((SELECT auth.uid()), 'Assistencial · Imagem Compara'))));

CREATE OR REPLACE FUNCTION public.imagem_agrupamento(p_fonte text, p_de integer, p_ate integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE resultado jsonb;
BEGIN
 IF p_fonte NOT IN ('sb','hipo') OR p_fonte IS NULL OR p_de IS NULL OR p_ate IS NULL OR p_de > p_ate THEN RAISE EXCEPTION 'Fonte ou período inválido'; END IF;
 IF p_fonte = 'hipo' THEN
  WITH eventos AS (
   SELECT coalesce(nullif(trim(dscrd),''),'Não informado') AS executor, cdamb::text AS codigo, coalesce(nullif(trim(dsamb),''),'Não informado') AS descricao, coalesce(valor,0) AS valor FROM public.assistencial_imagem_hipo WHERE comp BETWEEN p_de AND p_ate
  ), agregados AS (
   SELECT CASE WHEN grouping(executor)=1 THEN 0 WHEN grouping(codigo)=1 THEN 1 ELSE 3 END AS nivel, executor, NULL::text AS cidade, codigo, descricao, sum(valor) AS soma, NULL::bigint AS beneficiarios FROM eventos GROUP BY GROUPING SETS ((), (executor), (executor,codigo,descricao))
  ) SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) INTO resultado FROM agregados a;
  RETURN resultado;
 END IF;
 -- Sem a carga de beneficiários do período, mantém o agrupamento sem cidade em vez de inventar valores.
 IF NOT EXISTS (SELECT 1 FROM public.assistencial_imagem_benef WHERE bscmp BETWEEN p_de AND p_ate) THEN
  WITH eventos AS (
   SELECT coalesce(nullif(trim(dscrdexe),''),'Não informado') AS executor, cdamb::text AS codigo, coalesce(nullif(trim(dsamb),''),'Não informado') AS descricao, coalesce(vrevt,0) AS valor FROM public.assistencial_imagem WHERE bscmp BETWEEN p_de AND p_ate
  ), agregados AS (
   SELECT CASE WHEN grouping(executor)=1 THEN 0 WHEN grouping(codigo)=1 THEN 1 ELSE 3 END AS nivel, executor, NULL::text AS cidade, codigo, descricao, sum(valor) AS soma, NULL::bigint AS beneficiarios FROM eventos GROUP BY GROUPING SETS ((), (executor), (executor,codigo,descricao))
  ) SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) INTO resultado FROM agregados a;
  RETURN resultado;
 END IF;
 WITH eventos AS (
  SELECT coalesce(nullif(trim(e.dscrdexe),''),'Não informado') AS executor,
         coalesce(nullif(trim(b.dsbusca),''),'Não informado') AS cidade,
         e.cdamb::text AS codigo, coalesce(nullif(trim(e.dsamb),''),'Não informado') AS descricao,
         coalesce(e.vrevt,0) AS valor, b.beneficiario
  FROM public.assistencial_imagem e
  LEFT JOIN public.assistencial_imagem_benef b ON b.ide_assist = e.ide_assist AND b.bscmp BETWEEN p_de AND p_ate
  WHERE e.bscmp BETWEEN p_de AND p_ate
 ), agregados AS (
  SELECT CASE WHEN grouping(executor)=1 THEN 0 WHEN grouping(cidade)=1 THEN 1 WHEN grouping(codigo)=1 THEN 2 ELSE 3 END AS nivel,
         executor, cidade, codigo, descricao, sum(valor) AS soma, count(DISTINCT beneficiario) AS beneficiarios
  FROM eventos GROUP BY GROUPING SETS ((), (executor), (executor,cidade), (executor,cidade,codigo,descricao))
 ) SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) INTO resultado FROM agregados a;
 RETURN resultado;
END $function$;