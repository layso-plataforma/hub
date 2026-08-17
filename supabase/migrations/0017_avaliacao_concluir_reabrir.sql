-- ---------------------------------------------------------------------------
-- 0017_avaliacao_concluir_reabrir.sql
-- Etapa 3, Lote 3.1 da avaliacao tecnica: finalizar e reabrir.
--
-- Finalizar nao e um update simples. E transicao de estado de documento
-- probatorio: exige a permissao especifica avaliacao.concluir (a policy de
-- update de avaliacoes so pede avaliacao.editar, fraca demais para isto),
-- valida no banco que TODAS as secoes estao concluidas, e seta situacao e
-- bloqueada_em juntos (meio-estado e pior que nenhum). O trigger de bloqueio
-- (0008) ja impede editar secoes quando bloqueada_em nao e nulo; estas funcoes
-- sao a porta de entrada e de saida desse estado.
--
-- Reabrir volta a rascunho e registra a reabertura (peso juridico: sem
-- versionamento ainda, a auditoria fica em avaliacoes.reaberturas; ver
-- docs/BACKLOG.md, "Versionamento antes de distribuir documento reaberto").
--
-- Aditiva: uma coluna nova e duas funcoes. Nao altera tabela nem migration
-- fechada. SECURITY DEFINER, com os checks de permissao feitos aqui dentro.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 1. Coluna de auditoria das reaberturas (append-only via app.reabrir_avaliacao)
-- ---------------------------------------------------------------------------

alter table public.avaliacoes
  add column if not exists reaberturas jsonb not null default '[]'::jsonb;

comment on column public.avaliacoes.reaberturas is
  'Trilha de auditoria das reaberturas: [{por, em}]. Append-only por app.reabrir_avaliacao.';

-- ---------------------------------------------------------------------------
-- 2. Concluir: valida permissao e completude, congela o documento
-- ---------------------------------------------------------------------------

create or replace function app.concluir_avaliacao(p_avaliacao_id uuid)
returns void
language plpgsql
security definer
set search_path = app, public, pg_catalog
as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid;
  v_bloqueada timestamptz;
  v_pendentes int;
begin
  if v_uid is null then
    raise exception 'Sem usuario autenticado.';
  end if;

  select organizacao_id, bloqueada_em into v_org, v_bloqueada
    from public.avaliacoes
   where id = p_avaliacao_id and excluido_em is null;
  if v_org is null then
    raise exception 'Avaliacao inexistente ou excluida.';
  end if;

  -- Idempotencia: ja concluida nao reconclui.
  if v_bloqueada is not null then
    raise exception 'Avaliacao ja concluida e bloqueada.';
  end if;

  -- Autorizacao: vinculo com a org e a permissao especifica de concluir.
  if not app.pertence(v_org) then
    raise exception 'Sem vinculo com a organizacao.';
  end if;
  if not app.tem_permissao(v_org, 'avaliacao.concluir') then
    raise exception 'Sem permissao avaliacao.concluir.';
  end if;

  -- Gate de completude: nenhuma secao pode estar pendente. A coluna concluida
  -- e a verdade persistida (o editor deriva de validar e grava por secao).
  select count(*) into v_pendentes
    from public.avaliacao_secoes
   where avaliacao_id = p_avaliacao_id
     and excluido_em is null
     and concluida = false;
  if v_pendentes > 0 then
    raise exception 'Avaliacao incompleta: % secao(oes) pendente(s).', v_pendentes;
  end if;

  update public.avaliacoes
     set situacao      = 'concluida',
         bloqueada_em  = now(),
         atualizado_por = v_uid,
         atualizado_em  = now()
   where id = p_avaliacao_id;
end;
$$;

comment on function app.concluir_avaliacao is
  'Finaliza: exige avaliacao.concluir e 100% das secoes concluidas; seta situacao=concluida + bloqueada_em juntos.';

-- ---------------------------------------------------------------------------
-- 3. Reabrir: destrava, volta a rascunho, registra a reabertura
-- ---------------------------------------------------------------------------

create or replace function app.reabrir_avaliacao(p_avaliacao_id uuid)
returns void
language plpgsql
security definer
set search_path = app, public, pg_catalog
as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid;
  v_bloqueada timestamptz;
begin
  if v_uid is null then
    raise exception 'Sem usuario autenticado.';
  end if;

  select organizacao_id, bloqueada_em into v_org, v_bloqueada
    from public.avaliacoes
   where id = p_avaliacao_id and excluido_em is null;
  if v_org is null then
    raise exception 'Avaliacao inexistente ou excluida.';
  end if;

  if v_bloqueada is null then
    raise exception 'Avaliacao nao esta concluida.';
  end if;

  if not app.pertence(v_org) then
    raise exception 'Sem vinculo com a organizacao.';
  end if;
  if not app.tem_permissao(v_org, 'avaliacao.concluir') then
    raise exception 'Sem permissao avaliacao.concluir.';
  end if;

  update public.avaliacoes
     set situacao       = 'rascunho',
         bloqueada_em   = null,
         reaberturas    = reaberturas || jsonb_build_object('por', v_uid, 'em', now()),
         atualizado_por = v_uid,
         atualizado_em  = now()
   where id = p_avaliacao_id;
end;
$$;

comment on function app.reabrir_avaliacao is
  'Reabre concluida: exige avaliacao.concluir; volta a rascunho, limpa bloqueada_em, registra a reabertura em reaberturas.';

-- ---------------------------------------------------------------------------
-- 4. Grants: so authenticated executa; nunca anon nem public.
-- ---------------------------------------------------------------------------

revoke all on function app.concluir_avaliacao(uuid) from public;
revoke all on function app.reabrir_avaliacao(uuid) from public;
grant execute on function app.concluir_avaliacao(uuid) to authenticated;
grant execute on function app.reabrir_avaliacao(uuid) to authenticated;
