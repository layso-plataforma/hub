# Layso

Plataforma de gestão imobiliária multi-tenant. Codinome interno: Layso. Estrutura nova, do zero. Os sistemas de origem (AvalieGO, app de vistoria, ZBH) entram como módulos. Nunca o inverso.

## Fase atual

Fase 0. Fundação. Critério de aceite: login, organização, membro e imóvel funcionando ponta a ponta, com RLS provada por teste. O teste é `supabase/tests/rls_fase0.sql`, oito casos, todos verdes.

## Documentos, fonte da verdade

Ler antes de escrever qualquer linha. Em conflito entre eles, `PADROES_VITE_SPA.md` vence.

- `docs/CONTEXTO_MESTRE_plataforma.md`: visão, roadmap, o que migra e como.
- `docs/ARQUITETURA_DADOS_FASE0.md`: modelo de dados, RLS, convenções. 13 migrations, 40 tabelas.
- `docs/PADROES_VITE_SPA.md`: decisões de frontend e backend. Vite SPA mais backend em `apps/api`. Precede o Contexto Mestre.
- `docs/PROMPT_CLAUDE_CODE_FASE0.md`: roteiro de execução da Fase 0.

Este arquivo é um resumo operacional. Não duplica o modelo de dados nem as políticas de RLS. Para detalhe, ir ao doc.

## Precedência de regras

Em conflito entre uma regra global do usuário, fora deste repositório, como as de `~/.claude/rules/`, e os docs do projeto em `docs/`, os docs do projeto vencem. O Layso tem stack e design definidos em doc próprio. Antes de aplicar qualquer regra externa que toque no que os docs definem, sinalizar o conflito e confirmar. Regra externa vale no contexto dela, não como padrão do projeto.

### Conflitos conhecidos com regras globais

Resolvidos a favor dos docs do Layso. Não reaplicar as versões globais:

1. `bsoft/estilo-pt.md` diz PT-PT. Layso é PT-BR.
2. `bsoft/migracoes-aditivas.md` cita Prisma, `tenantId` e `status` como String. Layso usa Supabase puro, `organizacao_id`, snake_case e enums em `app`. A regra global inteira não se aplica.
3. `bsoft/transcricao-literal.md`, regra de Inputs. Layso usa shadcn canônico.
4. `ecc/common/testing.md`, TDD e 80% de cobertura. Não se aplica à Fase 0. Reavaliar na Fase 1.

## Stack

Stack em migração para Vite SPA, decisão em `docs/PADROES_VITE_SPA.md`, é a Parte 2. Código atual ainda em Next.js 15 com App Router e `@supabase/ssr`, até a migração concluir. Fixos nos dois: React, TypeScript, Tailwind v4, shadcn/ui sobre Radix, React Query, Zod, monorepo pnpm com Turborepo, hospedagem Vercel. Backend próprio em `apps/api` com Hono. Site público por contratante: motor ZBH, serviço separado. Detalhe em `docs/PADROES_VITE_SPA.md` seção 2.

## Estrutura

- `apps/`: `web` (Next.js, app logado), `mobile` (campo, Fase 2).
- `packages/`: `core-auth`, `core-billing`, `core-docs`, `core-ai`, `core-fin`, `core-ui`.
- `modules/`: `avaliacao`, `vistoria`, `imoveis`, `crm`, `locacao`, `financeiro`, `fiscal`, `documentos`, `portais`, `manutencao`, `captacao`, `sitebuilder`.
- `supabase/`: `migrations`, `tests`. `docs/`: contexto, arquitetura, padrões, prompts.

Árvore completa em `docs/PADROES_VITE_SPA.md` seção 3. `apps/api`, backend próprio, entra na Parte 2.

## Regras não negociáveis

