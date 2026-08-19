# Layso

Plataforma de gestão imobiliária multi-tenant. Codinome interno: Layso. Estrutura nova, do zero. Os sistemas de origem (AvalieGO, app de vistoria, ZBH) entram como módulos. Nunca o inverso.

## Fase atual

Fase 0. Fundação. Critério de aceite: login, organização, membro e imóvel funcionando ponta a ponta, com RLS provada por teste. O teste é `supabase/tests/rls_fase0.sql`, oito casos, todos verdes.

## Documentos, fonte da verdade

Ler antes de escrever qualquer linha. Em conflito entre eles, `PADROES_VITE_SPA.md` vence.

- `docs/CONTEXTO_MESTRE_plataforma.md`: visão, roadmap, o que migra e como.
- `docs/ARQUITETURA_DADOS_FASE0.md`: modelo de dados, RLS, convenções. 14 migrations, 40 tabelas.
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

Vite, React, TypeScript, Tailwind v4, shadcn/ui sobre Radix, React Router, `@supabase/supabase-js`, React Query, Zod. Backend próprio em `apps/api` com Hono, Vercel Functions em `gru1`. Monorepo com pnpm workspaces e Turborepo. Hospedagem na Vercel. Site público por contratante: motor ZBH, serviço separado. Detalhe em `docs/PADROES_VITE_SPA.md`. A migração de Next para Vite é a Parte 2, em execução.

## Estrutura

- `apps/`: `web` (Vite SPA, app logado), `api` (Hono, Vercel Functions em gru1), `mobile` (campo, Fase 2).
- `packages/`: `core-auth`, `core-billing`, `core-docs`, `core-ai`, `core-fin`, `core-ui`.
- `modules/`: `avaliacao`, `vistoria`, `imoveis`, `crm`, `locacao`, `financeiro`, `fiscal`, `documentos`, `portais`, `manutencao`, `captacao`, `sitebuilder`.
- `supabase/`: `migrations`, `tests`, `seeds`. `docs/`: contexto, arquitetura, padrões, prompts.

Árvore completa em `docs/PADROES_VITE_SPA.md` seção 3.

## Regras não negociáveis

1. Não alterar `supabase/migrations` sem avisar e justificar. Foram fechadas em conversa de arquitetura.
2. Nenhuma credencial em arquivo versionado. `service_role` nunca com prefixo `VITE_`, e vive só no `apps/api`.
3. Stack fixa, acima. pnpm workspaces com Turborepo.
4. Um cliente Supabase no browser, `@supabase/supabase-js`, sessão em localStorage. O `apps/api` tem cliente server-side próprio. Nunca expor `service_role` no cliente.
5. Guarda de rota no cliente é só UX. Autorização é RLS no banco, em toda query.
6. Dado de tenant no cache do React Query com `staleTime` baixo, descartado na troca de organização. Nunca cacheado sem sessão.
7. Termo proibido. A palavra antiga de quatro letras iniciada por P para o laudo de avaliação. Proibida em código, tabela, rótulo e documento. Usar "avaliação técnica de imóveis".
8. Parar ao fim de cada etapa e mostrar o resultado antes de seguir.

## Padrões Vite SPA

- Um cliente Supabase no browser, `core-auth/client.ts` com `@supabase/supabase-js`, anon key, sessão em localStorage, respeita RLS.
- O `apps/api`, Hono, tem o cliente server-side. `service_role` só lá, e só quando a operação exige ignorar RLS de propósito. Valida o JWT do chamador e a permissão com `app.tem_permissao` antes.
- Sem middleware. Guarda de rota no cliente, via React Router, só para UX. Autorização é RLS.
- React Query em toda leitura de dado de tenant, com `staleTime` baixo e `refetchOnWindowFocus`. Prefetch nas rotas prováveis. Estado de carregamento por tela, nunca tela branca.
- Medir cache de navegação por análise de código ou pelo React Query Devtools, nunca por contagem visual na aba Network. `refetchOnWindowFocus` com um painel de DevTools lateral gera eventos de foco constantes que refazem as queries e mascaram a medição. O sintoma parece loop, mas é o observador causando refetch.
- Libs client-only (`fabric`, `leaflet`, `html2canvas`, `jspdf`, `docx`, `xlsx`, `browser-image-compression`, `recharts`) não precisam de guarda de SSR, o app é SPA. Code-split com `React.lazy` só pelo tamanho do bundle.

## Theming por tenant

