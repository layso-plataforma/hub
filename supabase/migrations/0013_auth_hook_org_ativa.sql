-- 0013_auth_hook_org_ativa.sql
-- Resolve o claim de organizacao ativa e o claim de staff dentro do token.
-- Sem isso, app.org_ativa() e app.is_staff() nunca retornam valor real.

-- ---------------------------------------------------------------------------
-- Organizacao ativa persistida no perfil
-- ---------------------------------------------------------------------------

alter table perfis
  add column organizacao_ativa_id uuid references organizacoes (id);

comment on column perfis.organizacao_ativa_id is
  'Tenant selecionado pelo usuario. Injetado no token pelo hook de access token.';

-- ---------------------------------------------------------------------------
-- Staff da plataforma. Tabela, nao coluna solta.
-- ---------------------------------------------------------------------------

create table staff_plataforma (
  perfil_id     uuid primary key references perfis (id),
  nivel         text not null default 'suporte',
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  criado_por    uuid,

  constraint staff_nivel check (nivel in ('suporte', 'engenharia', 'admin'))
);

comment on table staff_plataforma is
  'Equipe da Layso. Nunca vira linha em membros. Acesso resolvido por claim de token.';

alter table staff_plataforma enable row level security;
alter table staff_plataforma force row level security;

create policy staff_leitura on staff_plataforma
  for select to authenticated
  using (perfil_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Hook de access token
-- ---------------------------------------------------------------------------

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_perfil_id uuid := (event ->> 'user_id')::uuid;
  v_claims    jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  v_org       uuid;
  v_staff     boolean := false;
begin
  select p.organizacao_ativa_id into v_org
    from perfis p
   where p.id = v_perfil_id
     and p.excluido_em is null;

  -- Fallback: se nao ha organizacao escolhida, usa o primeiro vinculo ativo.
  if v_org is null then
    select m.organizacao_id into v_org
      from membros m
     where m.perfil_id = v_perfil_id
       and m.situacao = 'ativo'
       and m.excluido_em is null
     order by m.criado_em
     limit 1;
  end if;

  -- Guarda: a organizacao ativa precisa ser um vinculo real e ativo.
  if v_org is not null and not exists (
    select 1 from membros m
     where m.perfil_id = v_perfil_id
       and m.organizacao_id = v_org
       and m.situacao = 'ativo'
       and m.excluido_em is null
  ) then
    v_org := null;
  end if;

  select s.ativo into v_staff
    from staff_plataforma s
   where s.perfil_id = v_perfil_id;

  v_claims := jsonb_set(v_claims, '{organizacao_ativa}', to_jsonb(coalesce(v_org::text, '')));
  v_claims := jsonb_set(v_claims, '{staff_plataforma}', to_jsonb(coalesce(v_staff, false)));

  return jsonb_set(event, '{claims}', v_claims);
end;
$$;

comment on function public.custom_access_token_hook is
  'Injeta organizacao_ativa e staff_plataforma no JWT. Habilitar em Auth, Hooks, Customize Access Token.';

grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;

grant select on table perfis, membros, staff_plataforma to supabase_auth_admin;

create policy auth_admin_le_perfis on perfis
  for select to supabase_auth_admin using (true);
create policy auth_admin_le_membros on membros
  for select to supabase_auth_admin using (true);
create policy auth_admin_le_staff on staff_plataforma
  for select to supabase_auth_admin using (true);

-- ---------------------------------------------------------------------------
-- is_staff passa a ler o claim de topo, com fallback para app_metadata
-- ---------------------------------------------------------------------------

create or replace function app.is_staff()
returns boolean
language sql
stable
as $$
  select coalesce(
    (app.claims() ->> 'staff_plataforma')::boolean,
    (app.claims() -> 'app_metadata' ->> 'staff_plataforma')::boolean,
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Troca de organizacao ativa. Unico caminho permitido.
-- ---------------------------------------------------------------------------

create or replace function app.definir_org_ativa(p_organizacao_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not exists (
    select 1 from membros m
     where m.perfil_id = auth.uid()
       and m.organizacao_id = p_organizacao_id
       and m.situacao = 'ativo'
       and m.excluido_em is null
  ) then
    raise exception 'Sem vinculo ativo com esta organizacao.';
  end if;

  update perfis
     set organizacao_ativa_id = p_organizacao_id,
         atualizado_em = now()
   where id = auth.uid();
end;
$$;

comment on function app.definir_org_ativa is
  'Troca o tenant da sessao. O token so reflete a mudanca apos refresh.';

grant execute on function app.definir_org_ativa(uuid) to authenticated;
