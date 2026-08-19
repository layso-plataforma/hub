import { createClient } from '@layso/core-auth/client';
import { FINALIDADES_IMOVEL, SITUACOES_IMOVEL, TIPOS_IMOVEL } from './imovel-format';

export const PAGE_SIZE = 20;

export const queryKeys = {
  orgs: ['organizacoes'] as const,
  orgAtiva: ['org-ativa'] as const,
  papeis: ['meus-papeis'] as const,
  imoveis: (page: number, filtros?: FiltrosImoveis) =>
    ['imoveis', page, filtros ?? {}] as const,
  membros: (orgId: string | undefined) => ['membros', orgId] as const,
  avaliacoes: ['avaliacoes'] as const,
  avaliacao: (id: string | undefined) => ['avaliacao', id] as const,
};

export type FiltrosImoveis = {
  busca?: string;
  situacao?: string;
  finalidade?: string;
  tipo?: string;
};

export async function fetchOrgs() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('organizacoes')
    .select('id, razao_social, nome_fantasia, tipo, documento, creci, cor_primaria, cor_secundaria')
    .order('razao_social');
  if (error) throw error;
  return data;
}

export type PapelInfo = { codigo: string; nome: string; ordem: number };

type MembroPapelRow = {
  organizacao_id: string;
  membro_papeis: { papeis: PapelInfo | null }[] | null;
};

// Papel do usuario logado em cada organizacao. Modelo N para N: membros -> membro_papeis -> papeis.
// Reduz a um papel por org, o de maior privilegio (menor ordem). A RLS ja restringe ao tenant;
// o filtro por perfil_id garante que e o papel do proprio usuario, nao de outro membro.
export async function fetchMeuPapelPorOrg(): Promise<Record<string, PapelInfo>> {
  const supabase = createClient();
  const { data: sessData } = await supabase.auth.getSession();
  const uid = sessData.session?.user?.id;
  if (!uid) return {};
  const { data, error } = await supabase
    .from('membros')
    .select('organizacao_id, membro_papeis(papeis(codigo, nome, ordem))')
    .eq('perfil_id', uid)
    .eq('situacao', 'ativo')
    .is('excluido_em', null);
  if (error) throw error;
  const mapa: Record<string, PapelInfo> = {};
  for (const m of (data ?? []) as MembroPapelRow[]) {
    const papeis = (m.membro_papeis ?? [])
      .map((mp) => mp.papeis)
      .filter((p): p is PapelInfo => Boolean(p));
    const melhor = papeis.reduce<PapelInfo | null>(
      (acc, p) => (acc === null || p.ordem < acc.ordem ? p : acc),
      null,
    );
    if (melhor) mapa[m.organizacao_id] = melhor;
  }
  return mapa;
}

function lerClaimOrgAtiva(accessToken: string): string | null {
  const payload = accessToken.split('.')[1];
  if (!payload) return null;
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const claims = JSON.parse(atob(b64 + pad)) as { organizacao_ativa?: string };
    const org = claims.organizacao_ativa;
    return typeof org === 'string' && org.length > 0 ? org : null;
  } catch {
    return null;
  }
}

// Le a organizacao ativa do claim no JWT, sem RPC. O claim ja esta no token, posto pelo hook.
export async function fetchOrgAtiva(): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? lerClaimOrgAtiva(token) : null;
}

const SELECT_IMOVEL =
  'id, codigo_interno, tipo, situacao, finalidade, titulo, area_privativa, area_total, valor_venda, valor_locacao, atualizado_em, enderecos(logradouro, numero, bairro, cidade, uf)';

export type ImovelLista = {
  id: string;
  codigo_interno: string;
  tipo: string;
  situacao: string;
  finalidade: string;
  titulo: string | null;
  area_privativa: number | null;
  area_total: number | null;
  valor_venda: number | null;
  valor_locacao: number | null;
  atualizado_em: string | null;
  enderecos: {
    logradouro: string | null;
    numero: string | null;
    bairro: string | null;
    cidade: string;
    uf: string;
  } | null;
};

// Remove caracteres com significado na sintaxe de filtro do PostgREST antes de montar o or.
function limparBusca(termo: string): string {
  return termo.replace(/[,()%*:\\]/g, ' ').trim();
}

