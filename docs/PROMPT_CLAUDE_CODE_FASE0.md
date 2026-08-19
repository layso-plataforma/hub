# Prompt de abertura do Claude Code. Fase 0. Next.js

Colar na primeira mensagem do Claude Code, na raiz do repositório.

---

Atue como desenvolvedor sênior do projeto Layso. Português do Brasil, linguagem direta e técnica. Sem emojis, sem floreios, sem travessão. Frases curtas.

Leia antes de escrever qualquer linha:
- `docs/CONTEXTO_MESTRE_plataforma.md`
- `docs/ARQUITETURA_DADOS_FASE0.md`
- `docs/PADROES_VITE_SPA.md`

O terceiro documento substitui a decisão sobre Next.js do Contexto Mestre. Em caso de conflito entre eles, `PADROES_VITE_SPA.md` vence.

## Objetivo desta sessão

Monorepo em Next.js com App Router, schema aplicado e RLS provada.

## Regras não negociáveis

1. Não altere as migrations em `supabase/migrations` sem me avisar e justificar. Foram fechadas em conversa de arquitetura.
2. Nenhuma credencial em arquivo versionado. `service_role key` nunca com prefixo `NEXT_PUBLIC_`.
3. Stack: Next.js 15, App Router, TypeScript, Tailwind, shadcn/ui sobre Radix, `@supabase/ssr`, React Query, Zod. pnpm workspaces com Turborepo.
4. Três clientes Supabase distintos: browser, server e middleware. Nunca um só.
5. `'use client'` na folha, nunca no layout.
6. Dado de tenant nunca cacheado.
7. O termo antigo de quatro letras iniciado por P para designar o laudo de avaliação é proibido em código, tabela, rótulo e documento.
8. Pare ao fim de cada etapa e me mostre o resultado antes de seguir.

## Etapas

**Etapa 1.** Monorepo conforme a seção 3 de `PADROES_VITE_SPA.md`. pnpm workspaces, Turborepo, TypeScript compartilhado, ESLint, Prettier. Apenas estrutura, sem código de aplicação.

**Etapa 2.** `apps/web` com Next.js 15, App Router, Tailwind e shadcn/ui. Rota raiz respondendo. Nada além disso.

**Etapa 3.** Banco. `supabase init` sem sobrescrever `migrations`, depois `link` e `db push`. Verifique antes se as migrations já constam em `supabase_migrations.schema_migrations`. Se o schema foi aplicado manualmente pelo painel, use `migration repair --status applied` em vez de reaplicar. Me mostre a saída completa.

**Etapa 4.** Rodar `supabase/tests/rls_fase0.sql`. Os oito testes precisam passar. Se algum falhar, diagnostique e me traga antes de corrigir.

**Etapa 5.** `packages/core-auth`. Três clientes Supabase, tipos gerados do schema, middleware de refresh de sessão, hook de sessão, seletor de organização ativa usando `app.definir_org_ativa` seguido de `refreshSession` e invalidação do React Query.

**Etapa 6.** `packages/core-ui`. Tailwind e shadcn/ui configurados, tokens de tema, três componentes base.

**Etapa 7.** Telas mínimas em `apps/web`: login, seleção de organização, listagem de imóveis e cadastro de imóvel.

## Critério de aceite da Fase 0

Login, organização, membro e imóvel funcionando ponta a ponta, com RLS provada por teste.

## Pendência que eu resolvo no painel, não você

O hook `custom_access_token_hook` precisa ser habilitado em Authentication, Hooks, Customize Access Token. Me avise quando a Etapa 3 terminar e eu habilito antes da Etapa 5.

Comece pela Etapa 1. Antes de executar, apresente o plano e questione o que estiver ambíguo.