Cor de marca por organização, lida de `organizacoes.cor_primaria`, aplicada em runtime.

- Tokens em `core-ui/theme.css`. Camada de sistema fixa (sidebar navy, superfícies, texto, borda, semânticos) e camada de marca (`--brand` mais derivados por `color-mix`). Ponte com o Tailwind por `@theme inline`, obrigatório para o override em runtime funcionar. Com `@theme` puro o valor é assado no build e o override não faz nada.
- `--brand` default é `#064ACB`. A marca entra só em botão primário, link, foco e indicador de seleção fora da sidebar. Sidebar e header são neutros fixos, nunca a marca.
- `ThemeProvider`, client, por prop `corPrimaria`, desacoplado de supabase e React Query. Valida a cor e injeta só `--brand` no `:root`. Hover, active, soft e border derivam por CSS.
- Gate de contraste: a cor do cliente precisa passar WCAG AA, razão maior ou igual a 4,5 contra o canvas `#F8FAFC`, a superfície clara mais escura onde a marca aparece (fundo e linhas em hover). Validar contra o canvas, e não contra branco puro, garante AA também sobre os cards brancos. Falhou ou hex inválido: usa o default e `console.warn`, não quebra a tela.
- Pendência para a tela futura de configuração de marca: hoje a falha de contraste só vai para o console. Quando existir UI de configuração de cor, o retorno de falha precisa ser visível na tela, não só no console.

## Sessão e organização ativa

Troca de organização, nesta ordem. Se o passo 2 falhar, abortar. Meia troca é pior que nenhuma.

1. Usuário escolhe a organização.
2. `app.definir_org_ativa(uuid)`. Valida o vínculo. Falha aqui aborta os passos seguintes.
3. `supabase.auth.refreshSession()`. O token novo carrega o claim.
4. `queryClient.clear()` e refetch. Descarta o cache do tenant anterior. É o passo esquecido, gera vazamento entre tenants.

O claim `organizacao_ativa` vem do hook `custom_access_token_hook`, habilitado no painel. Sem RSC não há `router.refresh`: o React Query é o único cache do cliente.

Guarda e autorização: o cliente usa `getSession()` para UX, esconder telas sem sessão. Não há middleware nem `getUser` de servidor no caminho. Autorização é RLS no banco, em toda query.

A RLS filtra por vínculo de membro, não pela organização ativa. Membro de várias organizações vê nas listagens os dados de todas elas juntos, não só o da org ativa. A org ativa serve para cabeçalho, cor da marca e para decidir em qual org o novo registro cai. É decisão de design da Fase 0, não bug. Detalhe e a decisão de produto em aberto (org ativa deveria filtrar?) em `docs/BACKLOG.md`, seção Multi-organização.

## Banco

14 migrations, 40 tabelas, RLS forçada em todas. No projeto novo em São Paulo, aplicar as 13 via `supabase db push`, projeto vazio, exceção autorizada. Num projeto já aplicado, não reaplicar nem rodar `db push`: verificar `supabase_migrations.schema_migrations` e, se preciso, `supabase migration repair --status applied`. Modelo e políticas em `docs/ARQUITETURA_DADOS_FASE0.md`.

Guardas que afetam qualquer código:

- RLS por tenant. Leitura por `app.pertence(organizacao_id)`, escrita sensível por `app.tem_permissao`.
- Soft delete. `excluido_em` nulo é ativo. Delete físico bloqueado. Exclusão só por `app.excluir(tabela, id)`.
- Imóvel é entidade central. Avaliação, vistoria, contrato, anúncio e site apontam para ele.

## Segredos

Nunca versionar. `.env` fica no gitignore. `.env.example` só com placeholders vazios. `service_role` nunca com prefixo `VITE_`, vive só no `apps/api`. Chaves de IA e de gateway ficam no Supabase Vault, referenciadas por `referencia_segredo`, nunca em coluna nem em env do app. Segredo exposto por engano: rotacionar de imediato, não basta reverter.

## Idioma e estilo

PT-BR. Sem emoji, sem travessão, frases curtas, técnico e direto.

## Comandos

- `corepack enable pnpm` para habilitar o pnpm.
- `pnpm dev` no `apps/web`, Vite, e no `apps/api`, Hono local. `pnpm build`, `pnpm lint`.
- `supabase db push` só em projeto novo vazio. Em projeto já aplicado, `supabase migration list` e, se preciso, `supabase migration repair --status applied`.
