# Layso

Plataforma de gestão imobiliária. Codinome interno: Layso.

## Estado

Fase 0. Fundação da estrutura nova.

## Stack

Next.js 15 com App Router, React, TypeScript, Tailwind, shadcn/ui sobre Radix, Supabase, React Query, Zod. Monorepo com pnpm workspaces e Turborepo. Hospedagem na Vercel.

Site público por contratante: motor ZBH, serviço separado.

## Estrutura

```
apps/       web (Next.js), mobile
packages/   core-auth, core-billing, core-docs, core-ai, core-fin, core-ui
modules/    avaliacao, vistoria, imoveis, crm, locacao, financeiro, fiscal,
            documentos, portais, manutencao, captacao, sitebuilder
supabase/   migrations, tests
docs/       contexto mestre, arquitetura de dados, padroes Next.js, prompts
```

## Banco

13 migrations, 40 tabelas, RLS forçada em todas.

```bash
supabase link --project-ref jbyhknlnagxyghtwrbph
supabase db push
```

Depois rodar `supabase/tests/rls_fase0.sql`. Os oito testes precisam passar antes da Fase 1.

O hook `custom_access_token_hook` precisa ser habilitado em Authentication, Hooks, Customize Access Token. Sem ele o claim de organização ativa não existe.

## Regras

1. Nenhuma credencial em arquivo versionado. `service_role` nunca com prefixo `NEXT_PUBLIC_`.
2. Toda chamada de IA passa por rota de servidor com controle de cota.
3. Multi-tenant desde a primeira migration.
4. O imóvel é entidade central. Avaliação, vistoria, contrato, anúncio e site apontam para ele.
5. Delete físico bloqueado. Exclusão apenas via `app.excluir()`.
6. Dado de tenant nunca cacheado.
