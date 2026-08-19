-- seed_organizacao_inicial.sql
-- Template do primeiro registro real: perfil, organizacao Layso, membro e papel.
-- Preencher as variaveis no topo e rodar no SQL Editor do Supabase.
--
-- Pre-requisito: criar o usuario antes em Authentication, Add user, com email e senha.
-- Este script NAO cria o usuario de auth. Ele localiza pelo email.
--
-- Idempotente. Pode rodar mais de uma vez sem duplicar.
-- Nao versionar este arquivo com dado real preenchido. Versiona so o template.

do $$
declare
  -- ============================ PREENCHER ============================
  v_email            text := 'SEU_EMAIL_AQUI';       -- email exato do usuario criado em auth.users
  v_nome_completo    text := 'SEU_NOME_AQUI';        -- nome do perfil
  v_documento_perfil text := 'SEU_CPF_AQUI';         -- CPF, so digitos. Not null, unico.

  v_razao_social     text := 'RAZAO_SOCIAL_AQUI';    -- razao social da organizacao
  v_nome_fantasia    text := 'Layso';                -- opcional, pode deixar
  v_documento_org    text := 'CNPJ_AQUI';            -- CNPJ, so digitos. Not null, unico.
  v_slug             text := 'layso';                -- slug, unico
  -- ==================================================================

  v_user_id   uuid;
  v_org_id    uuid;
  v_membro_id uuid;
  v_papel_id  uuid;
begin
  -- 1. Localiza o perfil pelo email em auth.users
  select id into v_user_id from auth.users where email = v_email;
  if v_user_id is null then
    raise exception 'Nenhum usuario com email % em auth.users. Crie em Authentication, Add user, antes de rodar.', v_email;
  end if;

  -- 2. Cria o registro em perfis
  insert into perfis (id, nome_completo, documento, email)
  values (v_user_id, v_nome_completo, v_documento_perfil, v_email)
  on conflict do nothing;

  -- 3. Cria a organizacao
  insert into organizacoes (tipo, situacao, razao_social, nome_fantasia, documento, slug)
  values ('imobiliaria', 'ativa', v_razao_social, v_nome_fantasia, v_documento_org, v_slug)
  on conflict do nothing
  returning id into v_org_id;
  if v_org_id is null then
    select id into v_org_id from organizacoes where slug = v_slug and excluido_em is null;
  end if;

  -- 4. Cria o membro ativo
  insert into membros (organizacao_id, perfil_id, situacao)
  values (v_org_id, v_user_id, 'ativo')
  on conflict do nothing
  returning id into v_membro_id;
  if v_membro_id is null then
    select id into v_membro_id from membros
     where organizacao_id = v_org_id and perfil_id = v_user_id and excluido_em is null;
  end if;

  -- 5. Vincula o papel proprietario_conta
  select id into v_papel_id from papeis where codigo = 'proprietario_conta' and de_sistema;
  if v_papel_id is null then
    raise exception 'Papel de sistema proprietario_conta nao encontrado. Verifique o seed 0012.';
  end if;
  insert into membro_papeis (membro_id, papel_id)
  values (v_membro_id, v_papel_id)
  on conflict do nothing;

  -- 6. Define a organizacao ativa no perfil
  update perfis set organizacao_ativa_id = v_org_id where id = v_user_id;

  raise notice 'Seed concluido. perfil=%, organizacao=%, membro=%', v_user_id, v_org_id, v_membro_id;
end $$;
