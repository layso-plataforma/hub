'use client';

import { createBrowserClient } from '@supabase/ssr';
import { env } from './env';
import type { Database } from './types/database.types';

// Cliente de browser. Client Components e mutacoes do usuario. Anon key, respeita RLS.
export function createClient() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
