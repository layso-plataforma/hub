-- 0010_eventos_auditoria.sql
-- Timeline de negocio append-only. Um evento aparece na linha do tempo de
-- varias entidades sem duplicar registro. Auditoria tecnica fica separada.

create table eventos (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  autor_membro_id   uuid references membros (id),
  autor_pessoa_id   uuid references pessoas (id),

  tipo              app.tipo_evento not null,
  canal             text,
  titulo            text not null,
  corpo             text,
  ocorrido_em       timestamptz not null default now(),
  automatico        boolean not null default false,
  visivel_no_portal boolean not null default false,
  dados             jsonb not null default '{}'::jsonb,

  criado_em         timestamptz not null default now(),
  criado_por        uuid,

  constraint eventos_canal check (
    canal is null or canal in ('sistema', 'whatsapp', 'email', 'telefone', 'presencial', 'portal', 'app')
  )
);

comment on table eventos is
  'Linha do tempo de negocio. Append-only. Sem update, sem delete, sem soft delete.';
comment on column eventos.automatico is 'Gerado pelo sistema, nao por acao humana direta.';

create index idx_eventos_organizacao on eventos (organizacao_id, ocorrido_em desc);
create index idx_eventos_tipo on eventos (organizacao_id, tipo, ocorrido_em desc);
create index idx_eventos_dados on eventos using gin (dados);

alter table eventos enable row level security;
alter table eventos force row level security;

create trigger trg_eventos_criado_por before insert on eventos
  for each row execute function app.set_criado_por();

-- ---------------------------------------------------------------------------

create table evento_vinculos (
  evento_id       uuid not null references eventos (id) on delete cascade,
  organizacao_id  uuid not null references organizacoes (id),

  imovel_id       uuid references imoveis (id),
  pessoa_id       uuid references pessoas (id),
  contrato_id     uuid references contratos (id),
  avaliacao_id    uuid references avaliacoes (id),
  vistoria_id     uuid references vistorias (id),
  membro_id       uuid references membros (id),

  papel_vinculo   text,
  criado_em       timestamptz not null default now(),

  constraint evento_vinculos_exatamente_um check (
    (imovel_id is not null)::int
    + (pessoa_id is not null)::int
    + (contrato_id is not null)::int
    + (avaliacao_id is not null)::int
    + (vistoria_id is not null)::int
    + (membro_id is not null)::int = 1
  )
);

comment on table evento_vinculos is
  'Junction da timeline. FK explicita por entidade. Sem coluna generica entidade_id.';

create unique index idx_evento_vinculo_imovel on evento_vinculos (evento_id, imovel_id)
  where imovel_id is not null;
create unique index idx_evento_vinculo_pessoa on evento_vinculos (evento_id, pessoa_id)
  where pessoa_id is not null;
create index idx_evento_vinculos_imovel on evento_vinculos (imovel_id);
create index idx_evento_vinculos_pessoa on evento_vinculos (pessoa_id);
create index idx_evento_vinculos_contrato on evento_vinculos (contrato_id);
create index idx_evento_vinculos_vistoria on evento_vinculos (vistoria_id);
create index idx_evento_vinculos_avaliacao on evento_vinculos (avaliacao_id);

alter table evento_vinculos enable row level security;
alter table evento_vinculos force row level security;

-- ---------------------------------------------------------------------------

create table auditoria (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid references organizacoes (id),
  perfil_id         uuid,

  tabela            text not null,
  registro_id       uuid not null,
  operacao          text not null,
  valores_antes     jsonb,
  valores_depois    jsonb,
  campos_alterados  text[],
  ip                inet,
  user_agent        text,
  ocorrido_em       timestamptz not null default now(),

  constraint auditoria_operacao check (operacao in ('insert', 'update', 'delete', 'soft_delete'))
);

comment on table auditoria is
  'Trilha tecnica de alteracao de campo. Nao alimenta a timeline de negocio.';

create index idx_auditoria_registro on auditoria (tabela, registro_id, ocorrido_em desc);
create index idx_auditoria_organizacao on auditoria (organizacao_id, ocorrido_em desc);

alter table auditoria enable row level security;
alter table auditoria force row level security;

create or replace function app.registrar_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_org uuid;
  v_antes jsonb;
  v_depois jsonb;
  v_campos text[];
  v_operacao text;
  v_registro uuid;
