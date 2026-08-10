'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { createClient } from './client';

// Troca de organizacao ativa. Ordem fixa. Se o passo 1 falhar, aborta tudo.
// Meia troca e pior que nenhuma.
export function useTrocarOrganizacao() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useCallback(
    async (organizacaoId: string): Promise<void> => {
      const supabase = createClient();

      // 1. Valida o vinculo e grava perfis.organizacao_ativa_id.
      const { error } = await supabase
        .schema('app')
        .rpc('definir_org_ativa', { p_organizacao_id: organizacaoId });

      // Falha no passo 1 aborta os proximos. Nao renova token nem limpa cache.
      if (error) throw error;

      // 2. Token novo carrega o claim organizacao_ativa.
      const { error: erroRefresh } = await supabase.auth.refreshSession();
      if (erroRefresh) throw erroRefresh;

      // 3. Descarta o cache client do tenant anterior.
      queryClient.clear();

      // 4. Descarta o cache RSC do tenant anterior. Padrao, nao detalhe.
      router.refresh();
    },
    [queryClient, router],
  );
}
