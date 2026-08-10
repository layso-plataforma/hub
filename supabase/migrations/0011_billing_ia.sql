-- 0011_billing_ia.sql
-- Planos, assinaturas, modulos por assinatura e infraestrutura de cota de IA.
-- Nenhuma credencial fica no banco. Somente referencia de segredo no Vault.

create table planos (
  id                    uuid primary key default gen_random_uuid(),

  codigo                text not null unique,
  nome                  text not null,
  descricao             text,
  publico               boolean not null default true,
  ativo                 boolean not null default true,
  ordem                 integer not null default 0,

  preco_mensal          numeric(12, 2) not null default 0,
  preco_anual           numeric(12, 2),
  moeda                 char(3) not null default 'BRL',

  limite_imoveis        integer,
  limite_assentos       integer,
  limite_avaliacoes_mes integer,
  limite_vistorias_mes  integer,
  creditos_ia_mes       integer not null default 0,
  preco_assento_extra   numeric(12, 2),

  recursos              jsonb not null default '{}'::jsonb,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz
);

comment on table planos is 'Catalogo global de planos. Sem tenant.';
comment on column planos.limite_assentos is 'Membros que consomem assento. Extra cobrado a parte.';

alter table planos enable row level security;
alter table planos force row level security;
create trigger trg_planos_atualizado_em before update on planos
  for each row execute function app.set_atualizado_em();

-- ---------------------------------------------------------------------------

create table plano_modulos (
  plano_id        uuid not null references planos (id) on delete cascade,
  modulo          text not null,
  incluso         boolean not null default true,
  preco_adicional numeric(12, 2),
  criado_em       timestamptz not null default now(),

  primary key (plano_id, modulo),

  constraint plano_modulos_modulo check (modulo in (
    'avaliacao', 'vistoria', 'imoveis', 'crm', 'locacao',
    'financeiro', 'fiscal', 'documentos', 'portais',
    'sitebuilder', 'manutencao', 'captacao', 'ia'
  ))
);

comment on table plano_modulos is
  'Modulo vendido dentro do plano ou como adicional. Base da estrategia de expansao.';

alter table plano_modulos enable row level security;
alter table plano_modulos force row level security;

-- ---------------------------------------------------------------------------

create table assinaturas (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  plano_id              uuid not null references planos (id),

  situacao              app.situacao_assinatura not null default 'trial',
  ciclo                 text not null default 'mensal',

  inicio_em             date not null default current_date,
  fim_trial_em          date,
  proximo_ciclo_em      date,
  cancelada_em          timestamptz,

  assentos_contratados  integer not null default 1,
  valor_vigente         numeric(12, 2) not null default 0,
  referencia_externa    text,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint assinaturas_ciclo check (ciclo in ('mensal', 'anual'))
);

comment on table assinaturas is 'Uma assinatura ativa por organizacao.';
comment on column assinaturas.referencia_externa is 'Id da assinatura no gateway. Nao e credencial.';

create unique index idx_assinatura_ativa on assinaturas (organizacao_id)
  where excluido_em is null and situacao in ('trial', 'ativa', 'inadimplente');

select app.aplicar_padroes('assinaturas');

-- ---------------------------------------------------------------------------

create table assinatura_modulos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  assinatura_id     uuid not null references assinaturas (id) on delete cascade,

  modulo            text not null,
  ativo             boolean not null default true,
  preco_aplicado    numeric(12, 2),
  ativado_em        date not null default current_date,
  desativado_em     date,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table assinatura_modulos is
  'Modulos liberados para a organizacao. Fonte de verdade do controle de acesso por produto.';

create unique index idx_assinatura_modulo_unico on assinatura_modulos (assinatura_id, modulo)
  where excluido_em is null;

select app.aplicar_padroes('assinatura_modulos');

create or replace function app.modulo_ativo(p_organizacao_id uuid, p_modulo text)
returns boolean
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select app.is_staff() or exists (
    select 1
      from assinaturas a
      join assinatura_modulos am on am.assinatura_id = a.id
     where a.organizacao_id = p_organizacao_id
       and a.situacao in ('trial', 'ativa')
       and a.excluido_em is null
       and am.modulo = p_modulo
       and am.ativo
       and am.excluido_em is null
  );
$$;

grant execute on function app.modulo_ativo(uuid, text) to authenticated;

comment on function app.modulo_ativo is
  'Checagem de produto contratado. Usar nas Edge Functions e no roteamento do app.';

-- ---------------------------------------------------------------------------

create table gateways_pagamento (
  id                  uuid primary key default gen_random_uuid(),
  organizacao_id      uuid references organizacoes (id),

  provedor            text not null,
  ambiente            text not null default 'sandbox',
  ativo               boolean not null default false,
  padrao              boolean not null default false,
  referencia_segredo  text,
  configuracao        jsonb not null default '{}'::jsonb,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  criado_por          uuid,
  atualizado_por      uuid,
  excluido_em         timestamptz,

  constraint gateways_ambiente check (ambiente in ('sandbox', 'producao'))
);

comment on table gateways_pagamento is
  'Configuracao de gateway. Credencial vive no Supabase Vault. Aqui so a referencia.';
comment on column gateways_pagamento.referencia_segredo is
  'Nome do segredo no Vault. Nunca a chave em texto.';

select app.aplicar_padroes('gateways_pagamento');

-- ---------------------------------------------------------------------------

create table ia_provedores (
  id                  uuid primary key default gen_random_uuid(),

  codigo              text not null unique,
  nome                text not null,
  ativo               boolean not null default true,
  prioridade_fallback smallint not null default 100,
  referencia_segredo  text,
  configuracao        jsonb not null default '{}'::jsonb,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);

