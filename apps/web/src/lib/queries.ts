import { createClient } from '@layso/core-auth/client';

export const PAGE_SIZE = 20;

export const queryKeys = {
  orgs: ['organizacoes'] as const,
  orgAtiva: ['org-ativa'] as const,
  papeis: ['meus-papeis'] as const,
  imoveis: (page: number) => ['imoveis', page] as const,
  membros: (orgId: string | undefined) => ['membros', orgId] as const,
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

export async function fetchImoveis(page: number) {
  const supabase = createClient();
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  // Sem filtro de organizacao_id. A RLS filtra tenant e soft delete. Paginacao por range.
  const { data, count, error } = await supabase
    .from('imoveis')
    .select('id, codigo_interno, tipo, situacao, titulo', { count: 'exact' })
    .order('criado_em', { ascending: false })
    .range(from, to);
  if (error) throw error;
  return { imoveis: data, total: count ?? 0 };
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
