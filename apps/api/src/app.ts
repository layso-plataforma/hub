import { createHash } from 'node:crypto';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { montarDocumentoAvaliacao, renderizarDocx, renderizarPdf, type Marca } from '@layso/core-docs';
import {
  caminhoDocumento,
  montarDadosAvaliacao,
  proximaVersaoDocumento,
  type ColunasAvaliacao,
  type FotoBytes,
  type LinhaSecao,
} from './documento';

const BUCKET_AVALIACOES = 'avaliacoes';
const COLUNAS_AVALIACAO =
  'numero, finalidade, metodologia, data_vistoria, data_referencia, data_conclusao, valor_total, ' +
  'valor_terreno, valor_benfeitorias, valor_locacao_sugerido, valor_liquidacao_forcada, ' +
  'campo_arbitrio_pct, grau_fundamentacao, organizacao_id, bloqueada_em';

// Allowlist de CORS por variavel de ambiente. Preview e producao tem dominios diferentes.
function origensPermitidas(): string[] {
  return (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: (origin) => (origensPermitidas().includes(origin) ? origin : null),
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
  }),
);

app.get('/health', (c) => c.json({ ok: true }));

// Endpoint protegido de referencia. Valida o JWT do header e le o perfil sob RLS,
// com a anon key mais o Authorization do usuario. Padrao que core-ai e core-fin seguem.
app.get('/me', async (c) => {
  const authorization = c.req.header('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return c.json({ error: 'Sem token.' }, 401);

  const supabase = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_ANON_KEY ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: 'Token invalido.' }, 401);

  const { data: perfil, error } = await supabase
    .from('perfis')
    .select('id, nome_completo, email')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (error) return c.json({ error: 'Falha ao ler o perfil.' }, 500);
  return c.json({ perfil });
});

// Validacao estrutural do payload. A validacao de negocio (bloqueio, permissao, CPF so digitos)
// fica na RPC salvar_solicitante, chamada abaixo.
export const SolicitanteSchema = z.object({
  nome: z.string().min(1),
  cpf: z.string().min(1),
  rg: z.string().optional(),
  estado_civil: z.string().optional(),
  nacionalidade: z.string().optional(),
  profissao: z.string().optional(),
});

// Vincula o solicitante a avaliacao: valida o JWT, valida o payload, e chama a RPC atomica
// (upsert de pessoa por org+documento + FK) com a anon key mais o Authorization do usuario.
app.post('/avaliacoes/:id/solicitante', async (c) => {
  const authorization = c.req.header('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return c.json({ error: 'Sem token.' }, 401);

  const supabase = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_ANON_KEY ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: 'Token invalido.' }, 401);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON invalido.' }, 400);
  }
  const parsed = SolicitanteSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Payload invalido.' }, 400);

  const { data, error } = await supabase.rpc('salvar_solicitante', {
    p_avaliacao_id: c.req.param('id'),
    p_pessoa: parsed.data,
  });
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ pessoa_id: data as string });
});