export async function fetchPerfilAtual(): Promise<{ nome_completo: string; email: string } | null> {
  const supabase = createClient();
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return null;
  const { data, error } = await supabase
    .from('perfis')
    .select('nome_completo, email')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchImoveis(page: number, filtros: FiltrosImoveis = {}) {
  const supabase = createClient();
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  // Sem filtro de organizacao_id. A RLS filtra tenant e soft delete. Paginacao por range.
  let query = supabase
    .from('imoveis')
    .select(SELECT_IMOVEL, { count: 'exact' })
    .order('atualizado_em', { ascending: false });

  // Os valores vem dos selects, sempre um membro do enum. Cast para o literal que a coluna espera.
  if (filtros.situacao)
    query = query.eq('situacao', filtros.situacao as (typeof SITUACOES_IMOVEL)[number]);
  if (filtros.finalidade)
    query = query.eq('finalidade', filtros.finalidade as (typeof FINALIDADES_IMOVEL)[number]);
  if (filtros.tipo) query = query.eq('tipo', filtros.tipo as (typeof TIPOS_IMOVEL)[number]);
  if (filtros.busca) {
    const b = limparBusca(filtros.busca);
    if (b) query = query.or(`codigo_interno.ilike.%${b}%,titulo.ilike.%${b}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;
  return { imoveis: (data ?? []) as unknown as ImovelLista[], total: count ?? 0 };
}

export async function fetchMembros(orgId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('membros')
    .select('id, perfil_id, perfis(nome_completo)')
    .eq('organizacao_id', orgId)
    .eq('situacao', 'ativo')
    .is('excluido_em', null);
  if (error) throw error;
  return (data ?? []).map((m) => {
    const p = m.perfis;
    const nome = Array.isArray(p) ? (p[0]?.nome_completo ?? '') : (p?.nome_completo ?? '');
    return { id: m.id, perfilId: m.perfil_id, nome };
  });
}

// A lista de orgs muda raro e a org ativa vem do token. Fora do refetch de foco,
// para nao gerar pares de organizacoes mais imoveis a cada ganho de foco da janela.
// Dado de tenant que envelhece, imoveis, mantem o default do QueryProvider.
export const orgsQueryOptions = {
  queryKey: queryKeys.orgs,
  queryFn: fetchOrgs,
  staleTime: 5 * 60_000,
  refetchOnWindowFocus: false,
};

export const orgAtivaQueryOptions = {
  queryKey: queryKeys.orgAtiva,
  queryFn: fetchOrgAtiva,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
};

export const papeisQueryOptions = {
  queryKey: queryKeys.papeis,
  queryFn: fetchMeuPapelPorOrg,
  staleTime: 5 * 60_000,
  refetchOnWindowFocus: false,
};

export const perfilQueryOptions = {
  queryKey: ['perfil-atual'] as const,
  queryFn: fetchPerfilAtual,
  staleTime: 5 * 60_000,
  refetchOnWindowFocus: false,
};

// --- Avaliacao tecnica de imoveis (Fase 1) ---

export type AvaliacaoLista = {
  id: string;
  numero: string;
  situacao: string;
  imovel_id: string;
  criado_em: string | null;
  imoveis: { codigo_interno: string } | null;
};

export async function fetchAvaliacoes() {
  const supabase = createClient();
  // Sem filtro de organizacao_id: a RLS filtra tenant e soft delete.
  const { data, error } = await supabase
    .from('avaliacoes')
    .select('id, numero, situacao, imovel_id, criado_em, imoveis(codigo_interno)')
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as AvaliacaoLista[];
}

export type SecaoAvaliacao = {
  codigo_secao: string;
  ordem: number;
  conteudo: Record<string, unknown>;
  concluida: boolean;
};

export type AvaliacaoDetalhe = {
  id: string;
  numero: string;
  situacao: string;
  bloqueada_em: string | null;
  organizacao_id: string;
  imovel_id: string;
  imoveis: { codigo_interno: string; titulo: string | null } | null;
  avaliacao_secoes: SecaoAvaliacao[];
};

export async function fetchAvaliacao(id: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('avaliacoes')
    .select(
      'id, numero, situacao, bloqueada_em, organizacao_id, imovel_id, imoveis(codigo_interno, titulo), avaliacao_secoes(codigo_secao, ordem, conteudo, concluida)',
    )
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as unknown as AvaliacaoDetalhe;
}

// --- Fotos do Do Imovel (Lote 3.2). Canal proprio: Storage (bucket privado avaliacoes) mais a
// tabela avaliacao_anexos, fora do jsonb da secao. Preview por signed URL (TTL 1h). ---

const BUCKET_AVALIACOES = 'avaliacoes';
const TTL_SIGNED_URL = 3600;

export type FotoImovel = {
  id: string;
  caminho_storage: string;
  nome_original: string | null;
  legenda: string | null;
  ordem: number;
  url: string;
};

type LinhaFoto = Omit<FotoImovel, 'url'>;

export async function listarFotosImovel(avaliacaoId: string): Promise<FotoImovel[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('avaliacao_anexos')
    .select('id, caminho_storage, nome_original, legenda, ordem')
    .eq('avaliacao_id', avaliacaoId)
    .eq('codigo_secao', 'do_imovel')
    .eq('tipo', 'foto')
    .is('excluido_em', null)
    .order('ordem', { ascending: true });
  if (error) throw new Error(error.message);
  const linhas = (data ?? []) as unknown as LinhaFoto[];
  if (linhas.length === 0) return [];
  const { data: assinadas } = await supabase.storage
    .from(BUCKET_AVALIACOES)
    .createSignedUrls(linhas.map((l) => l.caminho_storage), TTL_SIGNED_URL);
  const urlPorCaminho = new Map<string, string>();
  for (const a of assinadas ?? []) {
    if (a.path && a.signedUrl) urlPorCaminho.set(a.path, a.signedUrl);
  }
  return linhas.map((l) => ({ ...l, url: urlPorCaminho.get(l.caminho_storage) ?? '' }));
}

export async function uploadFotoImovel(params: {
  avaliacaoId: string;
  organizacaoId: string;
  arquivo: File;
  caminho: string;
  ordem: number;
}): Promise<FotoImovel> {
  const supabase = createClient();
  const { avaliacaoId, organizacaoId, arquivo, caminho, ordem } = params;
  const { error: upErr } = await supabase.storage
    .from(BUCKET_AVALIACOES)
    .upload(caminho, arquivo, { contentType: arquivo.type || 'image/jpeg', upsert: false });
  if (upErr) throw new Error(upErr.message);
  const { data, error } = await supabase
    .from('avaliacao_anexos')
    .insert({
      organizacao_id: organizacaoId,
      avaliacao_id: avaliacaoId,
      tipo: 'foto',
      codigo_secao: 'do_imovel',
      caminho_storage: caminho,
      nome_original: arquivo.name,
      ordem,
    } as never)
    .select('id, caminho_storage, nome_original, legenda, ordem')
    .single();
  if (error) {
    // Rollback do objeto: sem a linha, o objeto viraria orfao no bucket.
    await supabase.storage.from(BUCKET_AVALIACOES).remove([caminho]);
    throw new Error(error.message);
  }
  const linha = data as unknown as LinhaFoto;
  const { data: assinada } = await supabase.storage
    .from(BUCKET_AVALIACOES)
    .createSignedUrl(caminho, TTL_SIGNED_URL);
  return { ...linha, url: assinada?.signedUrl ?? '' };
}

export async function removerFotoImovel(anexoId: string, caminhoStorage: string): Promise<void> {
  const supabase = createClient();
  // Soft delete pela RPC SECURITY DEFINER (0019), nao por UPDATE direto. O UPDATE direto de
  // excluido_em falha na RLS: a policy de SELECT exige excluido_em is null, e o Postgres nao
  // deixa a linha nova de um UPDATE sair da propria visibilidade (42501, mesmo sem RETURNING).
  // A RPC ignora RLS e checa avaliacao.editar por dentro. Depois remove o objeto do Storage.
  const { error } = await supabase.rpc('remover_anexo_avaliacao', { p_anexo_id: anexoId });
  if (error) throw new Error(error.message);
  await supabase.storage.from(BUCKET_AVALIACOES).remove([caminhoStorage]);
}

export async function atualizarLegendaFoto(anexoId: string, legenda: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('avaliacao_anexos')
    .update({ legenda } as never)
    .eq('id', anexoId);
  if (error) throw new Error(error.message);
}

// --- Documento da avaliacao (Lote 3.3b). Geracao no apps/api sob o JWT do avaliador; listagem
// direta com signed URL. Oficial = maior versao (metadados.versao). ---

export type DocumentoAvaliacao = {
  id: string;
  versao: number;
  formato: string;
  criado_em: string;
  url: string;
};

// Dispara a geracao no apps/api (POST). O endpoint valida bloqueio, monta/renderiza, sobe e grava.
export async function gerarDocumento(avaliacaoId: string): Promise<{ versao: number }> {
  const supabase = createClient();
  const { data: sess } = await supabase.auth.getSession();
  const token = sess.session?.access_token;
  if (!token) throw new Error('Sem sessao para gerar o documento.');
  const resp = await fetch(`${API_URL}/avaliacoes/${avaliacaoId}/documento`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    const corpo = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(corpo.error ?? 'Falha ao gerar o documento.');
  }
  const json = (await resp.json()) as { versao: number };
  return { versao: json.versao };
}

// Lista os documentos gerados (mais recente primeiro = oficial), com signed URL para download.
export async function listarDocumentos(avaliacaoId: string): Promise<DocumentoAvaliacao[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('avaliacao_anexos')
    .select('id, caminho_storage, metadados, criado_em')
    .eq('avaliacao_id', avaliacaoId)
    .eq('tipo', 'documento')
    .is('excluido_em', null)
    .order('ordem', { ascending: false });
  if (error) throw new Error(error.message);
  const linhas = (data ?? []) as unknown as Array<{
    id: string;
    caminho_storage: string;
    metadados: { versao?: number; formato?: string } | null;
    criado_em: string;
  }>;
  if (linhas.length === 0) return [];
  const { data: assinadas } = await supabase.storage
    .from(BUCKET_AVALIACOES)
    .createSignedUrls(linhas.map((l) => l.caminho_storage), TTL_SIGNED_URL);
  const urlPorCaminho = new Map<string, string>();
  for (const a of assinadas ?? []) if (a.path && a.signedUrl) urlPorCaminho.set(a.path, a.signedUrl);
  return linhas.map((l) => ({
    id: l.id,
    versao: typeof l.metadados?.versao === 'number' ? l.metadados.versao : 0,
    formato: typeof l.metadados?.formato === 'string' ? l.metadados.formato : 'pdf',
    criado_em: l.criado_em,
    url: urlPorCaminho.get(l.caminho_storage) ?? '',
  }));
}

// Finalizar: RPC public.concluir_avaliacao (wrapper de app.concluir_avaliacao, 0017/0018).
// A funcao valida no banco a permissao avaliacao.concluir e todas as secoes concluidas, e
// seta situacao=concluida + bloqueada_em. Erro do banco sobe como Error para a UI mostrar.
export async function concluirAvaliacao(avaliacaoId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc('concluir_avaliacao', { p_avaliacao_id: avaliacaoId });
  if (error) throw new Error(error.message);
}

// Reabrir: RPC public.reabrir_avaliacao. Volta a rascunho, limpa bloqueada_em, registra auditoria.
export async function reabrirAvaliacao(avaliacaoId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc('reabrir_avaliacao', { p_avaliacao_id: avaliacaoId });
  if (error) throw new Error(error.message);
}

// Criacao atomica via RPC: insere a avaliacao e as 15 secoes vazias, gera o numero.
// A funcao no banco valida a permissao avaliacao.criar e deriva a org do imovel.
export async function criarAvaliacao(imovelId: string): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('criar_avaliacao', { p_imovel_id: imovelId });
  if (error) throw error;
  return data as string;
}

// Atualiza colunas promovidas em avaliacoes (ex: finalidade). RLS exige avaliacao.editar.
export async function atualizarAvaliacao(avaliacaoId: string, patch: Record<string, unknown>) {
  const supabase = createClient();
  const { error } = await supabase
    .from('avaliacoes')
    .update(patch as never)
    .eq('id', avaliacaoId);
  if (error) throw error;
}

// Salva o conteudo (jsonb) de uma secao e o estado de conclusao. RLS exige avaliacao.editar.
export async function salvarSecao(
  avaliacaoId: string,
  codigoSecao: string,
  conteudo: Record<string, unknown>,
  concluida: boolean,
) {
  const supabase = createClient();
  // conteudo e jsonb livre; o tipo gerado espera Json. Cast no limite da escrita.
  const { error } = await supabase
    .from('avaliacao_secoes')
    .update({ conteudo: conteudo as never, concluida })
    .eq('avaliacao_id', avaliacaoId)
    .eq('codigo_secao', codigoSecao);
  if (error) throw error;
}

// Base do apps/api. Em dev cai no Hono local (porta 3010); em producao vem do VITE_API_URL.
const API_URL =
  (import.meta.env as Record<string, string | undefined>).VITE_API_URL ?? 'http://localhost:3010';

export type PessoaSolicitante = {
  nome: string;
  cpf: string;
  rg?: string;
  estado_civil?: string;
  nacionalidade?: string;
  profissao?: string;
};

// Vincula o solicitante (upsert de pessoa + FK) pelo endpoint do apps/api, que valida o JWT e
// chama a RPC salvar_solicitante numa transacao. O jsonb da secao e salvo a parte, por salvarSecao.
export async function salvarSolicitante(
  avaliacaoId: string,
  pessoa: PessoaSolicitante,
): Promise<string> {
  const supabase = createClient();
  const { data: sess } = await supabase.auth.getSession();
  const token = sess.session?.access_token;
  if (!token) throw new Error('Sem sessao para vincular o solicitante.');
  const resp = await fetch(`${API_URL}/avaliacoes/${avaliacaoId}/solicitante`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(pessoa),
  });
  if (!resp.ok) {
    const corpo = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(corpo.error ?? 'Falha ao vincular o solicitante.');
  }
  const json = (await resp.json()) as { pessoa_id: string };
  return json.pessoa_id;
}

export const avaliacoesQueryOptions = {
  queryKey: queryKeys.avaliacoes,
  queryFn: fetchAvaliacoes,
  staleTime: 60_000,
  refetchOnWindowFocus: false,
};
