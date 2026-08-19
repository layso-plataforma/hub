-- ---------------------------------------------------------------------------
-- 0020_avaliacao_documento_bloqueio.sql
-- Trava do documento oficial (Lote 3.3b): so nasce de avaliacao concluida.
--
-- Inverso do trigger de secoes (impedir_edicao_avaliacao_bloqueada, 0008): la a edicao trava
-- QUANDO concluida; aqui o INSERT de anexo tipo='documento' so e permitido QUANDO concluida
-- (bloqueada_em preenchido). Documento oficial nunca de rascunho. tipo='foto' nao e afetado
-- (continua durante a edicao). Defesa em profundidade junto com o gate do endpoint.
--
-- Aditiva: uma funcao de trigger e um trigger. Nao altera policy nem tabela.
-- ---------------------------------------------------------------------------

create or replace function app.impedir_documento_sem_bloqueio()
returns trigger
language plpgsql
set search_path = app, public, pg_catalog
as $$
declare
  v_bloqueada timestamptz;
begin
  if new.tipo = 'documento' then
    select bloqueada_em into v_bloqueada
      from public.avaliacoes
     where id = new.avaliacao_id;
    if v_bloqueada is null then
      raise exception 'Documento oficial so pode ser gerado apos concluir a avaliacao.';
    end if;
  end if;
  return new;
end;
$$;

comment on function app.impedir_documento_sem_bloqueio is
  'Trava do documento oficial: INSERT de anexo tipo=documento so com a avaliacao bloqueada '
  '(concluida). Inverso do bloqueio de secoes. tipo=foto nao e afetado.';

create trigger trg_avaliacao_anexos_documento_bloqueio
  before insert on avaliacao_anexos
  for each row execute function app.impedir_documento_sem_bloqueio();
