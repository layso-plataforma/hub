import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createClient } from './client';

// Troca de organizacao ativa. Ordem fixa. Se o passo 1 falhar, aborta tudo.
// Meia troca e pior que nenhuma. Sem RSC, o React Query e o unico cache do cliente.
export function useTrocarOrganizacao() {
  const queryClient = useQueryClient();

  return useCallback(
    async (organizacaoId: string): Promise<void> => {
      const supabase = createClient();

      // 1. Valida o vinculo e grava perfis.organizacao_ativa_id.
      // Wrapper public.definir_org_ativa, a validacao fica na funcao de app.
      const { error } = await supabase.rpc('definir_org_ativa', {
        p_organizacao_id: organizacaoId,
      });
      if (error) throw error;

      // 2. Token novo carrega o claim organizacao_ativa.
      const { error: erroRefresh } = await supabase.auth.refreshSession();
      if (erroRefresh) throw erroRefresh;

      // 3. Descarta o cache do tenant anterior e refaz as queries ativas.
      queryClient.clear();
      await queryClient.invalidateQueries();
    },
    [queryClient],
  );
}
