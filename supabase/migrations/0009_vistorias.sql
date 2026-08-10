-- 0009_vistorias.sql
-- Vistoria com persistencia, offline-first, comparativo entrada e saida,
-- assinatura multiparte e contestacao. Vinculo obrigatorio com imovel.

create table vistorias (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  imovel_id             uuid not null references imoveis (id),
  contrato_id           uuid references contratos (id),
  responsavel_membro_id uuid not null references membros (id),
  vistoria_referencia_id uuid references vistorias (id),

  numero                text not null,
  tipo                  app.tipo_vistoria not null,
  situacao              app.situacao_vistoria not null default 'rascunho',

  data_agendada         timestamptz,
  data_inicio           timestamptz,
  data_conclusao        timestamptz,

  observacoes_gerais    text,
  total_itens           integer not null default 0,
  total_nao_conforme    integer not null default 0,
  valor_ressarcimento   numeric(14, 2),

  prazo_contestacao_dias smallint not null default 7,
  contestacao_ate       timestamptz,

  chave_dispositivo     text,
  sincronizado_em       timestamptz,
  versao_local          integer not null default 1,

  hash_documento        text,
  bloqueada_em          timestamptz,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint vistorias_referencia_so_na_saida check (
    vistoria_referencia_id is null or tipo in ('saida', 'rotina')
  )
);

comment on table vistorias is
  'Vistoria de entrada, saida, rotina ou avulsa. Contrato opcional ate a Fase 4.';
comment on column vistorias.vistoria_referencia_id is
  'Vistoria de entrada usada como base do comparativo item a item.';
comment on column vistorias.chave_dispositivo is
  'Identificador do aparelho que executou em campo. Base da fila de sincronizacao.';
comment on column vistorias.versao_local is
  'Contador de versao do cliente offline. Resolve conflito de sincronizacao.';

create unique index idx_vistorias_numero on vistorias (organizacao_id, numero)
  where excluido_em is null;
create index idx_vistorias_imovel on vistorias (imovel_id) where excluido_em is null;
create index idx_vistorias_contrato on vistorias (contrato_id) where excluido_em is null;
create index idx_vistorias_situacao on vistorias (organizacao_id, situacao) where excluido_em is null;

select app.aplicar_padroes('vistorias');

-- ---------------------------------------------------------------------------

create table vistoria_ambientes (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  vistoria_id       uuid not null references vistorias (id) on delete cascade,
  ambiente_referencia_id uuid references vistoria_ambientes (id),

  nome              text not null,
  tipo_ambiente     text,
  ordem             integer not null default 0,
  observacoes       text,
  concluido         boolean not null default false,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz
);

comment on table vistoria_ambientes is 'Comodo. Equivale a Room do app atual.';

create index idx_vistoria_ambientes_vistoria on vistoria_ambientes (vistoria_id, ordem)
  where excluido_em is null;

select app.aplicar_padroes('vistoria_ambientes');

-- ---------------------------------------------------------------------------

create table vistoria_itens (
  id                    uuid primary key default gen_random_uuid(),
  organizacao_id        uuid not null references organizacoes (id),
  vistoria_id           uuid not null references vistorias (id) on delete cascade,
  ambiente_id           uuid not null references vistoria_ambientes (id) on delete cascade,
  item_referencia_id    uuid references vistoria_itens (id),

  nome                  text not null,
  categoria             text,
  ordem                 integer not null default 0,
  situacao              app.situacao_item_vistoria not null default 'pendente',

  descricao_tecnica     text,
  descricao_gerada_ia   boolean not null default false,
  observacao_manual     text,
  transcricao_voz       text,

  houve_alteracao       boolean,
  avaria_descricao      text,
  valor_ressarcimento   numeric(14, 2),
  responsavel_avaria    text,

  foto_obrigatoria      boolean not null default true,
  total_fotos           integer not null default 0,

  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  criado_por            uuid,
  atualizado_por        uuid,
  excluido_em           timestamptz,

  constraint vistoria_itens_responsavel check (
    responsavel_avaria is null
    or responsavel_avaria in ('inquilino', 'proprietario', 'desgaste_natural', 'indefinido')
  )
);

