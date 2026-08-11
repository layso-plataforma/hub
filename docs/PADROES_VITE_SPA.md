# Padrões Vite SPA. Layso

**Versão:** 1.1
**Substitui:** `PADROES_NEXTJS.md`, que havia trocado o Vite por Next no app logado.

---

## 1. Por que a reversão

O Next entrou por um motivo só: backend no mesmo repositório, com Route Handlers para o proxy de IA e os webhooks de pagamento. Esse motivo se mantém com Vercel Functions num projeto `apps/api`, sem o Next. Trocar de framework não perde nada, e a stack volta ao Vite SPA do Contexto Mestre.

Números da medição da Fase 0:

| Medida | Valor |
|---|---|
| Dev, primeira visita a uma rota, webpack | 5,58s, compilação |
| Dev, primeira visita, Turbopack | 4,70s |
| Dev, visita aquecida | 218ms webpack, 110ms Turbopack |
| Prod, rota estática | 7ms |
| Round-trip ao Supabase em Oregon | ~230ms por chamada, ~0,8s por página logada |
| Build a frio | 132s |

Leitura honesta, para não vender ilusão:

- Os 8s eram compilação do dev webpack. Somem em produção e não são motivo para trocar de framework.
- Os ~0,8s por página são latência do Supabase em Oregon. Resolvidos movendo a região para São Paulo, independente do framework.

O ganho real do SPA é a navegação no cliente. Dado de tenant não pode ser cacheado no servidor, então no Next toda tela logada é `force-dynamic`, um render de servidor com round-trips ao Supabase a cada navegação. No SPA, depois da carga inicial, navegar entre telas é troca de rota no cliente, sem ir ao servidor, com dado servido pelo cache do React Query. Somado a isso: modelo mais simples, sem RSC, sem Server Actions, sem middleware, sem a regra do `'use client'` na folha, e sem os travamentos de compile do dev.

---

## 2. Stack revisada

App logado do contratante: Vite, React, TypeScript, Tailwind v4, shadcn/ui sobre Radix, React Router, `@supabase/supabase-js`, React Query, Zod.

Backend, projeto separado: Vercel Functions em `apps/api`, com Hono. Modelo de referência em produção: `academia-digital-v2`.

Hospedagem: Vercel. `apps/web` como site estático, `apps/api` na região `gru1`, São Paulo. Nunca `fra1`. O `apps/web` consome o `apps/api` por URL em `VITE_API_URL`.

Site público por contratante: motor ZBH, inalterado.

Saem: Next, App Router, `@supabase/ssr`, Server Components, Server Actions, middleware de framework. Entram: React Router, guarda de rota no cliente, `@supabase/supabase-js` com sessão em localStorage.

---

## 3. Estrutura de repositório

`apps/web` e `apps/api` são projetos Vercel separados, cada um com Root Directory próprio. O backend não fica acoplado ao app de contratante. Mobile, na Fase 2, e os portais de proprietário e inquilino, na Fase 4, consomem o mesmo `apps/api`.

```
hub/
  apps/
    web/                     SPA do contratante. Projeto Vercel, static
      index.html
      vite.config.ts
      vercel.json
      src/                   rotas React Router, telas
    api/                     backend Hono. Projeto Vercel proprio, gru1
      api/
        index.ts             app Hono unico
      vercel.json
      package.json
    mobile/                  fase 2, consome apps/api
  packages/
    core-auth/               cliente browser, sessao, guarda, tipos
    core-ui/                 design system
    core-ai/                 contratos e cliente de IA. Handler HTTP vive em apps/api
    core-fin/                contratos de pagamento. Handler HTTP vive em apps/api
    core-billing/ core-docs/
  modules/                   avaliacao, vistoria, imoveis, ...
  supabase/                  migrations, tests, seeds. Inalterado
  docs/
```

Consumo entre projetos: `apps/web` chama `apps/api` pela `VITE_API_URL`. Em dev, um proxy no `vite.config.ts` encaminha `/api` para o `apps/api` local, evitando CORS. Em prod, a chamada é cross-origin ao domínio do `apps/api`, que libera as origens conhecidas por `cors()`. Mobile é nativo, sem CORS.

Gerenciador: pnpm workspaces com Turborepo, inalterado.

---

## 4. Guarda de rota no cliente. RLS como única autorização real

Não há servidor no caminho da navegação, logo não há middleware. A guarda é no cliente, só para UX: um componente de rota protegida checa `supabase.auth.getSession()` e redireciona para `/login` quando não há sessão. Isso apenas esconde telas, não protege dado.

