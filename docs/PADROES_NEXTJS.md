# Padrões Next.js. Layso

**Versão:** 1.0
**Substitui:** a decisão sobre Next.js da seção 3 do Contexto Mestre, que rejeitava o framework no app logado.

---

## 1. Por que mudou

O motivo aceito é backend no mesmo repositório. Route Handlers absorvem a camada de IA e os webhooks de pagamento sem depender de Edge Functions do Supabase.

O motivo recusado seria SEO. O app logado não é indexado, e a vitrine pública já é atendida pelo ZBH.

**Consequência direta:** `core-ai` e `core-fin` deixam de ser Edge Functions e viram rotas de servidor do próprio app. A pasta `supabase/functions` sai da Fase 0.

---

## 2. Stack revisada

**App logado do contratante**
Next.js 15 com App Router, React, TypeScript, Tailwind, shadcn/ui sobre Radix, `@supabase/ssr`, React Query, Zod.

React Router sai. O roteamento é do framework.

**Hospedagem**
Vercel. Mesma conta do ZBH.

**Site público por contratante**
Motor ZBH, sem alteração. Consome a API de imóveis como serviço.

**Bibliotecas de domínio**
As mesmas do AvalieGO. Todas são client-only e exigem tratamento. Ver seção 6.

---

## 3. Estrutura de repositório revisada

```
hub/
  apps/
    web/                    Next.js, app logado
      app/
        (publico)/          login, cadastro, recuperacao
        (app)/              area logada, exige sessao
          [organizacao]/    tenant na rota
        api/
          ia/               proxy de IA com cota
          webhooks/         gateway de pagamento
      middleware.ts
    mobile/                 app de campo, fase 2
  packages/
    core-auth/              clientes Supabase, sessao, guardas
    core-billing/
    core-docs/
    core-ai/                cliente e contratos. A rota vive em apps/web
    core-fin/
    core-ui/                design system
  modules/
    avaliacao/ vistoria/ imoveis/ crm/ locacao/ financeiro/
    fiscal/ documentos/ portais/ manutencao/ captacao/ sitebuilder/
  supabase/
    migrations/
    tests/
  docs/
```

Gerenciador: pnpm workspaces com Turborepo.

---

## 4. Três clientes Supabase, não um

Erro mais comum em Next com Supabase. Cada contexto exige um cliente diferente.

| Contexto | Onde vive | Uso |
|---|---|---|
| Browser | `core-auth/client.ts` | Client Components, mutações do usuário |
| Server | `core-auth/server.ts` | Server Components, Route Handlers, Server Actions |
| Middleware | `core-auth/middleware.ts` | Refresh de sessão a cada requisição |

Todos os três usam a `anon key` e respeitam RLS.

**A `service_role key` tem uso restrito.** Somente em Route Handler, e somente quando a operação exige ignorar RLS de propósito: gravar `ia_consumos`, processar webhook de pagamento, rotina administrativa. Toda função que usa `service_role` valida permissão manualmente antes, com `app.tem_permissao`. RLS não protege quem usa `service_role`.

Regra escrita: a `service_role key` nunca aparece em variável com prefixo `NEXT_PUBLIC_`.

---

## 5. Sessão e organização ativa

O claim `organizacao_ativa` é injetado no JWT pelo hook `custom_access_token_hook`, criado na migration 0013.

Habilitar no painel: Authentication, Hooks, Customize Access Token. Sem isso o claim não existe e `app.org_ativa()` retorna nulo.

**Fluxo de troca de organização:**

1. Usuário escolhe a organização na interface.
2. Chamada de `app.definir_org_ativa(uuid)`. A função valida o vínculo.
3. `supabase.auth.refreshSession()`. O token novo carrega o claim novo.
4. Invalidar o cache do React Query. Dados do tenant anterior não podem sobreviver à troca.

O passo 4 é o que costuma ser esquecido e gera vazamento visual entre tenants.

**Middleware** faz o refresh do token a cada requisição e redireciona para login quando não há sessão. Não faz autorização. Autorização é RLS no banco, sempre.

---

## 6. Bibliotecas client-only

`fabric`, `leaflet`, `html2canvas`, `jspdf`, `docx`, `xlsx`, `browser-image-compression`, `recharts`.

Todas quebram em renderização de servidor. Padrão obrigatório:

```ts
const Mapa = dynamic(() => import('./Mapa'), { ssr: false });
```

Não tente contornar com `typeof window !== 'undefined'` espalhado pelo componente. Isola no `dynamic` e pronto.

---

## 7. Regra de `'use client'`

A diretiva vai na folha, nunca no layout.

Layout marcado como client arrasta a árvore inteira para o cliente e anula o motivo de ter escolhido Next. Provider que precisa ser client, como o do React Query, vira componente próprio e é importado no layout de servidor.

Componente com estado, evento ou hook de browser é client. O resto é servidor.

---

## 8. Cache

Dados de tenant nunca são cacheados por padrão.

Toda leitura de dado do contratante em Server Component roda dinâmica. Cache estático só para conteúdo público, sem sessão.

Um dado de tenant cacheado e servido a outro tenant é incidente de segurança, não bug de performance.

---

## 9. Variáveis de ambiente

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=
IA_PROVEDOR_PADRAO=
```

Tudo com `NEXT_PUBLIC_` vai para o bundle e é público. Nada sensível recebe esse prefixo.

Credencial de provedor de IA e de gateway não fica em variável de ambiente do app. Fica no Supabase Vault, referenciada por `ia_provedores.referencia_segredo` e `gateways_pagamento.referencia_segredo`.

---

## 10. O que a mudança não altera

As 13 migrations. As 40 tabelas. A RLS. O storage com path por organização. O modelo de dados inteiro.

Supabase é agnóstico de framework. Nenhum trabalho de arquitetura de dados foi perdido.
