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
