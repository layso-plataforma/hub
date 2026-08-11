import { createClient } from '@layso/core-auth/client';

export const PAGE_SIZE = 20;

export const queryKeys = {
  orgs: ['organizacoes'] as const,
  orgAtiva: ['org-ativa'] as const,
  imoveis: (page: number) => ['imoveis', page] as const,
  membros: (orgId: string | undefined) => ['membros', orgId] as const,
};

export async function fetchOrgs() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('organizacoes')
    .select('id, razao_social, nome_fantasia')
    .order('razao_social');
  if (error) throw error;
  return data;
}

export async function fetchOrgAtiva(): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.schema('app').rpc('org_ativa');
  if (error) throw error;
  return data;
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
