-- 0001_fundacao.sql
-- Extensoes, schema de apoio, tipos e funcoes utilitarias.
-- Nada de dominio aqui. Somente base.

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists btree_gist;

create schema if not exists app;
comment on schema app is 'Funcoes de apoio, RLS e utilitarios. Nao contem tabelas de dominio.';

revoke all on schema app from public, anon, authenticated;
grant usage on schema app to authenticated, anon, service_role;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type app.tipo_organizacao as enum (
  'imobiliaria',
  'corretor_autonomo',
  'avaliador',
  'construtora',
  'filial'
);

create type app.situacao_organizacao as enum (
  'ativa',
  'suspensa',
  'cancelada',
  'trial'
);

create type app.situacao_membro as enum (
  'convidado',
  'ativo',
  'suspenso',
  'removido'
);

create type app.tipo_pessoa as enum (
  'fisica',
  'juridica'
);

create type app.vinculo_pessoa as enum (
  'cliente',
  'proprietario',
  'inquilino',
  'fiador',
  'corretor_externo',
  'solicitante',
  'fornecedor',
  'testemunha'
);

create type app.tipo_imovel as enum (
  'apartamento',
  'casa',
  'terreno',
  'sala_comercial',
  'loja',
  'galpao',
  'sitio',
  'fazenda',
  'chacara',
  'predio',
  'garagem',
  'outro'
);

create type app.situacao_imovel as enum (
  'rascunho',
  'disponivel',
  'reservado',
  'em_negociacao',
  'alugado',
  'vendido',
  'inativo'
);

create type app.origem_imovel as enum (
  'avaliacao',
  'vistoria',
  'captacao',
  'carteira',
  'importacao'
);

create type app.finalidade_imovel as enum (
  'venda',
  'locacao',
  'venda_e_locacao',
  'nenhuma'
);

create type app.situacao_avaliacao as enum (
  'rascunho',
  'em_revisao',
  'concluida',
  'cancelada'
);

create type app.tipo_vistoria as enum (
  'entrada',
  'saida',
  'rotina',
  'avulsa'
);

create type app.situacao_vistoria as enum (
  'rascunho',
  'em_execucao',
  'aguardando_sincronizacao',
  'concluida',
  'em_contestacao',
  'encerrada',
  'cancelada'
);

create type app.situacao_item_vistoria as enum (
  'conforme',
  'nao_conforme',
  'pendente',
  'nao_aplicavel'
);

create type app.tipo_contrato as enum (
  'locacao_residencial',
  'locacao_comercial',
  'locacao_temporada',
  'venda',
  'administracao'
);

create type app.situacao_contrato as enum (
  'rascunho',
  'aguardando_assinatura',
  'vigente',
  'encerrado',
  'rescindido',
  'cancelado'
);

create type app.situacao_assinatura as enum (
  'trial',
  'ativa',
  'inadimplente',
  'suspensa',
  'cancelada'
);

create type app.modalidade_ia as enum (
  'texto',
  'visao',
  'voz',
  'embedding'
);

create type app.tipo_evento as enum (
  'criacao',
  'alteracao_situacao',
  'nota',
  'ligacao',
  'mensagem',
  'email',
  'visita',
  'proposta',
  'documento',
  'avaliacao',
  'vistoria',
  'financeiro',
  'sistema'
);

-- ---------------------------------------------------------------------------
-- Funcoes de contexto
-- ---------------------------------------------------------------------------

create or replace function app.uid()
returns uuid
language sql
stable
as $$
  select auth.uid();
$$;

comment on function app.uid is 'Identificador do usuario autenticado.';

create or replace function app.claims()
returns jsonb
language sql
stable
as $$
  select coalesce(auth.jwt(), '{}'::jsonb);
$$;

create or replace function app.is_staff()
returns boolean
language sql
stable
as $$
  select coalesce(
    (app.claims() -> 'app_metadata' ->> 'staff_plataforma')::boolean,
    false
  );
$$;

comment on function app.is_staff is
  'Staff da plataforma. Vem por claim de JWT. Nunca por linha em membros.';

-- ---------------------------------------------------------------------------
-- Trigger de atualizado_em
-- ---------------------------------------------------------------------------

create or replace function app.set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := coalesce(app.uid(), new.atualizado_por);
  return new;
end;
$$;

create or replace function app.set_criado_por()
returns trigger
language plpgsql
as $$
begin
  new.criado_por := coalesce(new.criado_por, app.uid());
  new.atualizado_por := coalesce(new.atualizado_por, app.uid());
  return new;
end;
$$;

-- Aplicador de padrao. Evita repeticao nas migrations seguintes.
create or replace function app.aplicar_padroes(p_tabela regclass)
returns void
language plpgsql
as $$
declare
  v_nome text := replace(p_tabela::text, '.', '_');
begin
  execute format('alter table %s enable row level security', p_tabela);
  execute format('alter table %s force row level security', p_tabela);

  execute format(
    'create trigger trg_%s_criado_por before insert on %s
       for each row execute function app.set_criado_por()',
    v_nome, p_tabela
  );

  execute format(
    'create trigger trg_%s_atualizado_em before update on %s
       for each row execute function app.set_atualizado_em()',
    v_nome, p_tabela
  );
end;
$$;

comment on function app.aplicar_padroes is
  'Habilita RLS forcada e instala triggers de auditoria de coluna.';
