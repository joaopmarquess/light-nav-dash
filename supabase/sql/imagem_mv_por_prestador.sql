-- Assistencial › Imagem MV: soma de vl_total_pago por nm_prestador, no período e para os procedimentos de imagem enviados pelo app.
-- Executar na base externa (Hostinger) que contém public.view_eassistencial; não instalar no Lovable Cloud.
create or replace function public.imagem_mv_por_prestador(p_de integer, p_ate integer, p_codigos bigint[])
returns table (nome text, soma numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select v.nm_prestador::text, coalesce(sum(v.vl_total_pago), 0)::numeric
  from public.view_eassistencial v
  where v.dt_competencia between p_de and p_ate
    and v.cd_procedimento = any (p_codigos)
  group by v.nm_prestador
  order by 2 desc, 1
$$;
grant execute on function public.imagem_mv_por_prestador(integer, integer, bigint[]) to anon, authenticated;
