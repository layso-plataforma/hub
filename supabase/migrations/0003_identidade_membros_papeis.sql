-- 0003_identidade_membros_papeis.sql
-- Um login por CPF, global. Membro e o vinculo com a organizacao.
-- Papeis editaveis por organizacao, modelo Jetimob.

create table perfis (
  id                uuid primary key references auth.users (id) on delete restrict,

  nome_completo     text not null,
  documento         text not null,
  tipo_documento    text not null default 'cpf',
  email             citext not null,
  telefone          text,
  avatar_url        text,
  creci             text,
  cau_crea          text,

  preferencias      jsonb not null default '{}'::jsonb,
  ultimo_acesso_em  timestamptz,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint perfis_documento_unico unique (documento),
  constraint perfis_email_unico unique (email)
);

comment on table perfis is
  'Identidade global do usuario. Um CPF, um login, valido para todas as organizacoes.';
comment on column perfis.creci is 'Registro profissional de corretor.';
comment on column perfis.cau_crea is 'Registro profissional de avaliador.';

select app.aplicar_padroes('perfis');

-- ---------------------------------------------------------------------------

create table membros (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  perfil_id         uuid not null references perfis (id),
  pessoa_id         uuid,

  situacao          app.situacao_membro not null default 'convidado',
  apelido           text,
  email_corporativo citext,
  telefone_ramal    text,
  consome_assento   boolean not null default true,

  convidado_em      timestamptz,
  aceito_em         timestamptz,
  removido_em       timestamptz,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint membros_unico unique (organizacao_id, perfil_id)
);

comment on table membros is
  'Vinculo N:N entre usuario e organizacao. Um perfil pode ser membro de varias organizacoes.';
comment on column membros.pessoa_id is
  'Preenchido quando o membro precisa constar como parte em documento. FK adicionada em 0005.';
comment on column membros.consome_assento is
  'Define se o membro conta no limite de usuarios da assinatura.';

create index idx_membros_perfil on membros (perfil_id) where excluido_em is null;
create index idx_membros_organizacao on membros (organizacao_id) where excluido_em is null;

select app.aplicar_padroes('membros');

-- ---------------------------------------------------------------------------

create table permissoes (
  codigo      text primary key,
  modulo      text not null,
  rotulo      text not null,
  descricao   text,
  criado_em   timestamptz not null default now()
);

comment on table permissoes is
  'Catalogo fixo de permissoes da plataforma. Global, sem tenant. Somente leitura para o cliente.';

alter table permissoes enable row level security;

-- ---------------------------------------------------------------------------

create table papeis (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid references organizacoes (id),

  codigo            text not null,
  nome              text not null,
  descricao         text,
  de_sistema        boolean not null default false,
  editavel          boolean not null default true,
  ordem             integer not null default 100,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint papeis_sistema_sem_tenant
    check ((de_sistema and organizacao_id is null) or (not de_sistema and organizacao_id is not null))
);

comment on table papeis is
  'Papel editavel por organizacao. Papeis de sistema tem organizacao_id nulo e servem de modelo.';

create unique index idx_papeis_codigo_org on papeis (organizacao_id, codigo)
  where excluido_em is null and organizacao_id is not null;
create unique index idx_papeis_codigo_sistema on papeis (codigo)
  where excluido_em is null and organizacao_id is null;

select app.aplicar_padroes('papeis');

-- ---------------------------------------------------------------------------

create table papel_permissoes (
  papel_id          uuid not null references papeis (id) on delete cascade,
  permissao_codigo  text not null references permissoes (codigo),
  concedida         boolean not null default true,
  criado_em         timestamptz not null default now(),
  criado_por        uuid,

  primary key (papel_id, permissao_codigo)
);

comment on table papel_permissoes is 'Composicao do papel. Append e delete permitidos, sem soft delete.';

alter table papel_permissoes enable row level security;
alter table papel_permissoes force row level security;

-- ---------------------------------------------------------------------------

create table membro_papeis (
  membro_id     uuid not null references membros (id) on delete cascade,
  papel_id      uuid not null references papeis (id),
  criado_em     timestamptz not null default now(),
  criado_por    uuid,

  primary key (membro_id, papel_id)
);

comment on table membro_papeis is 'Um membro pode acumular papeis.';

alter table membro_papeis enable row level security;
alter table membro_papeis force row level security;
