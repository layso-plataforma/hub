-- 0008_avaliacoes.sql
-- Avaliacao com normas tecnicas. As 15 secoes ficam em jsonb versionado.
-- Campos usados em listagem, filtro e BI ficam como coluna real.

create table avaliacao_templates (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid references organizacoes (id),

  codigo            text not null,
  nome              text not null,
  descricao         text,
  versao            integer not null default 1,
  de_sistema        boolean not null default false,
  ativo             boolean not null default true,

  estrutura         jsonb not null,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint avaliacao_templates_sistema
    check ((de_sistema and organizacao_id is null) or (not de_sistema and organizacao_id is not null))
);

comment on table avaliacao_templates is
  'Definicao das secoes e campos do formulario. Template de sistema traz as 15 secoes padrao.';
comment on column avaliacao_templates.estrutura is
  'Contrato do formulario: secoes, campos, tipos, validacoes e ordem.';

create unique index idx_avaliacao_templates_codigo
  on avaliacao_templates (coalesce(organizacao_id, '00000000-0000-0000-0000-000000000000'::uuid), codigo, versao)
  where excluido_em is null;

select app.aplicar_padroes('avaliacao_templates');

-- ---------------------------------------------------------------------------

create table avaliacoes (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  imovel_id             uuid not null references imoveis (id),
  template_id           uuid not null references avaliacao_templates (id),
  responsavel_membro_id uuid not null references membros (id),
  solicitante_pessoa_id uuid references pessoas (id),

  numero                text not null,
  situacao              app.situacao_avaliacao not null default 'rascunho',
  finalidade            text,
  metodologia           text,

  data_vistoria         date,
  data_referencia       date,
  data_conclusao        date,

  valor_total           numeric(14, 2),
  valor_terreno         numeric(14, 2),
  valor_benfeitorias    numeric(14, 2),
  valor_locacao_sugerido numeric(14, 2),
  valor_liquidacao_forcada numeric(14, 2),
  grau_fundamentacao    smallint,
  grau_precisao         smallint,
  campo_arbitrio_pct    numeric(5, 2),

  versao_estrutura      integer not null default 1,
  bloqueada_em          timestamptz,
  hash_documento        text,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint avaliacoes_graus check (
    (grau_fundamentacao is null or grau_fundamentacao between 1 and 3)
    and (grau_precisao is null or grau_precisao between 1 and 3)
  )
);

comment on table avaliacoes is
  'Avaliacao tecnica de imoveis. Cabecalho e resultados numericos em colunas reais.';
comment on column avaliacoes.bloqueada_em is
  'Apos conclusao o conteudo congela. Alteracao exige nova versao.';
comment on column avaliacoes.hash_documento is
  'Hash do documento gerado, para prova de integridade.';

create unique index idx_avaliacoes_numero on avaliacoes (organizacao_id, numero)
  where excluido_em is null;
create index idx_avaliacoes_imovel on avaliacoes (imovel_id) where excluido_em is null;
create index idx_avaliacoes_situacao on avaliacoes (organizacao_id, situacao) where excluido_em is null;
create index idx_avaliacoes_responsavel on avaliacoes (responsavel_membro_id) where excluido_em is null;

select app.aplicar_padroes('avaliacoes');

-- ---------------------------------------------------------------------------

create table avaliacao_secoes (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  avaliacao_id      uuid not null references avaliacoes (id) on delete cascade,

  codigo_secao      text not null,
  ordem             integer not null default 0,
  versao            integer not null default 1,
  conteudo          jsonb not null default '{}'::jsonb,
  concluida         boolean not null default false,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint avaliacao_secoes_codigo check (codigo_secao in (
    'solicitante', 'finalidade', 'objeto', 'do_imovel', 'localizacao',
    'situacao_documental', 'vistoria', 'metodologia', 'fatores', 'valores',
    'liquidacao', 'justificativa', 'consideracoes_finais', 'conclusao', 'avaliador'
  ))
);

comment on table avaliacao_secoes is
  'As 15 secoes do formulario. Conteudo em jsonb, versionado por secao. Evita 200 colunas.';

create unique index idx_avaliacao_secao_unica
  on avaliacao_secoes (avaliacao_id, codigo_secao)
  where excluido_em is null;
create index idx_avaliacao_secoes_conteudo on avaliacao_secoes using gin (conteudo);

select app.aplicar_padroes('avaliacao_secoes');

-- ---------------------------------------------------------------------------

