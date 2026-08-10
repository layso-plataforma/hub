-- 0005_pessoas.sql
-- Pessoa e registro por organizacao. Uma pessoa, varios papeis de relacionamento.
-- Cliente, proprietario, inquilino, fiador e corretor externo nao sao tabelas separadas.

create table pessoas (
  id                  uuid primary key default gen_random_uuid(),
  organizacao_id      uuid not null references organizacoes (id),
  perfil_id           uuid references perfis (id),
  endereco_id         uuid references enderecos (id),

  tipo                app.tipo_pessoa not null default 'fisica',
  nome                text not null,
  nome_social         text,
  documento           text,
  documento_secundario text,
  orgao_expedidor     text,
  data_nascimento     date,
  estado_civil        text,
  regime_bens         text,
  nacionalidade       text default 'brasileira',
  profissao           text,

  email               citext,
  telefone            text,
  telefone_alternativo text,

  renda_declarada     numeric(14, 2),
  observacoes         text,
  etiquetas           text[] not null default '{}',
  dados_extras        jsonb not null default '{}'::jsonb,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  criado_por          uuid,
  atualizado_por      uuid,
  excluido_em         timestamptz
);

comment on table pessoas is
  'Parte de negocio, escopada ao tenant. Mesmo CPF pode existir em varias organizacoes sem cruzamento.';
comment on column pessoas.perfil_id is
  'Preenchido quando a pessoa tem login, por exemplo inquilino acessando o portal.';
comment on column pessoas.documento is 'CPF ou CNPJ, somente digitos.';

create unique index idx_pessoas_documento_org on pessoas (organizacao_id, documento)
  where excluido_em is null and documento is not null;
create index idx_pessoas_organizacao on pessoas (organizacao_id) where excluido_em is null;
create index idx_pessoas_perfil on pessoas (perfil_id) where excluido_em is null;
create index idx_pessoas_nome on pessoas using gin (to_tsvector('portuguese', nome));
create index idx_pessoas_etiquetas on pessoas using gin (etiquetas);

select app.aplicar_padroes('pessoas');

alter table membros
  add constraint membros_pessoa_fk foreign key (pessoa_id) references pessoas (id);

-- ---------------------------------------------------------------------------

create table pessoa_vinculos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  pessoa_id         uuid not null references pessoas (id),

  vinculo           app.vinculo_pessoa not null,
  ativo             boolean not null default true,
  iniciado_em       date not null default current_date,
  encerrado_em      date,
  observacao        text,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table pessoa_vinculos is
  'Qualificacao da pessoa dentro da organizacao. A mesma pessoa pode ser proprietaria e inquilina.';

create unique index idx_pessoa_vinculo_unico
  on pessoa_vinculos (pessoa_id, vinculo)
  where excluido_em is null and ativo;
create index idx_pessoa_vinculos_org on pessoa_vinculos (organizacao_id)
  where excluido_em is null;

select app.aplicar_padroes('pessoa_vinculos');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy pessoas_leitura on pessoas
  for select to authenticated
  using (
    excluido_em is null
    and (app.pertence(organizacao_id) or perfil_id = auth.uid())
  );

create policy pessoas_insercao on pessoas
  for insert to authenticated
  with check (app.pertence(organizacao_id));

create policy pessoas_atualizacao on pessoas
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'pessoa.editar'))
  with check (app.tem_permissao(organizacao_id, 'pessoa.editar'));

create policy pessoas_sem_delete on pessoas
  for delete to authenticated using (false);

create policy pessoa_vinculos_leitura on pessoa_vinculos
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy pessoa_vinculos_escrita on pessoa_vinculos
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'pessoa.editar'));

create policy pessoa_vinculos_atualizacao on pessoa_vinculos
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'pessoa.editar'))
  with check (app.tem_permissao(organizacao_id, 'pessoa.editar'));

create policy pessoa_vinculos_sem_delete on pessoa_vinculos
  for delete to authenticated using (false);
