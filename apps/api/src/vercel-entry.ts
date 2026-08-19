// Entry da function serverless da Vercel. Empacotado por esbuild (script build:fn, ver build.mjs)
// num arquivo self-contained api/index.mjs, que e COMMITADO e serve como a function. Motivo: o
// @layso/core-docs e consumido como TS de workspace e o import relativo do app e sem extensao
// (moduleResolution: Bundler); a Vercel nao empacota essa function por conta propria, entao em
// runtime o ESM nao resolveria nem ../src/app nem o core-docs. Tomamos o empacotamento no build.

import { handle } from 'hono/vercel';
import { app } from './app';

export const config = { runtime: 'nodejs' };

export default handle(app);
