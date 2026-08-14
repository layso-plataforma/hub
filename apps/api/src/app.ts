import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

// Allowlist de CORS por variavel de ambiente. Preview e producao tem dominios diferentes.
function origensPermitidas(): string[] {
  return (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: (origin) => (origensPermitidas().includes(origin) ? origin : null),
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
  }),
);

app.get('/health', (c) => c.json({ ok: true }));

// Endpoint protegido de referencia. Valida o JWT do header e le o perfil sob RLS,
// com a anon key mais o Authorization do usuario. Padrao que core-ai e core-fin seguem.
app.get('/me', async (c) => {
  const authorization = c.req.header('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return c.json({ error: 'Sem token.' }, 401);

  const supabase = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_ANON_KEY ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: 'Token invalido.' }, 401);

  const { data: perfil, error } = await supabase
    .from('perfis')
    .select('id, nome_completo, email')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (error) return c.json({ error: 'Falha ao ler o perfil.' }, 500);
  return c.json({ perfil });
});

// Validacao estrutural do payload. A validacao de negocio (bloqueio, permissao, CPF so digitos)
// fica na RPC salvar_solicitante, chamada abaixo.
export const SolicitanteSchema = z.object({
  nome: z.string().min(1),
  cpf: z.string().min(1),
  rg: z.string().optional(),
  estado_civil: z.string().optional(),
  nacionalidade: z.string().optional(),
  profissao: z.string().optional(),
});

// Vincula o solicitante a avaliacao: valida o JWT, valida o payload, e chama a RPC atomica
// (upsert de pessoa por org+documento + FK) com a anon key mais o Authorization do usuario.
app.post('/avaliacoes/:id/solicitante', async (c) => {
  const authorization = c.req.header('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return c.json({ error: 'Sem token.' }, 401);

  const supabase = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_ANON_KEY ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: 'Token invalido.' }, 401);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON invalido.' }, 400);
  }
  const parsed = SolicitanteSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Payload invalido.' }, 400);

  const { data, error } = await supabase.rpc('salvar_solicitante', {
    p_avaliacao_id: c.req.param('id'),
    p_pessoa: parsed.data,
  });
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ pessoa_id: data as string });
});
