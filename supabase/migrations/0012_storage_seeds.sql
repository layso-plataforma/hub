-- 0012_storage_seeds.sql
-- Buckets com path prefixado por organizacao, catalogo de permissoes,
-- papeis de sistema e funcao de soft delete.

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('imoveis', 'imoveis', false, 26214400),
  ('vistorias', 'vistorias', false, 26214400),
  ('avaliacoes', 'avaliacoes', false, 26214400),
  ('documentos', 'documentos', false, 52428800),
  ('publico', 'publico', true, 10485760)
on conflict (id) do nothing;

-- Convencao de path obrigatoria: {organizacao_id}/{entidade_id}/{arquivo}

create or replace function app.organizacao_do_caminho(p_caminho text)
returns uuid
language plpgsql
immutable
as $$
declare
  v_prefixo text := split_part(p_caminho, '/', 1);
begin
  if v_prefixo !~ '^[0-9a-fA-F-]{36}$' then
    return null;
  end if;
  return v_prefixo::uuid;
exception when others then
  return null;
end;
$$;

comment on function app.organizacao_do_caminho is
  'Extrai o tenant do primeiro segmento do path. Retorna nulo se o path nao seguir a convencao.';

create policy storage_leitura_por_tenant on storage.objects
  for select to authenticated
  using (
    bucket_id in ('imoveis', 'vistorias', 'avaliacoes', 'documentos')
    and app.pertence(app.organizacao_do_caminho(name))
  );

create policy storage_insercao_por_tenant on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('imoveis', 'vistorias', 'avaliacoes', 'documentos')
    and app.pertence(app.organizacao_do_caminho(name))
  );

create policy storage_atualizacao_por_tenant on storage.objects
  for update to authenticated
  using (
    bucket_id in ('imoveis', 'vistorias', 'avaliacoes', 'documentos')
    and app.pertence(app.organizacao_do_caminho(name))
  );

create policy storage_delete_por_tenant on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('imoveis', 'vistorias', 'avaliacoes', 'documentos')
    and app.pertence(app.organizacao_do_caminho(name))
  );

-- ---------------------------------------------------------------------------
-- Catalogo de permissoes
-- ---------------------------------------------------------------------------

insert into permissoes (codigo, modulo, rotulo) values
  ('organizacao.ver',            'organizacao', 'Ver dados da organizacao'),
  ('organizacao.editar',         'organizacao', 'Editar dados da organizacao'),
  ('membro.convidar',            'organizacao', 'Convidar membro'),
  ('membro.editar',              'organizacao', 'Editar membro'),
  ('papel.gerenciar',            'organizacao', 'Gerenciar papeis e permissoes'),
  ('assinatura.gerenciar',       'organizacao', 'Gerenciar assinatura e pagamento'),
  ('auditoria.ver',              'organizacao', 'Ver trilha de auditoria'),

  ('pessoa.ver',                 'pessoas', 'Ver pessoas'),
  ('pessoa.editar',              'pessoas', 'Criar e editar pessoas'),
  ('pessoa.excluir',             'pessoas', 'Excluir pessoas'),

  ('imovel.ver',                 'imoveis', 'Ver imoveis'),
  ('imovel.criar',               'imoveis', 'Criar imovel'),
  ('imovel.editar',              'imoveis', 'Editar imovel'),
  ('imovel.excluir',             'imoveis', 'Excluir imovel'),
  ('imovel.publicar',            'imoveis', 'Publicar imovel no site'),
  ('imovel.ver_todos',           'imoveis', 'Ver imoveis de todos os membros'),

  ('contrato.ver',               'locacao', 'Ver contratos'),
  ('contrato.criar',             'locacao', 'Criar contrato'),
  ('contrato.editar',            'locacao', 'Editar contrato'),

  ('avaliacao.ver',              'avaliacao', 'Ver avaliacoes'),
  ('avaliacao.criar',            'avaliacao', 'Criar avaliacao'),
  ('avaliacao.editar',           'avaliacao', 'Editar avaliacao'),
  ('avaliacao.concluir',         'avaliacao', 'Concluir e bloquear avaliacao'),
  ('avaliacao.configurar',       'avaliacao', 'Gerenciar templates de avaliacao'),

  ('vistoria.ver',               'vistoria', 'Ver vistorias'),
  ('vistoria.criar',             'vistoria', 'Criar vistoria'),
  ('vistoria.editar',            'vistoria', 'Editar vistoria'),
  ('vistoria.concluir',          'vistoria', 'Concluir vistoria e coletar assinaturas'),
  ('vistoria.contestar_responder','vistoria', 'Responder contestacao'),

  ('ia.usar',                    'ia', 'Usar recursos de IA')
on conflict (codigo) do nothing;

-- ---------------------------------------------------------------------------
-- Papeis de sistema
-- ---------------------------------------------------------------------------

