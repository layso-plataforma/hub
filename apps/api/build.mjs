// Empacota a function serverless da Vercel num arquivo self-contained: api/index.mjs.
// O core-docs (e nossos modulos src) entram inlinados, porque sao TS de workspace e nao resolvem
// em runtime sem bundle. As deps npm (pdfkit, docx, supabase, hono, zod) ficam externas e sao
// incluidas pelo trace de arquivos da Vercel, do mesmo jeito que numa function comum.
// Roda no vercel-build; independe de o @vercel/node empacotar ou nao.

import { build } from 'esbuild';

await build({
  entryPoints: ['src/vercel-entry.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: 'api/index.mjs',
  external: ['pdfkit', 'docx', '@supabase/supabase-js', 'zod', 'hono', 'hono/*'],
  logLevel: 'info',
});

console.log('bundle da function escrito em api/index.mjs');
