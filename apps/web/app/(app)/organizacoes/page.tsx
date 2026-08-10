import { redirect } from 'next/navigation';
import { createClient } from '@layso/core-auth/server';
import { SeletorOrganizacao } from './seletor';

export const dynamic = 'force-dynamic';

export default async function OrganizacoesPage() {
  const supabase = await createClient();

  const { data: orgs } = await supabase
    .from('organizacoes')
    .select('id, razao_social, nome_fantasia')
    .order('razao_social');

  // Vinculo unico nao escolhe. Vai direto para a listagem.
  if (!orgs || orgs.length <= 1) redirect('/imoveis');

  const { data: ativaId } = await supabase.schema('app').rpc('org_ativa');

  return <SeletorOrganizacao orgs={orgs} ativaId={ativaId ?? null} />;
}
