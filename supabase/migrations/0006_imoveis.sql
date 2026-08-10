-- 0006_imoveis.sql
-- Entidade central. Avaliacao, vistoria, contrato, anuncio e site apontam para ela.
-- Registro minimo valido: organizacao, endereco e membro responsavel.

create table imoveis (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  endereco_id           uuid not null references enderecos (id),
  responsavel_membro_id uuid not null references membros (id),
  proprietario_id       uuid references pessoas (id),
  captador_membro_id    uuid references membros (id),

  codigo_interno        text not null,
  referencia_externa    text,
  tipo                  app.tipo_imovel not null,
  subtipo               text,
  situacao              app.situacao_imovel not null default 'rascunho',
  origem                app.origem_imovel not null default 'carteira',
  finalidade            app.finalidade_imovel not null default 'nenhuma',

  titulo                text,
  descricao             text,

  area_total            numeric(12, 2),
  area_construida       numeric(12, 2),
  area_privativa        numeric(12, 2),
  area_terreno          numeric(12, 2),
  quartos               smallint,
  suites                smallint,
  banheiros             smallint,
  vagas                 smallint,
  andar                 smallint,
  ano_construcao        smallint,
  padrao_construtivo    text,
  estado_conservacao    text,
  mobiliado             boolean,

  condominio_nome       text,
  unidade               text,
  bloco                 text,

  matricula             text,
  cartorio              text,
  inscricao_iptu        text,
  valor_venal           numeric(14, 2),

  valor_venda           numeric(14, 2),
  valor_locacao         numeric(14, 2),
  valor_condominio      numeric(14, 2),
  valor_iptu            numeric(14, 2),
  aceita_permuta        boolean not null default false,
  exclusividade_ate     date,

  publicar_no_site      boolean not null default false,
  destaque_no_site      boolean not null default false,
  slug_site             citext,

  caracteristicas       jsonb not null default '{}'::jsonb,
  etiquetas             text[] not null default '{}',

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint imoveis_areas_positivas check (
    coalesce(area_total, 0) >= 0 and coalesce(area_construida, 0) >= 0
  )
);

comment on table imoveis is
  'Entidade central do banco. Proprietario e opcional. Membro responsavel e obrigatorio.';
comment on column imoveis.responsavel_membro_id is
  'Quem responde pelo registro e pelos dados. Na avaliacao avulsa e o proprio avaliador.';
comment on column imoveis.origem is
  'De onde o imovel entrou. Avaliacao avulsa nao vira estoque de carteira automaticamente.';
comment on column imoveis.caracteristicas is
  'Atributos variaveis por tipo de imovel. Campos usados em filtro e BI ficam como coluna real.';
comment on column imoveis.slug_site is 'Chave publica consumida pelo motor de sites.';

create unique index idx_imoveis_codigo on imoveis (organizacao_id, codigo_interno)
  where excluido_em is null;
create unique index idx_imoveis_slug on imoveis (organizacao_id, slug_site)
  where excluido_em is null and slug_site is not null;
create index idx_imoveis_organizacao on imoveis (organizacao_id) where excluido_em is null;
create index idx_imoveis_situacao on imoveis (organizacao_id, situacao) where excluido_em is null;
create index idx_imoveis_responsavel on imoveis (responsavel_membro_id) where excluido_em is null;
create index idx_imoveis_proprietario on imoveis (proprietario_id) where excluido_em is null;
create index idx_imoveis_publicacao on imoveis (organizacao_id, publicar_no_site)
  where excluido_em is null and publicar_no_site;
create index idx_imoveis_caracteristicas on imoveis using gin (caracteristicas);
create index idx_imoveis_etiquetas on imoveis using gin (etiquetas);

select app.aplicar_padroes('imoveis');

-- ---------------------------------------------------------------------------

create table imovel_proprietarios (
  id                  uuid primary key default gen_random_uuid(),
  organizacao_id      uuid not null references organizacoes (id),
  imovel_id           uuid not null references imoveis (id),
  pessoa_id           uuid not null references pessoas (id),

  participacao_pct    numeric(5, 2) not null default 100.00,
  principal           boolean not null default false,
  recebe_repasse      boolean not null default true,
  iniciado_em         date not null default current_date,
  encerrado_em        date,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  criado_por          uuid,
  atualizado_por      uuid,
  excluido_em         timestamptz,

  constraint imovel_proprietarios_pct check (participacao_pct > 0 and participacao_pct <= 100)
);

comment on table imovel_proprietarios is
  'Coproprietarios com percentual. Base obrigatoria para repasse e para a declaracao fiscal anual.';

create unique index idx_imovel_proprietario_unico
  on imovel_proprietarios (imovel_id, pessoa_id)
  where excluido_em is null and encerrado_em is null;
create index idx_imovel_proprietarios_org on imovel_proprietarios (organizacao_id)
  where excluido_em is null;

select app.aplicar_padroes('imovel_proprietarios');

-- ---------------------------------------------------------------------------

create table imovel_midias (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  imovel_id         uuid not null references imoveis (id),

  tipo              text not null default 'foto',
  caminho_storage   text not null,
  nome_original     text,
  legenda           text,
  ambiente          text,
  ordem             integer not null default 0,
  capa              boolean not null default false,
  publica           boolean not null default true,
  largura           integer,
  altura            integer,
  tamanho_bytes     bigint,
  metadados         jsonb not null default '{}'::jsonb,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint imovel_midias_tipo check (tipo in ('foto', 'video', 'planta', 'tour', 'documento'))
);

comment on table imovel_midias is 'Midia do imovel. Caminho no storage sempre prefixado pela organizacao.';

create index idx_imovel_midias_imovel on imovel_midias (imovel_id, ordem) where excluido_em is null;
create unique index idx_imovel_midia_capa on imovel_midias (imovel_id)
  where excluido_em is null and capa;

select app.aplicar_padroes('imovel_midias');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy imoveis_leitura on imoveis
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy imoveis_insercao on imoveis
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'imovel.criar'));

create policy imoveis_atualizacao on imoveis
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'imovel.editar'))
  with check (app.tem_permissao(organizacao_id, 'imovel.editar'));

create policy imoveis_sem_delete on imoveis
  for delete to authenticated using (false);

create policy imovel_proprietarios_leitura on imovel_proprietarios
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy imovel_proprietarios_insercao on imovel_proprietarios
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'imovel.editar'));

create policy imovel_proprietarios_atualizacao on imovel_proprietarios
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'imovel.editar'))
  with check (app.tem_permissao(organizacao_id, 'imovel.editar'));

create policy imovel_proprietarios_sem_delete on imovel_proprietarios
  for delete to authenticated using (false);

create policy imovel_midias_leitura on imovel_midias
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy imovel_midias_insercao on imovel_midias
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'imovel.editar'));

create policy imovel_midias_atualizacao on imovel_midias
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'imovel.editar'))
  with check (app.tem_permissao(organizacao_id, 'imovel.editar'));

create policy imovel_midias_sem_delete on imovel_midias
  for delete to authenticated using (false);