1. Não alterar `supabase/migrations` sem avisar e justificar. Foram fechadas em conversa de arquitetura.
2. Nenhuma credencial em arquivo versionado. `service_role` nunca com prefixo `NEXT_PUBLIC_`.
3. Stack fixa, acima. pnpm workspaces com Turborepo.
4. Três clientes Supabase distintos: browser, server e middleware. Nunca um só.
5. `'use client'` na folha, nunca no layout.
6. Dado de tenant nunca cacheado.
7. Termo proibido. A palavra antiga de quatro letras iniciada por P para o laudo de avaliação. Proibida em código, tabela, rótulo e documento. Usar "avaliação técnica de imóveis".
8. Parar ao fim de cada etapa e mostrar o resultado antes de seguir.

## Padrões Next.js

- Três clientes Supabase: browser em `core-auth/client.ts`, server em `core-auth/server.ts`, middleware em `core-auth/middleware.ts`. Todos usam a anon key e respeitam RLS.
- `service_role` só em Route Handler, e só quando a operação exige ignorar RLS de propósito. Valida permissão antes com `app.tem_permissao`.
- `'use client'` só na folha. Provider que precisa ser client, como o do React Query, vira componente próprio, importado no layout de servidor.
- Dado de tenant nunca cacheado. Server Component que lê dado de tenant roda dinâmico. Cache estático só para conteúdo público sem sessão.
- Libs client-only (`fabric`, `leaflet`, `html2canvas`, `jspdf`, `docx`, `xlsx`, `browser-image-compression`, `recharts`) sempre via `dynamic(() => import('./X'), { ssr: false })`.

## Sessão e organização ativa

Troca de organização, nesta ordem. Se o passo 2 falhar, abortar. Não seguir para o refresh nem para a limpeza. Meia troca é pior que nenhuma.

1. Usuário escolhe a organização.
2. `app.definir_org_ativa(uuid)`. A função valida o vínculo. Falha aqui aborta os passos seguintes.
3. `supabase.auth.refreshSession()`. O token novo carrega o claim.
4. `queryClient.clear()`. Descarta o cache client. Dado do tenant anterior não pode sobreviver à troca.
5. `router.refresh()`. Descarta o cache RSC. O React Query só limpa o cache client. Dado de tenant lido em Server Component vem no payload RSC, cache separado, e precisa deste passo.

Os passos 4 e 5 são os esquecidos e geram vazamento entre tenants. O claim `organizacao_ativa` vem do hook `custom_access_token_hook`. Habilitar o hook no painel é responsabilidade do dono do projeto.

Middleware: só faz refresh de sessão e redirect por presença de sessão. Não autoriza. Usa `getUser()`, nunca `getSession()`. `getSession()` lê o cookie sem validar a assinatura no servidor. Autorização é RLS no banco.

## Banco

13 migrations, 40 tabelas, RLS forçada em todas. No projeto novo em São Paulo, aplicar as 13 via `supabase db push`, projeto vazio, exceção autorizada. Num projeto já aplicado, não reaplicar nem rodar `db push`: verificar `supabase_migrations.schema_migrations` e, se preciso, `supabase migration repair --status applied`. Modelo e políticas em `docs/ARQUITETURA_DADOS_FASE0.md`.

Guardas que afetam qualquer código:

- RLS por tenant. Leitura por `app.pertence(organizacao_id)`, escrita sensível por `app.tem_permissao`.
- Soft delete. `excluido_em` nulo é ativo. Delete físico bloqueado. Exclusão só por `app.excluir(tabela, id)`.
- Imóvel é entidade central. Avaliação, vistoria, contrato, anúncio e site apontam para ele.

## Segredos

Nunca versionar. `.env` fica no gitignore. `.env.example` só com placeholders vazios. `service_role` nunca com prefixo `NEXT_PUBLIC_`. Chaves de IA e de gateway ficam no Supabase Vault, referenciadas por `referencia_segredo`, nunca em coluna nem em env do app. Segredo exposto por engano: rotacionar de imediato, não basta reverter.

## Idioma e estilo

PT-BR. Sem emoji, sem travessão, frases curtas, técnico e direto.

## Comandos

A preencher conforme as etapas avançam.

- `corepack enable pnpm` para habilitar o pnpm (Etapa 1).
- `pnpm dev`, `pnpm build`, `pnpm lint` após a Etapa 1.
- `supabase migration list`, `supabase migration repair --status applied` na Etapa 3. Nunca `db push`.