comment on table vistoria_itens is
  'Item vistoriado. item_referencia_id liga ao mesmo item na vistoria de entrada.';
comment on column vistoria_itens.valor_ressarcimento is
  'Calculado a partir da tabela de precificacao de avarias da organizacao.';

create index idx_vistoria_itens_vistoria on vistoria_itens (vistoria_id) where excluido_em is null;
create index idx_vistoria_itens_ambiente on vistoria_itens (ambiente_id, ordem) where excluido_em is null;
create index idx_vistoria_itens_referencia on vistoria_itens (item_referencia_id) where excluido_em is null;

select app.aplicar_padroes('vistoria_itens');

-- ---------------------------------------------------------------------------

create table vistoria_fotos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  vistoria_id       uuid not null references vistorias (id) on delete cascade,
  ambiente_id       uuid references vistoria_ambientes (id) on delete cascade,
  item_id           uuid references vistoria_itens (id) on delete cascade,
  foto_referencia_id uuid references vistoria_fotos (id),

  caminho_storage   text not null,
  nome_original     text,
  orientacao        text not null default 'horizontal',
  angulo            text,
  legenda           text,
  ordem             integer not null default 0,

  capturada_em      timestamptz,
  latitude          numeric(10, 7),
  longitude         numeric(10, 7),
  hash_arquivo      text,
  marcacoes_ia      jsonb not null default '[]'::jsonb,
  sincronizada_em   timestamptz,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint vistoria_fotos_orientacao check (orientacao in ('horizontal', 'vertical')),
  constraint vistoria_fotos_vinculo check (ambiente_id is not null or item_id is not null)
);

comment on table vistoria_fotos is
  'Foto de vistoria. foto_referencia_id pareia o mesmo angulo entre entrada e saida.';
comment on column vistoria_fotos.marcacoes_ia is
  'Caixas delimitadoras de avaria detectada pela IA de visao.';
comment on column vistoria_fotos.hash_arquivo is
  'Prova de integridade da imagem. Base juridica em contestacao.';

create index idx_vistoria_fotos_vistoria on vistoria_fotos (vistoria_id) where excluido_em is null;
create index idx_vistoria_fotos_item on vistoria_fotos (item_id, ordem) where excluido_em is null;

select app.aplicar_padroes('vistoria_fotos');

-- ---------------------------------------------------------------------------

create table vistoria_assinaturas (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  vistoria_id       uuid not null references vistorias (id) on delete cascade,
  pessoa_id         uuid references pessoas (id),
  membro_id         uuid references membros (id),

  papel             text not null,
  ordem             smallint not null default 1,
  nome_signatario   text not null,
  documento_signatario text,
  email_signatario  citext,

  token             text,
  enviado_em        timestamptz,
  assinado_em       timestamptz,
  recusado_em       timestamptz,
  motivo_recusa     text,
  ip_assinatura     inet,
  user_agent        text,
  hash_assinatura   text,
  provedor_externo  text,
  referencia_externa text,

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint vistoria_assinaturas_signatario check (pessoa_id is not null or membro_id is not null),
  constraint vistoria_assinaturas_papel check (
    papel in ('vistoriador', 'proprietario', 'inquilino', 'fiador', 'testemunha', 'imobiliaria')
  )
);

comment on table vistoria_assinaturas is 'Assinatura multiparte com ordem configuravel e trilha de evidencia.';

create index idx_vistoria_assinaturas_vistoria on vistoria_assinaturas (vistoria_id, ordem)
  where excluido_em is null;

select app.aplicar_padroes('vistoria_assinaturas');

-- ---------------------------------------------------------------------------

