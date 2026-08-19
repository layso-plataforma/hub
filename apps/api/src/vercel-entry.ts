// Entry da function serverless da Vercel. Empacotado por esbuild (vercel-build, ver build.mjs) num
// arquivo self-contained em api/index.mjs. Motivo: o @layso/core-docs e consumido como TS de
// workspace e o import relativo do app e sem extensao (moduleResolution: Bundler); a Vercel nao
// empacota essa function por conta propria, entao em runtime o ESM nao resolve nem ../src/app nem o
// core-docs. Tomamos o empacotamento no nosso build.

import { handle } from 'hono/vercel';
import { app } from './app';

export const config = { runtime: 'nodejs' };

export default handle(app);
