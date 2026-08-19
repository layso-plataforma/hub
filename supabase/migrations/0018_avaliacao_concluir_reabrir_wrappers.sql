-- ---------------------------------------------------------------------------
-- 0018_avaliacao_concluir_reabrir_wrappers.sql
-- Wrappers finos em public de app.concluir_avaliacao e app.reabrir_avaliacao,
-- expostos pelo PostgREST (que so ve public), mesmo padrao da 0016 (Solicitante).
-- Pass-through invoker: toda a validacao (permissao, completude, bloqueio) fica
-- nas funcoes de app; o wrapper so existe para o supabase.rpc do cliente achar
-- a funcao em public. Aditiva: nao altera nada, so cria dois wrappers.
-- ---------------------------------------------------------------------------

create or replace function public.concluir_avaliacao(p_avaliacao_id uuid)
returns void
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.concluir_avaliacao(p_avaliacao_id);
$$;

comment on function public.concluir_avaliacao is
  'Wrapper fino de app.concluir_avaliacao, exposto via PostgREST.';

grant execute on function public.concluir_avaliacao(uuid) to authenticated;

create or replace function public.reabrir_avaliacao(p_avaliacao_id uuid)
returns void
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.reabrir_avaliacao(p_avaliacao_id);
$$;

comment on function public.reabrir_avaliacao is
  'Wrapper fino de app.reabrir_avaliacao, exposto via PostgREST.';

grant execute on function public.reabrir_avaliacao(uuid) to authenticated;