insert into papeis (id, organizacao_id, codigo, nome, descricao, de_sistema, editavel, ordem) values
  ('11111111-0000-0000-0000-000000000001', null, 'proprietario_conta', 'Proprietario da conta', 'Acesso total, inclusive assinatura', true, false, 10),
  ('11111111-0000-0000-0000-000000000002', null, 'administrador', 'Administrador', 'Acesso total exceto encerrar a conta', true, false, 20),
  ('11111111-0000-0000-0000-000000000003', null, 'gestor', 'Gestor', 'Gestao operacional da equipe e da carteira', true, true, 30),
  ('11111111-0000-0000-0000-000000000004', null, 'corretor', 'Corretor', 'Carteira propria de imoveis e clientes', true, true, 40),
  ('11111111-0000-0000-0000-000000000005', null, 'avaliador', 'Avaliador', 'Avaliacao tecnica de imoveis', true, true, 50),
  ('11111111-0000-0000-0000-000000000006', null, 'vistoriador', 'Vistoriador', 'Execucao de vistoria em campo', true, true, 60),
  ('11111111-0000-0000-0000-000000000007', null, 'financeiro', 'Financeiro', 'Contratos, cobranca e repasse', true, true, 70)
on conflict do nothing;

-- Proprietario da conta e administrador recebem tudo.
insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, pm.codigo
  from papeis p
 cross join permissoes pm
 where p.codigo in ('proprietario_conta', 'administrador')
   and p.de_sistema
on conflict do nothing;

insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, c.codigo
  from papeis p
  join (values
    ('organizacao.ver'), ('membro.convidar'), ('membro.editar'),
    ('pessoa.ver'), ('pessoa.editar'),
    ('imovel.ver'), ('imovel.criar'), ('imovel.editar'), ('imovel.publicar'), ('imovel.ver_todos'),
    ('contrato.ver'), ('contrato.criar'), ('contrato.editar'),
    ('avaliacao.ver'), ('avaliacao.criar'), ('avaliacao.editar'), ('avaliacao.concluir'),
    ('vistoria.ver'), ('vistoria.criar'), ('vistoria.editar'), ('vistoria.concluir'),
    ('vistoria.contestar_responder'), ('ia.usar')
  ) as c(codigo) on true
 where p.codigo = 'gestor' and p.de_sistema
on conflict do nothing;

insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, c.codigo
  from papeis p
  join (values
    ('pessoa.ver'), ('pessoa.editar'),
    ('imovel.ver'), ('imovel.criar'), ('imovel.editar'),
    ('contrato.ver'),
    ('avaliacao.ver'), ('vistoria.ver'), ('ia.usar')
  ) as c(codigo) on true
 where p.codigo = 'corretor' and p.de_sistema
on conflict do nothing;

insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, c.codigo
  from papeis p
  join (values
    ('pessoa.ver'), ('pessoa.editar'),
    ('imovel.ver'), ('imovel.criar'), ('imovel.editar'),
    ('avaliacao.ver'), ('avaliacao.criar'), ('avaliacao.editar'), ('avaliacao.concluir'),
    ('ia.usar')
  ) as c(codigo) on true
 where p.codigo = 'avaliador' and p.de_sistema
on conflict do nothing;

insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, c.codigo
  from papeis p
  join (values
    ('imovel.ver'), ('contrato.ver'),
    ('vistoria.ver'), ('vistoria.criar'), ('vistoria.editar'), ('vistoria.concluir'),
    ('ia.usar')
  ) as c(codigo) on true
 where p.codigo = 'vistoriador' and p.de_sistema
on conflict do nothing;

insert into papel_permissoes (papel_id, permissao_codigo)
select p.id, c.codigo
  from papeis p
  join (values
    ('organizacao.ver'), ('pessoa.ver'),
    ('imovel.ver'), ('imovel.ver_todos'),
    ('contrato.ver'), ('contrato.criar'), ('contrato.editar')
  ) as c(codigo) on true
 where p.codigo = 'financeiro' and p.de_sistema
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Provedores de IA. Credencial fica no Vault, nao aqui.
-- ---------------------------------------------------------------------------

insert into ia_provedores (codigo, nome, ativo, prioridade_fallback, referencia_segredo) values
  ('google',    'Google Gemini', false, 10, 'IA_GOOGLE_API_KEY'),
  ('anthropic', 'Anthropic',     false, 20, 'IA_ANTHROPIC_API_KEY'),
  ('openai',    'OpenAI',        false, 30, 'IA_OPENAI_API_KEY')
on conflict (codigo) do nothing;

comment on column ia_provedores.ativo is
  'Nasce falso. Ativar somente apos gravar a chave no Vault e testar o fallback.';

-- ---------------------------------------------------------------------------
-- Soft delete padronizado
-- ---------------------------------------------------------------------------

create or replace function app.excluir(p_tabela text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_tabela !~ '^[a-z_]+$' then
    raise exception 'Nome de tabela invalido.';
  end if;

  execute format(
    'update %I set excluido_em = now(), atualizado_por = %L where id = %L and excluido_em is null',
    p_tabela, auth.uid(), p_id
  );
end;
$$;

comment on function app.excluir is
  'Unica forma de exclusao. Delete fisico esta bloqueado por politica em todas as tabelas de dominio.';

grant execute on function app.excluir(text, uuid) to authenticated;
