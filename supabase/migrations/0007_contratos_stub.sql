-- 0007_contratos_stub.sql
-- Stub criado na Fase 0 para desbloquear o vinculo obrigatorio da vistoria.
-- Fase 4 expande com garantia, reajuste, rescisao e financeiro. Nao altera as chaves criadas aqui.

create table contratos (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  imovel_id             uuid not null references imoveis (id),
  responsavel_membro_id uuid not null references membros (id),

  numero                text not null,
  tipo                  app.tipo_contrato not null,
  situacao              app.situacao_contrato not null default 'rascunho',

  data_inicio           date,
  data_fim              date,
  prazo_meses           smallint,
  dia_vencimento        smallint,

  valor_aluguel         numeric(14, 2),
  valor_venda           numeric(14, 2),
  valor_condominio      numeric(14, 2),
  valor_iptu            numeric(14, 2),
  taxa_administracao_pct numeric(5, 2),

  indice_reajuste       text,
  periodicidade_reajuste_meses smallint default 12,
  tipo_garantia         text,

  observacoes           text,
  dados_extras          jsonb not null default '{}'::jsonb,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint contratos_periodo check (data_fim is null or data_inicio is null or data_fim >= data_inicio),
  constraint contratos_dia_vencimento check (dia_vencimento is null or dia_vencimento between 1 and 31)
);

comment on table contratos is
  'Stub da Fase 0. Existe para dar vinculo real a vistoria antes da Fase 4.';
comment on column contratos.tipo_garantia is
  'Texto livre na Fase 0. Vira entidade propria na Fase 4.';

create unique index idx_contratos_numero on contratos (organizacao_id, numero)
  where excluido_em is null;
create index idx_contratos_imovel on contratos (imovel_id) where excluido_em is null;
create index idx_contratos_situacao on contratos (organizacao_id, situacao) where excluido_em is null;

select app.aplicar_padroes('contratos');

-- ---------------------------------------------------------------------------

create table contrato_partes (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  contrato_id       uuid not null references contratos (id),
  pessoa_id         uuid not null references pessoas (id),

  papel             app.vinculo_pessoa not null,
  participacao_pct  numeric(5, 2),
  principal         boolean not null default false,
  assinou_em        timestamptz,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table contrato_partes is
  'Partes do contrato. Proprietario com percentual e requisito da declaracao fiscal anual.';

create unique index idx_contrato_parte_unica
  on contrato_partes (contrato_id, pessoa_id, papel)
  where excluido_em is null;

select app.aplicar_padroes('contrato_partes');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy contratos_leitura on contratos
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy contratos_insercao on contratos
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'contrato.criar'));

create policy contratos_atualizacao on contratos
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'contrato.editar'))
  with check (app.tem_permissao(organizacao_id, 'contrato.editar'));

create policy contratos_sem_delete on contratos
  for delete to authenticated using (false);

create policy contrato_partes_leitura on contrato_partes
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy contrato_partes_insercao on contrato_partes
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'contrato.editar'));

create policy contrato_partes_atualizacao on contrato_partes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'contrato.editar'))
  with check (app.tem_permissao(organizacao_id, 'contrato.editar'));

create policy contrato_partes_sem_delete on contrato_partes
  for delete to authenticated using (false);