begin
  if tg_op = 'INSERT' then
    v_depois := to_jsonb(new);
    v_operacao := 'insert';
  elsif tg_op = 'UPDATE' then
    v_antes := to_jsonb(old);
    v_depois := to_jsonb(new);
    v_operacao := case
      when old.excluido_em is null and new.excluido_em is not null then 'soft_delete'
      else 'update'
    end;
    select array_agg(chave) into v_campos
      from jsonb_each(v_depois) as d(chave, valor)
     where v_antes -> d.chave is distinct from d.valor
       and d.chave not in ('atualizado_em', 'atualizado_por');
    if v_campos is null then
      return null;
    end if;
  else
    v_antes := to_jsonb(old);
    v_operacao := 'delete';
  end if;

  v_org := coalesce(v_depois ->> 'organizacao_id', v_antes ->> 'organizacao_id')::uuid;
  v_registro := coalesce(v_depois ->> 'id', v_antes ->> 'id')::uuid;

  insert into auditoria (
    organizacao_id, perfil_id, tabela, registro_id,
    operacao, valores_antes, valores_depois, campos_alterados
  )
  values (
    v_org,
    auth.uid(),
    tg_table_name,
    v_registro,
    v_operacao,
    v_antes,
    v_depois,
    v_campos
  );

  return null;
end;
$$;

comment on function app.registrar_auditoria is
  'Trigger after. Instalar nas tabelas sensiveis. Nao instalar em tabelas de alto volume de escrita.';

create trigger trg_auditoria_organizacoes after insert or update on organizacoes
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_membros after insert or update on membros
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_papeis after insert or update on papeis
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_imoveis after insert or update on imoveis
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_pessoas after insert or update on pessoas
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_contratos after insert or update on contratos
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_avaliacoes after insert or update on avaliacoes
  for each row execute function app.registrar_auditoria();
create trigger trg_auditoria_vistorias after insert or update on vistorias
  for each row execute function app.registrar_auditoria();

-- ---------------------------------------------------------------------------

create table notificacoes (
  id                uuid primary key default gen_random_uuid(),
  organizacao_id    uuid not null references organizacoes (id),
  destinatario_perfil_id uuid not null references perfis (id),

  tipo              text not null,
  titulo            text not null,
  corpo             text,
  url_destino       text,
  prioridade        smallint not null default 3,
  lida_em           timestamptz,
  dados             jsonb not null default '{}'::jsonb,

  criado_em         timestamptz not null default now(),
  criado_por        uuid
);

comment on table notificacoes is 'Notificacao in-app. Sem soft delete, expurgo por rotina.';

create index idx_notificacoes_destinatario on notificacoes (destinatario_perfil_id, criado_em desc)
  where lida_em is null;

alter table notificacoes enable row level security;
alter table notificacoes force row level security;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

create policy eventos_leitura on eventos
  for select to authenticated using (app.pertence(organizacao_id));

create policy eventos_insercao on eventos
  for insert to authenticated with check (app.pertence(organizacao_id));

create policy eventos_sem_update on eventos
  for update to authenticated using (false);

create policy eventos_sem_delete on eventos
  for delete to authenticated using (false);

create policy evento_vinculos_leitura on evento_vinculos
  for select to authenticated using (app.pertence(organizacao_id));

create policy evento_vinculos_insercao on evento_vinculos
  for insert to authenticated with check (app.pertence(organizacao_id));

create policy evento_vinculos_sem_update on evento_vinculos
  for update to authenticated using (false);

create policy evento_vinculos_sem_delete on evento_vinculos
  for delete to authenticated using (false);

create policy auditoria_leitura on auditoria
  for select to authenticated
  using (app.is_staff() or app.tem_permissao(organizacao_id, 'auditoria.ver'));

create policy auditoria_sem_escrita on auditoria
  for all to authenticated using (false) with check (false);

create policy notificacoes_leitura on notificacoes
  for select to authenticated
  using (destinatario_perfil_id = auth.uid() or app.is_staff());

create policy notificacoes_atualizacao on notificacoes
  for update to authenticated
  using (destinatario_perfil_id = auth.uid())
  with check (destinatario_perfil_id = auth.uid());

create policy notificacoes_insercao on notificacoes
  for insert to authenticated with check (app.pertence(organizacao_id));

create policy notificacoes_sem_delete on notificacoes
  for delete to authenticated using (false);
