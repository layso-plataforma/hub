-- ---------------------------------------------------------------------------
-- 0019_avaliacao_remover_anexo.sql
-- Soft delete de anexo de avaliacao (Lote 3.2, fotos do Do Imovel), via RPC.
--
-- Por que RPC e nao UPDATE direto do cliente: a policy de SELECT de avaliacao_anexos e
-- using (excluido_em is null and app.pertence(organizacao_id)). O PostgreSQL exige que a linha
-- NOVA de um UPDATE continue visivel pela policy de SELECT (nao da para atualizar uma linha para
-- fora da propria visibilidade). Setar excluido_em torna a linha invisivel, entao o UPDATE direto
-- falha com 42501 "new row violates RLS", MESMO sem RETURNING e com o WITH CHECK do UPDATE
-- passando. Comprovado em Postgres descartavel. E por isso, concretamente, que a convencao do
-- projeto e "exclusao so por app.excluir": uma funcao SECURITY DEFINER ignora RLS. Esta faz isso
-- com checagem de permissao propria (app.excluir generico nao tem checagem, por isso nao e exposto).
--
-- Aditiva: uma funcao em app, um wrapper fino em public (PostgREST so ve public), grants.
-- ---------------------------------------------------------------------------

create or replace function app.remover_anexo_avaliacao(p_anexo_id uuid)
returns void
language plpgsql
security definer
set search_path = app, public, pg_catalog
as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid;
  v_avaliacao uuid;
  v_bloqueada timestamptz;
begin
  if v_uid is null then
    raise exception 'Sem usuario autenticado.';
  end if;

  select organizacao_id, avaliacao_id into v_org, v_avaliacao
    from public.avaliacao_anexos
   where id = p_anexo_id and excluido_em is null;
  if v_org is null then
    raise exception 'Anexo inexistente ou ja excluido.';
  end if;

  -- Documento probatorio bloqueado: nao remove anexo de avaliacao ja emitida (espelha
  -- salvar_solicitante e o trigger de bloqueio). Staff da plataforma e a excecao, como no
  -- resto do modelo.
  select bloqueada_em into v_bloqueada from public.avaliacoes where id = v_avaliacao;
  if v_bloqueada is not null and not app.is_staff() then
    raise exception 'Avaliacao concluida e bloqueada. Gere nova versao para alterar.';
  end if;

  -- Autorizacao: vinculo com a org e a mesma permissao de edicao das outras escritas de anexo.
  if not app.pertence(v_org) then
    raise exception 'Sem vinculo com a organizacao.';
  end if;
  if not app.tem_permissao(v_org, 'avaliacao.editar') then
    raise exception 'Sem permissao avaliacao.editar.';
  end if;

  update public.avaliacao_anexos
     set excluido_em    = now(),
         atualizado_por = v_uid,
         atualizado_em  = now()
   where id = p_anexo_id;
end;
$$;

comment on function app.remover_anexo_avaliacao is
  'Soft delete de anexo de avaliacao. Exige avaliacao.editar; bloqueia se a avaliacao estiver '
  'concluida (salvo staff). SECURITY DEFINER porque a policy de SELECT (excluido_em is null) '
  'impede o soft delete por UPDATE direto do cliente (a linha nova sairia da visibilidade).';

-- Wrapper fino em public, exposto pelo PostgREST (que so ve public). Pass-through invoker.
create or replace function public.remover_anexo_avaliacao(p_anexo_id uuid)
returns void
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.remover_anexo_avaliacao(p_anexo_id);
$$;

comment on function public.remover_anexo_avaliacao is
  'Wrapper fino de app.remover_anexo_avaliacao, exposto via PostgREST.';

revoke all on function app.remover_anexo_avaliacao(uuid) from public;
revoke all on function public.remover_anexo_avaliacao(uuid) from public;
grant execute on function app.remover_anexo_avaliacao(uuid) to authenticated;
grant execute on function public.remover_anexo_avaliacao(uuid) to authenticated;
