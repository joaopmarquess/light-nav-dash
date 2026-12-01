-- Financeiro › Inadimplência: linhas de uma competência num único JSON (instalar na base externa).
-- Substitui ~27 páginas de 1.000 linhas por mês por uma chamada; as regras continuam no app.
create index if not exists financeiro_mv_cr_competencia_idx
  on public.financeiro_mv_contas_receber (dt_competencia);

create or replace function public.financeiro_cr_competencia(p_competencia integer)
returns jsonb
language sql
stable
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'cd_itcon_rec', cd_itcon_rec, 'dt_competencia', dt_competencia,
    'dt_vencimento', dt_vencimento, 'dt_recebimento', dt_recebimento,
    'vl_duplicata', vl_duplicata, 'vl_recebido', vl_recebido,
    'vl_acrescimo', vl_acrescimo, 'vl_desconto', vl_desconto,
    'tp_quitacao', tp_quitacao, 'ds_tip_doc', ds_tip_doc,
    'nm_responsavel_financeiro', nm_responsavel_financeiro, 'nr_cpf_cgc', nr_cpf_cgc,
    'cd_contrato', cd_contrato, 'cd_contrato_interno', cd_contrato_interno
  ) order by cd_itcon_rec, dt_recebimento nulls first, vl_recebido, cd_con_rec), '[]'::jsonb)
  from public.financeiro_mv_contas_receber
  where dt_competencia = p_competencia;
$$;

grant execute on function public.financeiro_cr_competencia(integer) to anon, authenticated;
