CREATE TABLE public.axis_usage_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  menu_id text NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.axis_usage_events TO service_role;
ALTER TABLE public.axis_usage_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX axis_usage_events_user_opened_idx ON public.axis_usage_events (user_id, opened_at DESC);
CREATE INDEX axis_usage_events_opened_idx ON public.axis_usage_events (opened_at);

CREATE OR REPLACE FUNCTION public.axis_record_usage(p_menu text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL OR p_menu IS NULL OR length(p_menu) NOT BETWEEN 1 AND 200 OR NOT public.axis_can_access(v_user, p_menu) THEN RETURN; END IF;
  -- Reaberturas da mesma tela em menos de 30 segundos contam uma vez.
  IF EXISTS (SELECT 1 FROM public.axis_usage_events WHERE user_id = v_user AND menu_id = p_menu AND opened_at > now() - interval '30 seconds') THEN RETURN; END IF;
  INSERT INTO public.axis_usage_events (user_id, menu_id) VALUES (v_user, p_menu);
END $$;
REVOKE EXECUTE ON FUNCTION public.axis_record_usage(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.axis_record_usage(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.axis_usage_report(p_de date, p_ate date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.axis_is_admin(auth.uid()) THEN RAISE EXCEPTION 'Acesso restrito ao administrador principal'; END IF;
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de THEN RAISE EXCEPTION 'Período inválido'; END IF;
  WITH ev AS (
    SELECT user_id, menu_id, opened_at, (opened_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia FROM public.axis_usage_events
  ), periodo AS (
    SELECT * FROM ev WHERE dia BETWEEN p_de AND p_ate
  ), telas AS (
    SELECT user_id, menu_id, count(*) AS aberturas, max(opened_at) AS ultima FROM periodo GROUP BY user_id, menu_id
  ), resumo AS (
    SELECT user_id, count(*) AS aberturas, count(DISTINCT dia) AS dias FROM periodo GROUP BY user_id
  ), ultimo AS (
    SELECT user_id, max(opened_at) AS ultimo FROM ev GROUP BY user_id
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'user_id', u.user_id,
    'ultimo_acesso', (SELECT max(x) FROM (VALUES (ul.ultimo), (au.last_sign_in_at)) AS v(x)),
    'dias', coalesce(r.dias, 0),
    'aberturas', coalesce(r.aberturas, 0),
    'telas', coalesce((SELECT jsonb_agg(jsonb_build_object('menu_id', t.menu_id, 'aberturas', t.aberturas, 'ultima', t.ultima) ORDER BY t.aberturas DESC, t.menu_id) FROM telas t WHERE t.user_id = u.user_id), '[]'::jsonb)
  )), '[]'::jsonb) INTO result
  FROM public.axis_access_users u
  LEFT JOIN auth.users au ON au.id = u.user_id
  LEFT JOIN resumo r ON r.user_id = u.user_id
  LEFT JOIN ultimo ul ON ul.user_id = u.user_id;
  RETURN result;
END $$;
REVOKE EXECUTE ON FUNCTION public.axis_usage_report(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.axis_usage_report(date, date) TO authenticated, service_role;