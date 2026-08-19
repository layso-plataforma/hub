// Empacota a function serverless da Vercel num arquivo self-contained: api/index.mjs.
// O core-docs (e nossos modulos src) entram inlinados, porque sao TS de workspace e nao resolvem
// em runtime sem bundle. As deps npm (pdfkit, docx, supabase, hono, zod) ficam externas e sao
// incluidas pelo trace de arquivos da Vercel, do mesmo jeito que numa function comum.
//
// Rodar: pnpm --filter api build:fn. O api/index.mjs resultante e COMMITADO e e a propria function
// que a Vercel detecta e roteia (a deteccao de functions e do source do repo, nao do output de um
// build). Regerar e recomitar sempre que src/app.ts ou o core-docs mudarem.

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
