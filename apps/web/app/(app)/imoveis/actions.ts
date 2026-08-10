'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@layso/core-auth/server';
import { novoImovelSchema } from './schema';

export async function criarImovel(input: unknown): Promise<{ error: string } | void> {
  const parsed = novoImovelSchema.safeParse(input);
  if (!parsed.success) return { error: 'Dados inválidos.' };
  const d = parsed.data;

  const supabase = await createClient();

  const { data: orgAtiva, error: eOrg } = await supabase.schema('app').rpc('org_ativa');
  if (eOrg || !orgAtiva) return { error: 'Sem organização ativa.' };

  const { data: membroId, error: eMembro } = await supabase
    .schema('app')
    .rpc('membro_id', { p_organizacao_id: orgAtiva });
  if (eMembro || !membroId) return { error: 'Sem vínculo ativo na organização.' };

  const { data: endereco, error: eEnd } = await supabase
    .from('enderecos')
    .insert({
      organizacao_id: orgAtiva,
      cidade: d.cidade,
      uf: d.uf.toUpperCase(),
      logradouro: d.logradouro,
      numero: d.numero,
      bairro: d.bairro,
      cep: d.cep,
    })
    .select('id')
    .single();
  if (eEnd || !endereco) return { error: 'Falha ao criar o endereço.' };

  const { error: eImovel } = await supabase.from('imoveis').insert({
    organizacao_id: orgAtiva,
    endereco_id: endereco.id,
    responsavel_membro_id: membroId,
    codigo_interno: d.codigo_interno,
    tipo: d.tipo,
    titulo: d.titulo,
  });

  if (eImovel) {
    // Compensa o endereco orfao. Delete fisico bloqueado, entao soft delete oficial.
    await supabase.schema('app').rpc('excluir', { p_tabela: 'enderecos', p_id: endereco.id });
    return { error: 'Falha ao criar o imóvel.' };
  }

  revalidatePath('/imoveis');
  redirect('/imoveis');
}
