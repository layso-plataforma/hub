import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import type { Database } from './types/database.types';

// Cliente unico do browser. supabase-js, sessao em localStorage. Respeita RLS.
let cliente: SupabaseClient<Database> | undefined;

export function createClient(): SupabaseClient<Database> {
  if (!cliente) {
    cliente = createSupabaseClient<Database>(
      env.VITE_SUPABASE_URL,
      env.VITE_SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          // Sem fluxo OAuth por enquanto. Explicito para nao surpreender quando entrar login social.
          detectSessionInUrl: false,
        },
      },
    );
  }
  return cliente;
}