comment on table ia_provedores is
  'Camada agnostica de IA com fallback por prioridade. Credencial no Vault.';

alter table ia_provedores enable row level security;
alter table ia_provedores force row level security;

-- ---------------------------------------------------------------------------

create table ia_modelos (
  id                    uuid primary key default gen_random_uuid(),
  provedor_id           uuid not null references ia_provedores (id),

  codigo                text not null,
  identificador_api     text not null,
  modalidade            app.modalidade_ia not null,
  ativo                 boolean not null default true,
  custo_entrada_1k      numeric(12, 6),
  custo_saida_1k        numeric(12, 6),
  creditos_por_chamada  integer not null default 1,
  limite_tokens         integer,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),

  constraint ia_modelos_codigo_unico unique (provedor_id, codigo)
);

comment on table ia_modelos is
  'Modelo por provedor e modalidade. creditos_por_chamada define o debito na cota do contratante.';

alter table ia_modelos enable row level security;
alter table ia_modelos force row level security;

-- ---------------------------------------------------------------------------

create table ia_saldos (
  id                  uuid primary key default gen_random_uuid(),
  organizacao_id      uuid not null references organizacoes (id),

  competencia         date not null,
  creditos_plano      integer not null default 0,
  creditos_avulsos    integer not null default 0,
  creditos_consumidos integer not null default 0,
  bloqueado           boolean not null default false,

  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  criado_por          uuid,
  atualizado_por      uuid,

  constraint ia_saldos_competencia_unica unique (organizacao_id, competencia)
);

comment on table ia_saldos is
  'Saldo de credito de IA por competencia mensal. Consultado antes de cada chamada.';

alter table ia_saldos enable row level security;
alter table ia_saldos force row level security;
create trigger trg_ia_saldos_atualizado_em before update on ia_saldos
  for each row execute function app.set_atualizado_em();

-- ---------------------------------------------------------------------------

create table ia_consumos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  membro_id         uuid references membros (id),
  modelo_id         uuid references ia_modelos (id),

  modalidade        app.modalidade_ia not null,
  origem            text not null,
  referencia_id     uuid,

  tokens_entrada    integer,
  tokens_saida      integer,
  creditos_debitados integer not null default 1,
  custo_estimado    numeric(12, 6),
  duracao_ms        integer,
  sucesso           boolean not null default true,
  erro              text,

  ocorrido_em       timestamptz not null default now(),

  constraint ia_consumos_origem check (origem in (
    'vistoria_analise_foto', 'vistoria_transcricao', 'avaliacao_texto',
    'imovel_descricao', 'documento_clausula', 'crm_resumo', 'outro'
  ))
);

comment on table ia_consumos is
  'Log append-only de consumo de IA. Base do debito de cota e do relatorio de custo por contratante.';

create index idx_ia_consumos_org_data on ia_consumos (organizacao_id, ocorrido_em desc);
create index idx_ia_consumos_origem on ia_consumos (organizacao_id, origem, ocorrido_em desc);

alter table ia_consumos enable row level security;
alter table ia_consumos force row level security;

create or replace function app.creditos_ia_disponiveis(p_organizacao_id uuid)
returns integer
language sql
security definer
stable
set search_path = public, pg_catalog
as $$
  select coalesce(
    (select s.creditos_plano + s.creditos_avulsos - s.creditos_consumidos
       from ia_saldos s
      where s.organizacao_id = p_organizacao_id
        and s.competencia = date_trunc('month', current_date)::date
        and not s.bloqueado),
    0
  );
$$;

grant execute on function app.creditos_ia_disponiveis(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy planos_leitura on planos
  for select to authenticated using (ativo and excluido_em is null);
create policy planos_sem_escrita on planos
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy plano_modulos_leitura on plano_modulos
  for select to authenticated using (true);
create policy plano_modulos_sem_escrita on plano_modulos
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy assinaturas_leitura on assinaturas
  for select to authenticated using (excluido_em is null and app.pertence(organizacao_id));
create policy assinaturas_escrita on assinaturas
  for all to authenticated
  using (app.is_staff() or app.tem_permissao(organizacao_id, 'assinatura.gerenciar'))
  with check (app.is_staff() or app.tem_permissao(organizacao_id, 'assinatura.gerenciar'));

create policy assinatura_modulos_leitura on assinatura_modulos
  for select to authenticated using (excluido_em is null and app.pertence(organizacao_id));
create policy assinatura_modulos_escrita on assinatura_modulos
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy gateways_leitura on gateways_pagamento
  for select to authenticated
  using (excluido_em is null and (app.is_staff() or app.tem_permissao(organizacao_id, 'assinatura.gerenciar')));
create policy gateways_escrita on gateways_pagamento
  for all to authenticated
  using (app.is_staff() or app.tem_permissao(organizacao_id, 'assinatura.gerenciar'))
  with check (app.is_staff() or app.tem_permissao(organizacao_id, 'assinatura.gerenciar'));

create policy ia_provedores_leitura on ia_provedores
  for select to authenticated using (app.is_staff());
create policy ia_provedores_escrita on ia_provedores
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy ia_modelos_leitura on ia_modelos
  for select to authenticated using (ativo);
create policy ia_modelos_escrita on ia_modelos
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy ia_saldos_leitura on ia_saldos
  for select to authenticated using (app.pertence(organizacao_id));
create policy ia_saldos_escrita on ia_saldos
  for all to authenticated using (app.is_staff()) with check (app.is_staff());

create policy ia_consumos_leitura on ia_consumos
  for select to authenticated using (app.pertence(organizacao_id));
create policy ia_consumos_sem_escrita on ia_consumos
  for all to authenticated using (false) with check (false);
