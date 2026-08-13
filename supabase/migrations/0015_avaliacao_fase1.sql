-- 0015_avaliacao_fase1.sql
-- Fase 1: destrava a criacao de avaliacao tecnica de imoveis.
-- Aditiva. Nao altera nenhuma das 14 migrations anteriores. Mesmo padrao das 0013/0014.
--
-- Traz tres coisas que faltavam para criar uma avaliacao:
--   1. Um template de sistema com as 15 secoes padrao (avaliacoes.template_id e NOT NULL,
--      e nenhum template estava semeado).
--   2. Um contador de numeracao por organizacao e ano, seguro contra concorrencia.
--   3. Uma funcao que cria a avaliacao mais as 15 secoes vazias de forma atomica,
--      valida permissao e gera o numero. Exposta ao cliente por wrapper em public.

-- ---------------------------------------------------------------------------
-- 1. Template de sistema com as 15 secoes
-- ---------------------------------------------------------------------------
-- Ordem das secoes segue o fluxo de origem (steps 0..14). conteudo_inicial traz
-- os defaults de texto ja decididos no mapeamento (docs/design/avaliacao).

insert into avaliacao_templates (id, organizacao_id, codigo, nome, descricao, versao, de_sistema, ativo, estrutura)
values (
  '00000000-0000-0000-0000-0000000a1de0',
  null,
  'padrao_15_secoes',
  'Avaliacao tecnica padrao',
  '15 secoes conforme ABNT NBR 14.653.',
  1,
  true,
  true,
  jsonb_build_object(
    'versao', 1,
    'secoes', jsonb_build_array(
      jsonb_build_object('codigo', 'solicitante',         'ordem', 1,  'titulo', 'Solicitante',          'conteudo_inicial', jsonb_build_object('nacionalidade', 'brasileiro')),
      jsonb_build_object('codigo', 'avaliador',           'ordem', 2,  'titulo', 'Avaliador',            'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'finalidade',          'ordem', 3,  'titulo', 'Finalidade',           'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'objeto',              'ordem', 4,  'titulo', 'Objeto',               'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'vistoria',            'ordem', 5,  'titulo', 'Vistoria',             'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'localizacao',         'ordem', 6,  'titulo', 'Localizacao',          'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'do_imovel',           'ordem', 7,  'titulo', 'Do Imovel',            'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'situacao_documental', 'ordem', 8,  'titulo', 'Situacao Documental',  'conteudo_inicial', jsonb_build_object('descricao', 'O imovel esta devidamente registrado em nome do solicitante.')),
      jsonb_build_object('codigo', 'fatores',             'ordem', 9,  'titulo', 'Fatores',              'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'metodologia',         'ordem', 10, 'titulo', 'Metodologia',          'conteudo_inicial', jsonb_build_object('descricao', 'Esse parecer e baseado nas Normas Brasileiras - ABNT NBR 14.653.')),
      jsonb_build_object('codigo', 'valores',             'ordem', 11, 'titulo', 'Valores',              'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'conclusao',           'ordem', 12, 'titulo', 'Conclusao',            'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'liquidacao',          'ordem', 13, 'titulo', 'Liquidacao',           'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'justificativa',       'ordem', 14, 'titulo', 'Justificativa',        'conteudo_inicial', '{}'::jsonb),
      jsonb_build_object('codigo', 'consideracoes_finais','ordem', 15, 'titulo', 'Consideracoes Finais', 'conteudo_inicial', '{}'::jsonb)
    )
  )
)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 2. Contador de numeracao por organizacao e ano
-- ---------------------------------------------------------------------------
-- Interno ao schema app. Nenhum grant a authenticated: so a funcao security definer
-- abaixo o toca. Sem RLS de propósito, nao e dado de tenant exposto.

create table if not exists app.avaliacao_contador (
  organizacao_id uuid  not null references organizacoes (id),
  ano            integer not null,
  ultimo         integer not null default 0,
  primary key (organizacao_id, ano)
);

comment on table app.avaliacao_contador is
  'Sequencial de numero de avaliacao por organizacao e ano. Manipulado so por app.criar_avaliacao.';

-- ---------------------------------------------------------------------------
-- 3. Criacao atomica da avaliacao
-- ---------------------------------------------------------------------------

create or replace function app.criar_avaliacao(p_imovel_id uuid)
returns uuid
language plpgsql
security definer
set search_path = app, public, pg_catalog
as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid;
  v_membro    uuid;
  v_template  uuid;
  v_estrutura jsonb;
  v_ano       integer := extract(year from now())::integer;
  v_seq       integer;
  v_numero    text;
  v_avaliacao uuid;
  v_sec       jsonb;
begin
  if v_uid is null then
    raise exception 'Sem usuario autenticado.';
  end if;

  -- A organizacao da avaliacao e a do imovel. Valida existencia e soft delete.
  select organizacao_id into v_org
    from public.imoveis
   where id = p_imovel_id and excluido_em is null;
  if v_org is null then
    raise exception 'Imovel inexistente ou excluido.';
  end if;

  -- Autorizacao: vinculo com a org do imovel e permissao de criar avaliacao.
  if not app.pertence(v_org) then
    raise exception 'Sem vinculo com a organizacao do imovel.';
  end if;
  if not app.tem_permissao(v_org, 'avaliacao.criar') then
    raise exception 'Sem permissao avaliacao.criar.';
  end if;

  -- Responsavel padrao: o membro ativo do proprio usuario logado na org.
  v_membro := app.membro_id(v_org);
  if v_membro is null then
    raise exception 'Usuario nao e membro ativo da organizacao.';
  end if;

  -- Template de sistema com as 15 secoes, ultima versao ativa.
  select id, estrutura into v_template, v_estrutura
    from public.avaliacao_templates
   where de_sistema and codigo = 'padrao_15_secoes' and ativo and excluido_em is null
   order by versao desc
   limit 1;
  if v_template is null then
    raise exception 'Template de sistema padrao_15_secoes nao encontrado.';
  end if;

  -- Numeracao AV-{ano}-{sequencial por org}, SEGURA CONTRA CONCORRENCIA.
  -- Mecanismo: o upsert abaixo, no ramo ON CONFLICT DO UPDATE, adquire um lock de linha
  -- sobre a linha (organizacao_id, ano) do contador. Duas transacoes criando avaliacao
  -- na mesma org e ano ao mesmo tempo serializam nesse lock: a segunda espera a primeira
  -- commitar e le o valor ja incrementado. Cada uma recebe um "ultimo" distinto, entao
  -- nunca geram o mesmo numero. A unicidade em avaliacoes(organizacao_id, numero) e a
  -- rede de seguranca final.
  insert into app.avaliacao_contador (organizacao_id, ano, ultimo)
       values (v_org, v_ano, 1)
  on conflict (organizacao_id, ano)
    do update set ultimo = app.avaliacao_contador.ultimo + 1
    returning ultimo into v_seq;

  v_numero := 'AV-' || v_ano::text || '-' || lpad(v_seq::text, 4, '0');

  -- Cabecalho.
  insert into public.avaliacoes (
    organizacao_id, imovel_id, template_id, responsavel_membro_id,
    numero, situacao, criado_por
  ) values (
    v_org, p_imovel_id, v_template, v_membro,
    v_numero, 'rascunho', v_uid
  ) returning id into v_avaliacao;

  -- As 15 secoes vazias a partir da estrutura do template.
  for v_sec in select value from jsonb_array_elements(v_estrutura->'secoes')
  loop
    insert into public.avaliacao_secoes (
      organizacao_id, avaliacao_id, codigo_secao, ordem, conteudo, criado_por
    ) values (
      v_org, v_avaliacao,
      v_sec->>'codigo',
      coalesce((v_sec->>'ordem')::integer, 0),
      coalesce(v_sec->'conteudo_inicial', '{}'::jsonb),
      v_uid
    );
  end loop;

  return v_avaliacao;
end;
$$;

comment on function app.criar_avaliacao is
  'Cria a avaliacao e as 15 secoes vazias de forma atomica. Deriva a org do imovel, valida '
  'pertence e avaliacao.criar, gera o numero por org/ano com lock de linha do contador.';

grant execute on function app.criar_avaliacao(uuid) to authenticated;

-- Wrapper fino em public, exposto pelo PostgREST (que so ve public). Pass-through invoker;
-- a validacao toda fica na funcao de app.
create or replace function public.criar_avaliacao(p_imovel_id uuid)
returns uuid
language sql
security invoker
set search_path = public, pg_catalog
as $$
  select app.criar_avaliacao(p_imovel_id);
$$;

comment on function public.criar_avaliacao is
  'Wrapper fino de app.criar_avaliacao, exposto via PostgREST.';

grant execute on function public.criar_avaliacao(uuid) to authenticated;
