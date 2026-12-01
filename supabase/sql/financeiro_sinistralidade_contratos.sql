-- Financeiro › Inadimplência: receita, despesa (seis colunas) e titular de cada contrato interno no período (instalar na base externa).
-- Contrato interno = 10 primeiros dígitos de beneficiarios.cd_mat_alternativa; titular primeiro, senão a menor matrícula alternativa.
create or replace function public.financeiro_sinistralidade_contratos(p_contratos text[], p_de integer, p_ate integer)
returns jsonb
language sql
stable
set search_path = public
as $$
  with c as (select distinct unnest(p_contratos) as ci),
  b as (
    select c.ci, be.cd_matricula, lpad(regexp_replace(be.cd_mat_alternativa, '\D', '', 'g'), 12, '0') as alt,
           coalesce(nullif(trim(be.nm_beneficiario), ''), 'Sem nome') as nome,
           upper(coalesce(be.tp_relacionamento, '')) = 'TITULAR' as titular
    from c join public.beneficiarios be
      on be.cd_mat_alternativa between c.ci || '00' and c.ci || '99'
  ),
  t as (
    select distinct on (ci) ci, cd_matricula, nome from b order by ci, titular desc, alt
  ),
  s as (
    select b.ci,
      sum(coalesce(e.vl_rec_cpp,0) + coalesce(e.vl_rec_copart,0) + coalesce(e.vl_rec_outros,0)) as receita,
      sum(coalesce(e.vl_desp_consulta,0) + coalesce(e.vl_desp_urgencia,0) + coalesce(e.vl_desp_internacao,0)
        + coalesce(e.vl_desp_terapia,0) + coalesce(e.vl_desp_exame,0) + coalesce(e.vl_desp_outros,0)) as despesa
    from b join public.view_eard_mensal e
      on e.cd_matricula = b.cd_matricula and e.dt_competencia between p_de and p_ate
    group by b.ci
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'ci', t.ci, 'matricula', t.cd_matricula, 'nome', t.nome, 'receita', s.receita, 'despesa', s.despesa
  )), '[]'::jsonb)
  from t left join s on s.ci = t.ci;
$$;

grant execute on function public.financeiro_sinistralidade_contratos(text[], integer, integer) to anon, authenticated;
