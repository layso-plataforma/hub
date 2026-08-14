-- ---------------------------------------------------------------------------
-- 0016_avaliacao_solicitante.sql
-- Lote 2b da avaliacao tecnica: vinculo atomico do Solicitante.
--
-- A secao Solicitante nao e so jsonb. O solicitante e uma pessoa (entidade de
-- CRM): vincular toca duas tabelas relacionadas, pessoas e a FK em avaliacoes.
-- Como o PostgREST faz uma escrita por request, a atomicidade vem desta funcao,
-- mesmo padrao de criar_avaliacao (0015). Aditiva: so cria funcao nova, nao
-- altera tabela nem migration existente. Endereco do solicitante fica no jsonb
-- da secao por enquanto; nao grava em pessoas.endereco_id nesta rodada.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 1. Upsert atomico da pessoa solicitante + FK na avaliacao
-- ---------------------------------------------------------------------------

create or replace function app.salvar_solicitante(p_avaliacao_id uuid, p_pessoa jsonb)
returns uuid
language plpgsql
security definer
set search_path = app, public, pg_catalog
as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid;
  v_bloqueada timestamptz;
  v_nome      text;
  v_documento text;
  v_pessoa_id uuid;
begin
  if v_uid is null then
    raise exception 'Sem usuario autenticado.';
  end if;

  -- A org e a da avaliacao. Valida existencia e soft delete, e le o bloqueio.
  select organizacao_id, bloqueada_em into v_org, v_bloqueada
    from public.avaliacoes
   where id = p_avaliacao_id and excluido_em is null;
  if v_org is null then
    raise exception 'Avaliacao inexistente ou excluida.';
  end if;

  -- Documento probatorio bloqueado: nao muda o solicitante de avaliacao ja emitida.
  -- Espelha o trigger impedir_edicao_avaliacao_bloqueada (0008), que nao cobre avaliacoes.
  if v_bloqueada is not null and not app.is_staff() then
    raise exception 'Avaliacao concluida e bloqueada. Gere nova versao para alterar.';
  end if;

  -- Autorizacao: vinculo com a org e permissao de editar avaliacao.
  if not app.pertence(v_org) then
    raise exception 'Sem vinculo com a organizacao.';
  end if;
  if not app.tem_permissao(v_org, 'avaliacao.editar') then
    raise exception 'Sem permissao avaliacao.editar.';
  end if;

  -- Identidade minima. CPF, so digitos, e a chave natural da pessoa no tenant.
  v_nome := nullif(btrim(coalesce(p_pessoa->>'nome', '')), '');
  v_documento := nullif(regexp_replace(coalesce(p_pessoa->>'cpf', ''), '\D', '', 'g'), '');
  if v_nome is null then
    raise exception 'Nome do solicitante obrigatorio.';
  end if;
  if v_documento is null then
    raise exception 'CPF do solicitante obrigatorio.';
  end if;

  -- Upsert por (organizacao_id, documento): reusa a pessoa do CRM com o mesmo CPF
  -- na org, ou cria. Casa com o indice parcial idx_pessoas_documento_org.
  insert into public.pessoas (
    organizacao_id, tipo, nome, documento, documento_secundario,
    estado_civil, nacionalidade, profissao, criado_por, atualizado_por
  ) values (
    v_org, 'fisica', v_nome, v_documento,
    nullif(btrim(coalesce(p_pessoa->>'rg', '')), ''),
    nullif(btrim(coalesce(p_pessoa->>'estado_civil', '')), ''),
    coalesce(nullif(btrim(coalesce(p_pessoa->>'nacionalidade', '')), ''), 'brasileira'),
    nullif(btrim(coalesce(p_pessoa->>'profissao', '')), ''),
    v_uid, v_uid
  )
  on conflict (organizacao_id, documento) where excluido_em is null and documento is not null
  do update set
    nome                 = excluded.nome,
    documento_secundario = excluded.documento_secundario,
    estado_civil         = excluded.estado_civil,
    nacionalidade        = excluded.nacionalidade,
    profissao            = excluded.profissao,
    atualizado_por       = v_uid,
    atualizado_em        = now()
  returning id into v_pessoa_id;

  -- Seta a FK na avaliacao. Mesma transacao: a pessoa e o vinculo caem juntos ou nada.
  update public.avaliacoes
     set solicitante_pessoa_id = v_pessoa_id,
         atualizado_por        = v_uid,
         atualizado_em         = now()
   where id = p_avaliacao_id;

  return v_pessoa_id;
end;
$$;

comment on function app.salvar_solicitante is
  'Vincula o solicitante a avaliacao de forma atomica: upsert em pessoas por (org, documento) '
  'e seta avaliacoes.solicitante_pessoa_id. Valida usuario, bloqueio, pertence e avaliacao.editar. '
  'Endereco do solicitante fica no jsonb da secao, nao em pessoas.endereco_id nesta fase.';

grant execute on function app.salvar_solicitante(uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Wrapper fino em public, exposto pelo PostgREST (que so ve public).
--    Pass-through invoker; a validacao toda fica na funcao de app.
-- ---------------------------------------------------------------------------

create or replace function public.salvar_solicitante(p_avaliacao_id uuid, p_pessoa jsonb)
returns uuid
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.salvar_solicitante(p_avaliacao_id, p_pessoa);
$$;

comment on function public.salvar_solicitante is
  'Wrapper fino de app.salvar_solicitante, exposto via PostgREST.';

grant execute on function public.salvar_solicitante(uuid, jsonb) to authenticated;