create table avaliacao_comparativos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  avaliacao_id      uuid not null references avaliacoes (id) on delete cascade,

  ordem             integer not null default 0,
  descricao         text,
  fonte             text,
  contato_fonte     text,
  data_coleta       date,

  endereco_texto    text,
  latitude          numeric(10, 7),
  longitude         numeric(10, 7),

  area_total        numeric(12, 2),
  area_construida   numeric(12, 2),
  valor_ofertado    numeric(14, 2),
  valor_homogeneizado numeric(14, 2),
  fatores           jsonb not null default '{}'::jsonb,
  utilizado         boolean not null default true,
  motivo_descarte   text,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table avaliacao_comparativos is
  'Amostras do metodo comparativo. Base do tratamento por fatores e do saneamento amostral.';

create index idx_avaliacao_comparativos_avaliacao on avaliacao_comparativos (avaliacao_id, ordem)
  where excluido_em is null;

select app.aplicar_padroes('avaliacao_comparativos');

-- ---------------------------------------------------------------------------

create table avaliacao_anexos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  avaliacao_id      uuid not null references avaliacoes (id) on delete cascade,

  tipo              text not null default 'foto',
  codigo_secao      text,
  caminho_storage   text not null,
  nome_original     text,
  legenda           text,
  ordem             integer not null default 0,
  metadados         jsonb not null default '{}'::jsonb,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table avaliacao_anexos is 'Fotos, plantas, matricula e documento gerado da avaliacao.';

create index idx_avaliacao_anexos_avaliacao on avaliacao_anexos (avaliacao_id, ordem)
  where excluido_em is null;

select app.aplicar_padroes('avaliacao_anexos');

-- ---------------------------------------------------------------------------
-- Bloqueio de edicao apos conclusao
-- ---------------------------------------------------------------------------

create or replace function app.impedir_edicao_avaliacao_bloqueada()
returns trigger
language plpgsql
as $$
declare
  v_bloqueada timestamptz;
begin
  select a.bloqueada_em into v_bloqueada
    from avaliacoes a
   where a.id = coalesce(new.avaliacao_id, old.avaliacao_id);

  if v_bloqueada is not null and not app.is_staff() then
    raise exception 'Avaliacao concluida e bloqueada. Gere nova versao para alterar.';
  end if;

  return new;
end;
$$;

create trigger trg_avaliacao_secoes_bloqueio
  before insert or update on avaliacao_secoes
  for each row execute function app.impedir_edicao_avaliacao_bloqueada();

create trigger trg_avaliacao_comparativos_bloqueio
  before insert or update on avaliacao_comparativos
  for each row execute function app.impedir_edicao_avaliacao_bloqueada();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy avaliacao_templates_leitura on avaliacao_templates
  for select to authenticated
  using (excluido_em is null and (de_sistema or app.pertence(organizacao_id)));

create policy avaliacao_templates_insercao on avaliacao_templates
  for insert to authenticated
  with check (not de_sistema and app.tem_permissao(organizacao_id, 'avaliacao.configurar'));

create policy avaliacao_templates_atualizacao on avaliacao_templates
  for update to authenticated
  using (excluido_em is null and not de_sistema and app.tem_permissao(organizacao_id, 'avaliacao.configurar'))
  with check (app.tem_permissao(organizacao_id, 'avaliacao.configurar'));

create policy avaliacao_templates_sem_delete on avaliacao_templates
  for delete to authenticated using (false);

create policy avaliacoes_leitura on avaliacoes
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy avaliacoes_insercao on avaliacoes
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'avaliacao.criar'));

create policy avaliacoes_atualizacao on avaliacoes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'avaliacao.editar'))
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacoes_sem_delete on avaliacoes
  for delete to authenticated using (false);

create policy avaliacao_secoes_leitura on avaliacao_secoes
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy avaliacao_secoes_escrita on avaliacao_secoes
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_secoes_atualizacao on avaliacao_secoes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'avaliacao.editar'))
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_secoes_sem_delete on avaliacao_secoes
  for delete to authenticated using (false);

create policy avaliacao_comparativos_leitura on avaliacao_comparativos
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy avaliacao_comparativos_escrita on avaliacao_comparativos
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_comparativos_atualizacao on avaliacao_comparativos
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'avaliacao.editar'))
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_comparativos_sem_delete on avaliacao_comparativos
  for delete to authenticated using (false);

create policy avaliacao_anexos_leitura on avaliacao_anexos
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy avaliacao_anexos_escrita on avaliacao_anexos
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_anexos_atualizacao on avaliacao_anexos
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'avaliacao.editar'))
  with check (app.tem_permissao(organizacao_id, 'avaliacao.editar'));

create policy avaliacao_anexos_sem_delete on avaliacao_anexos
  for delete to authenticated using (false);
