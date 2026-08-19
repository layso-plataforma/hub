-- 0014_wrapper_definir_org_ativa.sql
-- Wrapper fino em public para o cliente chamar definir_org_ativa sem expor o schema app.
-- Aditiva. Nao altera nenhuma das 13 migrations anteriores.
--
-- Motivo: o PostgREST so expoe public e graphql_public. Chamar app.definir_org_ativa
-- via .schema('app').rpc retorna PGRST106, schema nao exposto. Expor o schema app inteiro
-- abriria app.excluir, que e security definer sem checagem, a qualquer cliente.
--
-- app.definir_org_ativa continua a fonte unica da validacao de vinculo. O wrapper e pass-through,
-- security invoker: nao carrega privilegio proprio, so repassa a chamada, que o cliente ja podia
-- fazer pelo grant existente em app.definir_org_ativa.
--
-- org_ativa nao ganha wrapper: o cliente le o claim organizacao_ativa direto do JWT.
-- membro_id nao ganha wrapper: nao e chamado pelo cliente.
-- app.excluir nao ganha wrapper: fica chamavel so de contexto confiavel.

create or replace function public.definir_org_ativa(p_organizacao_id uuid)
returns void
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.definir_org_ativa(p_organizacao_id);
$$;

comment on function public.definir_org_ativa is
  'Wrapper fino de app.definir_org_ativa, exposto via PostgREST. A validacao de vinculo fica na funcao de app.';

grant execute on function public.definir_org_ativa(uuid) to authenticated;