// Gera o documento oficial da avaliacao (Lote 3.3b). Roda sob o JWT do avaliador (anon key mais
// Authorization), nao como service. Gate: a avaliacao PRECISA estar bloqueada (concluida); o
// trigger impedir_documento_sem_bloqueio (0020) e a segunda camada. Versionamento Opcao 2:
// metadados.versao = maior + 1, todos retidos, oficial = maior versao.
app.post('/avaliacoes/:id/documento', async (c) => {
  const authorization = c.req.header('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return c.json({ error: 'Sem token.' }, 401);

  const supabase = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_ANON_KEY ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: 'Token invalido.' }, 401);

  const avaliacaoId = c.req.param('id');

  // Cabecalho e o gate: sem bloqueada_em nao ha documento oficial (rascunho).
  const { data: aval, error: avalErr } = await supabase
    .from('avaliacoes')
    .select(COLUNAS_AVALIACAO)
    .eq('id', avaliacaoId)
    .maybeSingle();
  if (avalErr) return c.json({ error: 'Falha ao ler a avaliacao.' }, 500);
  if (!aval) return c.json({ error: 'Avaliacao inexistente.' }, 404);
  const cab = aval as unknown as ColunasAvaliacao & {
    organizacao_id: string;
    bloqueada_em: string | null;
  };
  if (!cab.bloqueada_em) {
    return c.json({ error: 'Avaliacao nao concluida: finalize antes de gerar o documento.' }, 422);
  }

  // Secoes (jsonb), fotos (bytes do Storage) e marca da org.
  const { data: secoesData, error: secErr } = await supabase
    .from('avaliacao_secoes')
    .select('codigo_secao, conteudo')
    .eq('avaliacao_id', avaliacaoId)
    .is('excluido_em', null);
  if (secErr) return c.json({ error: 'Falha ao ler as secoes.' }, 500);
  const secoes = (secoesData ?? []) as unknown as LinhaSecao[];

  const { data: fotosMeta } = await supabase
    .from('avaliacao_anexos')
    .select('caminho_storage, legenda')
    .eq('avaliacao_id', avaliacaoId)
    .eq('tipo', 'foto')
    .eq('codigo_secao', 'do_imovel')
    .is('excluido_em', null)
    .order('ordem', { ascending: true });
  const fotos: FotoBytes[] = [];
  for (const f of (fotosMeta ?? []) as Array<{ caminho_storage: string; legenda: string | null }>) {
    const { data: blob } = await supabase.storage.from(BUCKET_AVALIACOES).download(f.caminho_storage);
    if (blob) fotos.push({ dados: Buffer.from(await blob.arrayBuffer()), legenda: f.legenda });
  }

  const { data: org } = await supabase
    .from('organizacoes')
    .select('nome, cor_primaria')
    .eq('id', cab.organizacao_id)
    .maybeSingle();
  const marca: Marca = {
    nome: (org as { nome?: string } | null)?.nome ?? '',
    corPrimaria: (org as { cor_primaria?: string | null } | null)?.cor_primaria ?? '#064ACB',
    logo: null,
  };

  // Monta uma vez, renderiza os DOIS formatos do mesmo modelo (D6: modelo intermediario).
  const modelo = montarDocumentoAvaliacao(montarDadosAvaliacao(cab, secoes, fotos, marca));
  const pdf = await renderizarPdf(modelo);
  const docx = await renderizarDocx(modelo);

  // Versao (Opcao 2): maior metadados.versao + 1. Mesma versao cobre PDF e DOCX.
  const { data: docsExistentes } = await supabase
    .from('avaliacao_anexos')
    .select('metadados')
    .eq('avaliacao_id', avaliacaoId)
    .eq('tipo', 'documento')
    .is('excluido_em', null);
  const versao = proximaVersaoDocumento((docsExistentes ?? []) as Array<{ metadados: unknown }>);

  const arquivos = [
    { ext: 'pdf' as const, bytes: pdf, mime: 'application/pdf' },
    {
      ext: 'docx' as const,
      bytes: docx,
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    },
  ].map((f) => ({ ...f, caminho: caminhoDocumento(cab.organizacao_id, avaliacaoId, versao, f.ext) }));

  // Sobe os dois objetos; se um falha, remove os ja subidos.
  const subidos: string[] = [];
  for (const a of arquivos) {
    const { error: upErr } = await supabase.storage
      .from(BUCKET_AVALIACOES)
      .upload(a.caminho, a.bytes, { contentType: a.mime, upsert: false });
    if (upErr) {
      if (subidos.length) await supabase.storage.from(BUCKET_AVALIACOES).remove(subidos);
      return c.json({ error: `Falha no upload (${a.ext}): ${upErr.message}` }, 500);
    }
    subidos.push(a.caminho);
  }

  // Insere os dois anexos numa so chamada (atomico: os dois ou nenhum).
  const { error: insErr } = await supabase.from('avaliacao_anexos').insert(
    arquivos.map((a) => ({
      organizacao_id: cab.organizacao_id,
      avaliacao_id: avaliacaoId,
      tipo: 'documento',
      caminho_storage: a.caminho,
      nome_original: `documento-v${versao}.${a.ext}`,
      ordem: versao,
      metadados: { versao, formato: a.ext },
    })) as never,
  );
  if (insErr) {
    await supabase.storage.from(BUCKET_AVALIACOES).remove(subidos);
    return c.json({ error: insErr.message }, 400);
  }

  // Hash de integridade, do PDF (a peca canonica).
  const hash = createHash('sha256').update(pdf).digest('hex');
  await supabase.from('avaliacoes').update({ hash_documento: hash } as never).eq('id', avaliacaoId);

  return c.json({ versao });
});
