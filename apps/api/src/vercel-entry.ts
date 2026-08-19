// Entry da function serverless da Vercel. Empacotado por esbuild (script build:fn, ver build.mjs)
// num arquivo self-contained api/index.mjs, que e COMMITADO e serve como a function. Motivo: o
// @layso/core-docs e consumido como TS de workspace e o import relativo do app e sem extensao
// (moduleResolution: Bundler); a Vercel nao empacota essa function por conta propria, entao em
// runtime o ESM nao resolveria nem ../src/app nem o core-docs. Tomamos o empacotamento no build.
//
// Sobre o adaptador: com runtime nodejs a Vercel invoca o default export como request listener do
// node:http, ou seja (req, res) de IncomingMessage e ServerResponse. O handle de 'hono/vercel'
// espera a assinatura Web, (Request) => Response, e por isso estourava
// "this.raw.headers.get is not a function" dentro do middleware de CORS. A excecao acontecia dentro
// da promise, nada era escrito em res e a invocacao pendurava ate o maxDuration, virando
// 504 FUNCTION_INVOCATION_TIMEOUT. getRequestListener faz a ponte de Node para fetch.

import { getRequestListener } from '@hono/node-server';
import { app } from './app';

export const config = { runtime: 'nodejs' };

export default getRequestListener(app.fetch);