A autorização real é RLS no banco, em toda query, como sempre foi. Some a distinção `getUser` contra `getSession`: ela existia para validar a sessão no servidor do middleware. No SPA não há esse servidor. O cliente usa `getSession` para UX, e cada leitura e escrita é filtrada pela RLS com o JWT do usuário.

O `apps/api` expõe endpoints HTTP públicos. Cada rota valida o JWT do chamador, recebido no header Authorization vindo do cliente. Quando a rota só precisa agir como o usuário, cria um cliente Supabase com esse JWT e deixa a RLS filtrar. Quando precisa de `service_role`, para gravar `ia_consumos` ou processar webhook, valida a permissão antes com `app.tem_permissao`, a mesma regra que já valia para Route Handlers. `service_role` só vive no `apps/api`, nunca no bundle do cliente, nunca com prefixo `VITE_`.

---

## 5. Onde vivem core-ai e core-fin

Continuam pacotes: contratos, tipos e cliente. O que muda é o lar do handler HTTP. Antes seria Route Handler do Next. Agora é rota Hono em `apps/api`, projeto Vercel próprio em `gru1`, consumido por web, mobile e portais.

- `core-ai`: proxy de IA com cota. Cliente e contratos no pacote; a rota `/ia/...` no `apps/api`, usando `service_role` para gravar consumo, com checagem de permissão antes.
- `core-fin`: cobrança e webhooks. Contratos no pacote; a rota `/webhooks/...` no `apps/api`, validando a assinatura do gateway.

A pasta `supabase/functions` continua fora da Fase 0. O backend é o `apps/api` na Vercel, não Edge Functions do Supabase.

---

## 6. vercel.json de referência

Dois projetos, dois arquivos.

`apps/web/vercel.json`, SPA estático, fallback para o `index.html`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

`apps/api/vercel.json`, funções Hono em São Paulo:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "regions": ["gru1"],
  "functions": { "api/**/*.ts": { "maxDuration": 30 } },
  "rewrites": [{ "source": "/(.*)", "destination": "/api" }]
}
```

No `apps/api`, o rewrite manda tudo para a função Hono única, que roteia por path internamente, `/ia`, `/webhooks`. `regions: ["gru1"]` coloca o backend em São Paulo, colado no banco novo. CORS liberado por `cors()` do Hono, com allowlist das origens do web e dos portais.

Dev sem CORS, proxy no `apps/web/vite.config.ts`. O `apps/api` local roda na porta 3010, para não colidir com outros projetos na 3001:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3010', changeOrigin: true },
    },
  },
});
```

Em dev, o `apps/api` roda local em `http://localhost:3010`, via `@hono/node-server`. O dev server do Vite encaminha `/api` para ele, mesma origem no navegador, sem CORS. Em dev, `VITE_API_URL` fica relativa, `/api`, e usa o proxy. Em prod, `VITE_API_URL` aponta para o domínio do `apps/api`.

---

## 7. O que muda e o que não muda no banco

Não muda nada no banco. As 13 migrations, a RLS, os seeds, o hook de access token, a exposição do schema `app` e os tipos gerados ficam intactos. O SPA e o `apps/api` falam com o mesmo Supabase, mesma anon key no cliente, `service_role` só no `apps/api`.

Muda só o adjacente, fora do banco:

- Sessão em localStorage, padrão do `@supabase/supabase-js`, em vez de cookie do `@supabase/ssr`.
- Variáveis de ambiente com prefixo `VITE_` no cliente, em vez de `NEXT_PUBLIC_`. `VITE_API_URL` para o backend. `service_role` sem prefixo, só no `apps/api`.
- Leituras e escritas de tenant partem do navegador via supabase-js, com RLS. O `apps/api` entra só para IA, pagamento e o que exigir `service_role`.

---

## 8. O que se aproveita da Fase 0

- `core-ui` inteiro: tokens, Button, Input, Card, cn, QueryProvider. É React mais Tailwind, agnóstico de framework.
- `core-auth`: `client.ts` adaptado para supabase-js com localStorage, `session.ts` e `org.ts` reaproveitados, `org.ts` sem `router.refresh()`, os tipos sem mudança.
- Descartados de `core-auth`: `server.ts` e `middleware.ts`.
- `supabase/` inteiro, sem tocar.

---

*Documento interno. Substitui PADROES_NEXTJS.md.*
