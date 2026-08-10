-- 0002_organizacoes_enderecos.sql
-- Tenant raiz e enderecos. Toda tabela de dominio referencia organizacoes.

create table organizacoes (
  id                  uuid primary key default gen_random_uuid(),
  organizacao_pai_id  uuid references organizacoes (id),
  tipo                app.tipo_organizacao not null default 'imobiliaria',
  situacao            app.situacao_organizacao not null default 'trial',

  razao_social        text not null,
  nome_fantasia       text,
  documento           text not null,
  inscricao_municipal text,
  creci               text,
  email_contato       citext,
  telefone_contato    text,

  slug                citext not null,
  dominio_proprio     citext,
  logo_url            text,
  cor_primaria        text,
  cor_secundaria      text,

  configuracoes       jsonb not null default '{}'::jsonb,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  criado_por          uuid,
  atualizado_por      uuid,
  excluido_em         timestamptz,

  constraint organizacoes_documento_unico unique (documento),
  constraint organizacoes_slug_unico unique (slug),
  constraint organizacoes_nao_e_pai_de_si check (id <> organizacao_pai_id)
);

comment on table organizacoes is
  'Tenant. Matriz e filial no mesmo modelo via organizacao_pai_id.';
comment on column organizacoes.documento is 'CNPJ ou CPF do contratante, somente digitos.';
comment on column organizacoes.configuracoes is
  'Preferencias do contratante. Nunca guarda credencial.';

create index idx_organizacoes_pai on organizacoes (organizacao_pai_id)
  where excluido_em is null;
create index idx_organizacoes_situacao on organizacoes (situacao)
  where excluido_em is null;

select app.aplicar_padroes('organizacoes');

-- ---------------------------------------------------------------------------

create table enderecos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),

  cep               text,
  logradouro        text,
  numero            text,
  complemento       text,
  bairro            text,
  cidade            text not null,
  uf                char(2) not null,
  pais              text not null default 'BR',
  referencia        text,

  latitude          numeric(10, 7),
  longitude         numeric(10, 7),
  precisao_geo      text,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint enderecos_uf_valida check (uf ~ '^[A-Z]{2}$'),
  constraint enderecos_lat_valida check (latitude is null or latitude between -90 and 90),
  constraint enderecos_lng_valida check (longitude is null or longitude between -180 and 180)
);

comment on table enderecos is
  'Endereco como entidade propria. Referenciado por FK explicita. Sem polimorfismo.';
comment on column enderecos.precisao_geo is
  'exata, aproximada, centroide_bairro, centroide_cidade.';

create index idx_enderecos_organizacao on enderecos (organizacao_id)
  where excluido_em is null;
create index idx_enderecos_cep on enderecos (cep) where excluido_em is null;
create index idx_enderecos_cidade_uf on enderecos (cidade, uf) where excluido_em is null;

select app.aplicar_padroes('enderecos');