create table vistoria_contestacoes (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  vistoria_id       uuid not null references vistorias (id) on delete cascade,
  item_id           uuid references vistoria_itens (id),
  pessoa_id         uuid not null references pessoas (id),

  descricao         text not null,
  situacao          text not null default 'aberta',
  resposta          text,
  respondido_por    uuid references membros (id),
  respondido_em     timestamptz,
  valor_original    numeric(14, 2),
  valor_ajustado    numeric(14, 2),

  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  criado_por        uuid,
  atualizado_por    uuid,
  excluido_em       timestamptz,

  constraint vistoria_contestacoes_situacao check (
    situacao in ('aberta', 'em_analise', 'aceita', 'parcialmente_aceita', 'recusada', 'expirada')
  )
);

comment on table vistoria_contestacoes is
  'Contestacao estruturada pelo inquilino. Nenhum concorrente pesquisado entrega isso.';

create index idx_vistoria_contestacoes_vistoria on vistoria_contestacoes (vistoria_id)
  where excluido_em is null;

select app.aplicar_padroes('vistoria_contestacoes');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy vistorias_leitura on vistorias
  for select to authenticated
  using (excluido_em is null and app.pertence(organizacao_id));

create policy vistorias_insercao on vistorias
  for insert to authenticated
  with check (app.tem_permissao(organizacao_id, 'vistoria.criar'));

create policy vistorias_atualizacao on vistorias
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'vistoria.editar'))
  with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));

create policy vistorias_sem_delete on vistorias
  for delete to authenticated using (false);

create policy vistoria_ambientes_leitura on vistoria_ambientes
  for select to authenticated using (excluido_em is null and app.pertence(organizacao_id));
create policy vistoria_ambientes_insercao on vistoria_ambientes
  for insert to authenticated with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_ambientes_atualizacao on vistoria_ambientes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'vistoria.editar'))
  with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_ambientes_sem_delete on vistoria_ambientes
  for delete to authenticated using (false);

create policy vistoria_itens_leitura on vistoria_itens
  for select to authenticated using (excluido_em is null and app.pertence(organizacao_id));
create policy vistoria_itens_insercao on vistoria_itens
  for insert to authenticated with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_itens_atualizacao on vistoria_itens
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'vistoria.editar'))
  with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_itens_sem_delete on vistoria_itens
  for delete to authenticated using (false);

create policy vistoria_fotos_leitura on vistoria_fotos
  for select to authenticated using (excluido_em is null and app.pertence(organizacao_id));
create policy vistoria_fotos_insercao on vistoria_fotos
  for insert to authenticated with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_fotos_atualizacao on vistoria_fotos
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'vistoria.editar'))
  with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_fotos_sem_delete on vistoria_fotos
  for delete to authenticated using (false);

create policy vistoria_assinaturas_leitura on vistoria_assinaturas
  for select to authenticated
  using (
    excluido_em is null
    and (
      app.pertence(organizacao_id)
      or pessoa_id in (select id from pessoas where perfil_id = auth.uid())
    )
  );
create policy vistoria_assinaturas_insercao on vistoria_assinaturas
  for insert to authenticated with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_assinaturas_atualizacao on vistoria_assinaturas
  for update to authenticated
  using (
    excluido_em is null
    and (
      app.tem_permissao(organizacao_id, 'vistoria.editar')
      or pessoa_id in (select id from pessoas where perfil_id = auth.uid())
    )
  )
  with check (true);
create policy vistoria_assinaturas_sem_delete on vistoria_assinaturas
  for delete to authenticated using (false);

create policy vistoria_contestacoes_leitura on vistoria_contestacoes
  for select to authenticated
  using (
    excluido_em is null
    and (
      app.pertence(organizacao_id)
      or pessoa_id in (select id from pessoas where perfil_id = auth.uid())
    )
  );
create policy vistoria_contestacoes_insercao on vistoria_contestacoes
  for insert to authenticated
  with check (
    app.pertence(organizacao_id)
    or pessoa_id in (select id from pessoas where perfil_id = auth.uid())
  );
create policy vistoria_contestacoes_atualizacao on vistoria_contestacoes
  for update to authenticated
  using (excluido_em is null and app.tem_permissao(organizacao_id, 'vistoria.editar'))
  with check (app.tem_permissao(organizacao_id, 'vistoria.editar'));
create policy vistoria_contestacoes_sem_delete on vistoria_contestacoes
  for delete to authenticated using (false);
