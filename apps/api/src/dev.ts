import { serve } from '@hono/node-server';
import { app } from './app';

// Carrega apps/api/.env em dev. Na Vercel as variaveis vem do painel.
try {
  process.loadEnvFile();
} catch {
  // Sem .env local, usa as variaveis do ambiente.
}

const port = Number(process.env.PORT ?? 3010);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`apps/api local em http://localhost:${info.port}`);
});
