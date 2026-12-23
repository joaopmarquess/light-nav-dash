CREATE TABLE public.controladoria_consideracoes (
 user_id uuid NOT NULL, ano integer NOT NULL CHECK (ano BETWEEN 2000 AND 2100), tipo text NOT NULL CHECK (tipo IN ('Mensal','Trimestral')), referencia integer NOT NULL,
 capitulo text NOT NULL CHECK (capitulo IN ('orcamento','carteira','faturamento','assistencial','outras','comercial','provisoes','administrativas','analises')),
 texto text NOT NULL DEFAULT '' CHECK (length(texto)<=20000), revisado_em timestamptz, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id,ano,tipo,referencia,capitulo), CHECK ((tipo='Mensal' AND referencia BETWEEN 1 AND 12) OR (tipo='Trimestral' AND referencia BETWEEN 1 AND 4)), CHECK (revisado_em IS NULL OR length(btrim(texto))>0)
);
GRANT SELECT ON public.controladoria_consideracoes TO authenticated;
GRANT ALL ON public.controladoria_consideracoes TO service_role;
ALTER TABLE public.controladoria_consideracoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consideracoes individuais do Relatorio" ON public.controladoria_consideracoes FOR SELECT TO authenticated USING (user_id=auth.uid() AND public.axis_can_access(auth.uid(),'Relatório · Controladoria'));
CREATE FUNCTION public.controladoria_salvar_consideracao(p_ano integer,p_tipo text,p_referencia integer,p_capitulo text,p_texto text,p_revisar boolean,p_versao timestamptz DEFAULT NULL)
RETURNS public.controladoria_consideracoes LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE anterior public.controladoria_consideracoes; resultado public.controladoria_consideracoes;
BEGIN
 IF auth.uid() IS NULL OR NOT public.axis_can_access(auth.uid(),'Relatório · Controladoria') THEN RAISE EXCEPTION 'Acesso ao Relatório não autorizado'; END IF;
 IF p_texto IS NULL OR length(p_texto)>20000 OR p_revisar IS NULL OR (p_revisar AND length(btrim(p_texto))=0) THEN RAISE EXCEPTION 'Informe as considerações antes de revisar (máximo de 20.000 caracteres)'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(concat_ws('|',auth.uid(),p_ano,p_tipo,p_referencia,p_capitulo),0));
 SELECT * INTO anterior FROM public.controladoria_consideracoes WHERE user_id=auth.uid() AND ano=p_ano AND tipo=p_tipo AND referencia=p_referencia AND capitulo=p_capitulo;
 IF anterior.updated_at IS DISTINCT FROM p_versao THEN RAISE EXCEPTION 'Estas considerações foram alteradas em outra aba. Recarregue os textos antes de salvar.'; END IF;
 INSERT INTO public.controladoria_consideracoes(user_id,ano,tipo,referencia,capitulo,texto,revisado_em,updated_at)
 VALUES(auth.uid(),p_ano,p_tipo,p_referencia,p_capitulo,p_texto,CASE WHEN p_revisar THEN clock_timestamp() ELSE NULL END,clock_timestamp())
 ON CONFLICT (user_id,ano,tipo,referencia,capitulo) DO UPDATE SET texto=EXCLUDED.texto,revisado_em=EXCLUDED.revisado_em,updated_at=EXCLUDED.updated_at RETURNING * INTO resultado;
 RETURN resultado;
END $$;
REVOKE ALL ON FUNCTION public.controladoria_salvar_consideracao(integer,text,integer,text,text,boolean,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.controladoria_salvar_consideracao(integer,text,integer,text,text,boolean,timestamptz) TO authenticated,service_role;