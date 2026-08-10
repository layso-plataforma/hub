-- rls_fase0.sql
-- Criterio de aceite da Fase 0. Roda no SQL Editor do Supabase ou via psql.
-- Prova que o isolamento por tenant funciona antes de comecar a Fase 1.
--
-- ATENCAO: cria dados de teste. Rodar apenas em projeto de desenvolvimento.
-- O bloco final remove tudo.

begin;

-- ---------------------------------------------------------------------------
-- Preparacao. Dois usuarios, duas organizacoes.
-- ---------------------------------------------------------------------------

do $$
declare
  v_user_a uuid := '00000000-0000-4000-a000-00000000000a';
  v_user_b uuid := '00000000-0000-4000-a000-00000000000b';
  v_org_a  uuid := '00000000-0000-4000-b000-00000000000a';
  v_org_b  uuid := '00000000-0000-4000-b000-00000000000b';
  v_end_a  uuid;
  v_end_b  uuid;
  v_mem_a  uuid;
  v_mem_b  uuid;
  v_papel  uuid;
begin
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
  values
    (v_user_a, 'teste.a@layso.local', '', now(), 'authenticated', 'authenticated'),
    (v_user_b, 'teste.b@layso.local', '', now(), 'authenticated', 'authenticated')
  on conflict (id) do nothing;

  insert into perfis (id, nome_completo, documento, email)
  values
    (v_user_a, 'Teste A', '00000000001', 'teste.a@layso.local'),
    (v_user_b, 'Teste B', '00000000002', 'teste.b@layso.local')
  on conflict (id) do nothing;

  insert into organizacoes (id, tipo, situacao, razao_social, documento, slug)
  values
    (v_org_a, 'imobiliaria', 'ativa', 'Imobiliaria A', '11111111000101', 'imob-a'),
    (v_org_b, 'imobiliaria', 'ativa', 'Imobiliaria B', '22222222000102', 'imob-b')
  on conflict (id) do nothing;

  insert into membros (organizacao_id, perfil_id, situacao)
  values
    (v_org_a, v_user_a, 'ativo'),
    (v_org_b, v_user_b, 'ativo')
  on conflict do nothing;

  select id into v_mem_a from membros where organizacao_id = v_org_a and perfil_id = v_user_a;
  select id into v_mem_b from membros where organizacao_id = v_org_b and perfil_id = v_user_b;

  select id into v_papel from papeis where codigo = 'administrador' and de_sistema;
  insert into membro_papeis (membro_id, papel_id)
  values (v_mem_a, v_papel), (v_mem_b, v_papel)
  on conflict do nothing;

  insert into enderecos (organizacao_id, cidade, uf, logradouro, numero)
  values (v_org_a, 'Macae', 'RJ', 'Rua Um', '100')
  returning id into v_end_a;

  insert into enderecos (organizacao_id, cidade, uf, logradouro, numero)
  values (v_org_b, 'Macae', 'RJ', 'Rua Dois', '200')
  returning id into v_end_b;

  insert into imoveis (organizacao_id, endereco_id, responsavel_membro_id, codigo_interno, tipo)
  values (v_org_a, v_end_a, v_mem_a, 'A-001', 'apartamento');

  insert into imoveis (organizacao_id, endereco_id, responsavel_membro_id, codigo_interno, tipo)
  values (v_org_b, v_end_b, v_mem_b, 'B-001', 'casa');
end $$;

-- ---------------------------------------------------------------------------
-- Simula sessao do usuario A
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

-- TESTE 1. Isolamento de leitura. Esperado: 1 linha, codigo A-001.
select
  case when count(*) = 1 and min(codigo_interno) = 'A-001'
       then 'PASSOU 1. Isolamento de leitura'
       else 'FALHOU 1. Viu ' || count(*) || ' imoveis'
  end as resultado
from imoveis;

-- TESTE 2. Escrita cruzada bloqueada. Esperado: 0 linhas afetadas.
with tentativa as (
  update imoveis set titulo = 'invasao' where codigo_interno = 'B-001' returning 1
)
select
  case when count(*) = 0
       then 'PASSOU 2. Update cruzado bloqueado'
       else 'FALHOU 2. Alterou registro de outro tenant'
  end as resultado
from tentativa;

-- TESTE 3. Leitura de pessoas de outro tenant. Esperado: 0.
select
  case when count(*) = 0
       then 'PASSOU 3. Pessoas isoladas'
       else 'FALHOU 3'
  end as resultado
from pessoas
where organizacao_id = '00000000-0000-4000-b000-00000000000b';

-- TESTE 4. Delete fisico bloqueado por politica. Esperado: 0 linhas.
with tentativa as (
  delete from imoveis where codigo_interno = 'A-001' returning 1
)
select
  case when count(*) = 0
       then 'PASSOU 4. Delete fisico bloqueado'
       else 'FALHOU 4. Delete fisico permitido'
  end as resultado
from tentativa;

-- TESTE 5. Soft delete pela funcao oficial.
do $$
declare v_id uuid;
begin
  select id into v_id from imoveis where codigo_interno = 'A-001';
  perform app.excluir('imoveis', v_id);
end $$;

select
  case when count(*) = 0
       then 'PASSOU 5. Soft delete aplicado e registro sumiu da leitura'
       else 'FALHOU 5'
  end as resultado
from imoveis where codigo_interno = 'A-001';

-- TESTE 6. Funcao de tenant retorna apenas a organizacao do usuario.
select
  case when count(*) = 1
       then 'PASSOU 6. Resolucao de tenant correta'
       else 'FALHOU 6. Retornou ' || count(*) || ' organizacoes'
  end as resultado
from app.organizacoes_do_usuario();

-- TESTE 7. Permissao granular. Administrador deve ter imovel.criar.
select
  case when app.tem_permissao('00000000-0000-4000-b000-00000000000a', 'imovel.criar')
       then 'PASSOU 7. Permissao concedida ao administrador'
       else 'FALHOU 7. Seed de papeis nao aplicado'
  end as resultado;

-- TESTE 8. Permissao inexistente no papel deve retornar falso para outro tenant.
select
  case when not app.tem_permissao('00000000-0000-4000-b000-00000000000b', 'imovel.criar')
       then 'PASSOU 8. Permissao nao vaza entre tenants'
       else 'FALHOU 8'
  end as resultado;

reset role;

-- ---------------------------------------------------------------------------
-- Limpeza
-- ---------------------------------------------------------------------------

rollback;
