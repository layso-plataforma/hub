-- 0004_rls_nucleo.sql
-- Funcoes security definer que resolvem o tenant sem recursao de politica.
-- Politica de membros nunca consulta membros diretamente.

create or replace function app.organizacoes_do_usuario()
returns setof uuid
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select m.organizacao_id
    from membros m
   where m.perfil_id = auth.uid()
     and m.situacao = 'ativo'
     and m.excluido_em is null;
$$;

comment on function app.organizacoes_do_usuario is
  'Organizacoes ativas do usuario. Security definer para quebrar recursao de RLS.';

create or replace function app.pertence(p_organizacao_id uuid)
returns boolean
language sql
stable
as $$
  select p_organizacao_id is not null
     and (
       app.is_staff()
       or p_organizacao_id in (select app.organizacoes_do_usuario())
     );
$$;

comment on function app.pertence is 'Predicado padrao de leitura e escrita por tenant.';

create or replace function app.org_ativa()
returns uuid
language sql
stable
as $$
  select nullif(app.claims() ->> 'organizacao_ativa', '')::uuid;
$$;

comment on function app.org_ativa is
  'Organizacao ativa da sessao. Definida no login quando o usuario tem mais de um vinculo.';

create or replace function app.membro_id(p_organizacao_id uuid)
returns uuid
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select m.id
    from membros m
   where m.perfil_id = auth.uid()
     and m.organizacao_id = p_organizacao_id
     and m.situacao = 'ativo'
     and m.excluido_em is null
   limit 1;
$$;

create or replace function app.tem_permissao(p_organizacao_id uuid, p_codigo text)
returns boolean
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select app.is_staff()
      or exists (
        select 1
          from membros m
          join membro_papeis mp on mp.membro_id = m.id
          join papel_permissoes pp on pp.papel_id = mp.papel_id
         where m.perfil_id = auth.uid()
           and m.organizacao_id = p_organizacao_id
           and m.situacao = 'ativo'
           and m.excluido_em is null
           and pp.permissao_codigo = p_codigo
           and pp.concedida
      );
$$;

comment on function app.tem_permissao is
  'Checagem granular. Usar em politicas de escrita sensivel e nas Edge Functions.';

grant execute on function
  app.uid(), app.claims(), app.is_staff(), app.org_ativa(),
  app.organizacoes_do_usuario(), app.pertence(uuid),
  app.membro_id(uuid), app.tem_permissao(uuid, text)
to authenticated;

-- ---------------------------------------------------------------------------
-- organizacoes
-- ---------------------------------------------------------------------------

create policy organizacoes_leitura on organizacoes
  for select to authenticated
  using (excluido_em is null and app.pertence(id));

create policy organizacoes_insercao on organizacoes
  for insert to authenticated
  with check (app.is_staff() or organizacao_pai_id in (select app.organizacoes_do_usuario()));

create policy organizacoes_atualizacao on organizacoes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(id, 'organizacao.editar'))
  with check (app.tem_permissao(id, 'organizacao.editar'));

create policy organizacoes_sem_delete on organizacoes
  for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- enderecos
-- ---------------------------------------------------------------------------

create policy enderecos_leitura on enderecos
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy enderecos_insercao on enderecos
  for insert to authenticated
  with check (app.pertence(organizacao_id));

create policy enderecos_atualizacao on enderecos
  for update to authenticated
  using (excluido_em is null and app.pertence(organizacao_id))
  with check (app.pertence(organizacao_id));

create policy enderecos_sem_delete on enderecos
  for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- perfis
-- ---------------------------------------------------------------------------

create or replace function app.compartilha_organizacao(p_perfil_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
      from membros m
     where m.perfil_id = p_perfil_id
       and m.excluido_em is null
       and m.organizacao_id in (select app.organizacoes_do_usuario())
  );
$$;

grant execute on function app.compartilha_organizacao(uuid) to authenticated;

create policy perfis_leitura on perfis
  for select to authenticated
  using (
    excluido_em is null
    and (id = auth.uid() or app.is_staff() or app.compartilha_organizacao(id))
  );

create policy perfis_insercao on perfis
  for insert to authenticated
  with check (id = auth.uid() or app.is_staff());

create policy perfis_atualizacao on perfis
  for update to authenticated
  using (id = auth.uid() or app.is_staff())
  with check (id = auth.uid() or app.is_staff());

create policy perfis_sem_delete on perfis
  for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- membros
-- ---------------------------------------------------------------------------

create policy membros_leitura on membros
  for select to authenticated
  using (
    excluido_em is null
    and (perfil_id = auth.uid() or app.pertence(organizacao_id))
  );

create policy membros_insercao on membros
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'membro.convidar'));

create policy membros_atualizacao on membros
  for update to authenticated
  using (
    excluido_em is null
    and (perfil_id = auth.uid() or app.tem_permissao(organizacao_id, 'membro.editar'))
  )
  with check (perfil_id = auth.uid() or app.tem_permissao(organizacao_id, 'membro.editar'));

create policy membros_sem_delete on membros
  for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- permissoes, catalogo global
-- ---------------------------------------------------------------------------

create policy permissoes_leitura on permissoes
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- papeis
-- ---------------------------------------------------------------------------

create policy papeis_leitura on papeis
  for select to authenticated
  using (
    excluido_em is null
    and (de_sistema or app.pertence(organizacao_id))
  );

create policy papeis_insercao on papeis
  for insert to authenticated
  with check (
    not de_sistema
    and app.tem_permissao(organizacao_id, 'papel.gerenciar')
  );

create policy papeis_atualizacao on papeis
  for update to authenticated
  using (excluido_em is null and editavel and app.tem_permissao(organizacao_id, 'papel.gerenciar'))
  with check (not de_sistema and app.tem_permissao(organizacao_id, 'papel.gerenciar'));

create policy papeis_sem_delete on papeis
  for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- papel_permissoes
-- ---------------------------------------------------------------------------

create or replace function app.organizacao_do_papel(p_papel_id uuid)
returns uuid
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select organizacao_id from papeis where id = p_papel_id;
$$;

grant execute on function app.organizacao_do_papel(uuid) to authenticated;

create policy papel_permissoes_leitura on papel_permissoes
  for select to authenticated
  using (
    app.organizacao_do_papel(papel_id) is null
    or app.pertence(app.organizacao_do_papel(papel_id))
  );

create policy papel_permissoes_escrita on papel_permissoes
  for all to authenticated
  using (app.tem_permissao(app.organizacao_do_papel(papel_id), 'papel.gerenciar'))
  with check (app.tem_permissao(app.organizacao_do_papel(papel_id), 'papel.gerenciar'));

-- ---------------------------------------------------------------------------
-- membro_papeis
-- ---------------------------------------------------------------------------

create or replace function app.organizacao_do_membro(p_membro_id uuid)
returns uuid
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select organizacao_id from membros where id = p_membro_id;
$$;

grant execute on function app.organizacao_do_membro(uuid) to authenticated;

create policy membro_papeis_leitura on membro_papeis
  for select to authenticated
  using (app.pertence(app.organizacao_do_membro(membro_id)));

create policy membro_papeis_escrita on membro_papeis
  for all to authenticated
  using (app.tem_permissao(app.organizacao_do_membro(membro_id), 'membro.editar'))
  with check (app.tem_permissao(app.organizacao_do_membro(membro_id), 'membro.editar'));
