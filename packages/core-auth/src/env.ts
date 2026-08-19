import { z } from 'zod';

// Tipos das variaveis VITE_ no proprio modulo. O tsconfig base usa moduleDetection force,
// entao declare global aqui e a forma garantida de aumentar ImportMeta.
declare global {
  interface ImportMetaEnv {
    readonly VITE_SUPABASE_URL: string;
    readonly VITE_SUPABASE_ANON_KEY: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

// Variaveis publicas do cliente. Prefixo VITE_ vai para o bundle de proposito.
// Nada sensivel aqui. service_role nunca entra neste modulo.
const schema = z.object({
  VITE_SUPABASE_URL: z.string().min(1),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
});

export const env = schema.parse({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
});
