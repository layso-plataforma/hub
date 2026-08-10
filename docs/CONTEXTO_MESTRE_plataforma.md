# Contexto Mestre da Plataforma Imobiliária

**Uso:** colar no início de qualquer chat novo do projeto, ou manter como arquivo do Projeto.
**Versão:** 1.0
**Data:** agosto de 2026
**Substitui:** a regra 2 original do projeto, que dizia que a plataforma nasceria da base do AvalieGO.

---

## 1. Decisão de arquitetura vigente

A plataforma é construída em **estrutura nova**, do zero, em repositório novo.

Os dois sistemas existentes não são a base. São **fontes de funcionalidade e de lógica de domínio** que serão absorvidas como módulos dentro da nova estrutura.

O AvalieGO atual **permanece em produção vendendo** durante toda a construção. Ele congela em manutenção corretiva. Nenhuma funcionalidade nova entra nele.

### 1.1 O que migra e como

| Ativo de origem | Destino | Forma de migração |
|---|---|---|
| 15 seções do formulário de avaliação | módulo `avaliacao` | Transcrição fiel com auditoria de campo a campo. Não reinventar |
| Calculadoras: CUB por estado, comparativo, capitalização de renda, capitalização comparativa | módulo `avaliacao` | Transcrição fiel com validação numérica contra o sistema atual |
| Camada SaaS: auth, perfis, papéis, planos, assinaturas, gateways, compra avulsa, admin, CMS de landing, configurações, templates, logs de auditoria, notificações, métricas, reporte de erros | pacotes `core-auth` e `core-billing` | Porte por cópia adaptada a multi-tenant. Não reescrever do zero |
| Geradores de documento: docx e jspdf do AvalieGO, docx do app de vistoria | pacote `core-docs` | Unificação em motor único de template com variáveis |
| Telas e serviços do app de vistoria: analyzeImage, structureInspectionNotes, execução por cômodo | módulo `vistoria` | Porte com refatoração. `App.tsx` de 69 KB não é portado como está |
| Schema e migrations Supabase existentes | nenhum | Servem de referência. Schema novo nasce multi-tenant |
| Chave Gemini no bundle | `core-ai` | Nunca migra. Vai para Edge Function com controle de cota |

### 1.2 O que não migra em nenhuma hipótese

- Arquivo `.env` versionado. Credenciais serão rotacionadas antes de qualquer coisa
- Resíduo de build: `lint.json`, `lint_output.json`, `build_log.txt`, `install_log.txt`
- Dependência `pg` no frontend
- Nomenclatura antiga em tabela, tipo, rótulo ou documento

---

## 2. Regras do projeto

1. **PROIBIDO** usar o termo antigo de quatro letras iniciado por P para designar o laudo de avaliação, em qualquer entrega, código, tabela, rótulo ou documento. Referir sempre como "avaliação com normas técnicas" ou "avaliação técnica de imóveis".
2. Estrutura nova absorve os sistemas existentes como módulos. Nunca o inverso.
3. Nenhuma chave de API pode ficar exposta no cliente. Toda chamada de IA passa por camada server-side com controle de cota.
4. Multi-tenant desde a primeira migration. Nada de adaptar depois.
5. O imóvel é entidade central do banco. Avaliação, vistoria, contrato, anúncio e site apontam para ele.
6. Antes de propor tecnologia nova, verificar se o que já existe no AvalieGO, no app de vistoria ou no ZBH resolve.
7. Trabalhar produto a produto, na ordem do roadmap. Cada fase entrega algo demonstrável e não deixa o sistema quebrado.
8. Stack fixa. Ver seção 3.

---

## 3. Stack

**App logado do contratante**
Vite, React, TypeScript, Tailwind, shadcn/ui sobre Radix, Supabase para auth, banco, storage e Edge Functions, React Query, React Router.

**Bibliotecas de domínio já validadas nos sistemas de origem**
docx, jspdf, xlsx, leaflet e react-leaflet, fabric, html2canvas, browser-image-compression, react-hook-form com zod, recharts.

**Site público por contratante**
Motor ZBH, já em produção na Vercel, consumindo a API de imóveis como serviço. Não é fork de código.

**Decisão sobre Next.js**
Não entra no app logado. A necessidade de SSR e SEO existe apenas na vitrine pública, e essa necessidade já está atendida pelo ZBH.

---

## 4. Estrutura de repositório alvo

```
plataforma/
  apps/
    web             SPA principal, app logado do contratante
    mobile          app de campo: vistoria, agenda, CRM leve
  packages/
    core-auth       autenticação, papéis, organizações, membros, RLS
    core-billing    planos, assinaturas, gateways, créditos de IA
    core-docs       motor único de template com variáveis, saída DOCX e PDF
    core-ai         proxy server-side de IA com cota. Visão, voz, texto
    core-fin        cobrança, split, conciliação, repasse, régua
    core-ui         design system único
  modules/
    avaliacao       15 seções e quatro calculadoras
    vistoria        execução por cômodo, IA, comparativo, contestação
    imoveis         entidade central, mídia, status, agenda
    crm             clientes, proprietários, leads, funil
    locacao         contrato, garantia, reajuste, rescisão, renovação
    financeiro      a pagar, a receber, comissão, fluxo de caixa, DRE
    fiscal          DIMOB, informe de rendimentos, NFS-e
    documentos      templates e assinatura eletrônica
    portais         portal do proprietário e do inquilino
    manutencao      ordem de serviço e chamados
    captacao        campo e prospecção
    sitebuilder     integração com o motor ZBH
  supabase/
    migrations
    functions
```

---

## 5. Estado dos ativos de origem

### 5.1 AvalieGO (sis-avaliego)

Origem Lovable. Stack Vite, React, TypeScript, Tailwind, shadcn/ui, Supabase, React Query, React Router.

Formulário de avaliação com 15 seções: Solicitante, Finalidade, Objeto, Do Imóvel, Localização, Situação Documental, Vistoria, Metodologia, Fatores, Valores, Liquidação, Justificativa, Considerações Finais, Conclusão, Avaliador.

Calculadoras: CUB com busca por estado, método comparativo, capitalização de renda, capitalização comparativa.

Camada SaaS completa e testada. Testes Playwright configurados. Migrations versionadas.

Pendências conhecidas: `.env` versionado, nomenclatura antiga, resíduo de build, dependência `pg` no frontend.

### 5.2 App de vistoria (sis-vistoria)

Gerado no Google AI Studio. React 19, Vite, TypeScript, Tailwind 4, `@google/genai`, docx, file-saver, lucide-react, motion.

Monolito de front-end. `App.tsx` de 69 KB. Sem backend, sem persistência, sem autenticação. Estado só em memória.

Serviços: `analyzeImage` com retry e backoff em 429, `structureInspectionNotes`, `generateDocxReport`.

Modelo de dados: Inspection, Room, InspectionItem com status conforme, não conforme e pendente, Photo com orientação, Evaluator.

Pendências conhecidas: chave Gemini exposta no bundle, sem persistência, sem multiusuário, sem offline, sem assinatura eletrônica, sem contestação, sem comparativo entrada e saída.

### 5.3 ZBH

Construtor de sites white-label em produção em zbh.com.br, na Vercel. Base do módulo de site do contratante, integrado como serviço.

---

## 6. Roadmap

**Fase 0. Fundação da estrutura nova**
Monorepo, schema multi-tenant, RLS, entidade `imoveis`, `core-auth`, `core-ai`, `core-ui`, esqueleto de `core-billing` e `core-docs`.
Critério de aceite: login, organização, membro e imóvel funcionando ponta a ponta, com RLS provada por teste.

**Fase 1. Avaliação técnica**
15 seções e quatro calculadoras sobre o novo núcleo, apontando para `imoveis`. Camada SaaS portada.
Critério de aceite: laudo de avaliação gerado na estrutura nova com resultado numérico idêntico ao do AvalieGO atual.

**Fase 2. Vistoria**
Persistência, offline com fila de sincronização, IA server-side, comparativo entrada e saída, assinatura eletrônica, contestação, cálculo de ressarcimento.
Critério de aceite: vistoria de saída de um contrato real, com laudo assinado pelas partes.

**Fase 3. Imóveis e CRM**
Cadastro completo, mídia, status, agenda de visitas, timeline. Clientes, proprietários, leads, funil kanban, distribuição de leads, captura de portais.

**Fase 4. Locação e financeiro**
Contrato, garantia, boleto e Pix, split, repasse, régua, reajuste, rescisão, portais de proprietário e inquilino, contas a pagar e receber, comissionamento.

**Fase 5. Fiscal**
DIMOB, informe de rendimentos, NFS-e. Pode rodar em paralelo à Fase 4 se houver time.

**Fase 6. Site do contratante**
Motor ZBH como serviço consumindo a API de imóveis.

**Fase 7. IA do corretor e marketplace**
Descrição de imóvel, SDR de WhatsApp com número único, marketplace de seguro, garantia e análise de crédito.

**Fase 8. Manutenção, captação e BI**

---

## 7. Decisões ainda em aberto

1. Nome definitivo do produto. Verificar INPI e domínio.
2. Plataforma única com módulos por plano, ou produtos separados que se integram.
3. Provedor de IA padrão ou camada agnóstica com fallback.
4. Parceiro de pagamento: Asaas, PJBank ou banco direto. **Trava a Fase 4. Precisa sair até o fim da Fase 1.**
5. Vamos ou não operar serviço, no modelo Propmind, além de vender software.
6. Confirmação de que o sexto site do dossiê é a Alude.
7. Orçamento para assinar Jetimob, Imobzi e Alude por um mês, para especificação por dentro.

As decisões 1, 2 e 5 travam a execução da skill `/plaid`. Rodar antes disso gera documento que será refeito.

---

## 8. Skills do projeto

Já disponíveis no ambiente: `plaid`, `humanizer`, `remotion-best-practices`, `frontend-design`.

Faltando instalar. Rodar no Claude Code, na raiz do projeto:

```bash
npx skills add https://github.com/vercel-labs/agent-browser --skill agent-browser
npx skills add https://github.com/vercel-labs/skills --skill find-skills
npx skills add https://github.com/mattpocock/skills --skill grill-me
npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines
npx skills add https://open.feishu.cn/ --skill lark-markdown
```

Prioridade: `agent-browser`. É a ferramenta para varrer a Alude com sessão logada e capturar os fluxos que faltam.

---

## 9. Prompt de abertura do chat de arquitetura de dados

Colar em chat novo, junto com este documento inteiro.

> Atue como sócio diretor estratégico e arquiteto de dados do projeto. Português do Brasil, linguagem direta, objetiva e técnica. Sem emojis, sem floreios, sem travessão. Frases curtas.
>
> Contexto no arquivo Contexto Mestre da Plataforma Imobiliária, anexo.
>
> Objetivo deste chat: fechar a modelagem de dados completa da Fase 0, pronta para o Claude Code executar.
>
> Entregas esperadas:
> 1. Diagrama de entidades do núcleo: `organizacoes`, `membros`, `perfis`, `papeis`, `imoveis`, `pessoas`, `enderecos`.
> 2. Decisão sobre como `pessoas` unifica cliente, proprietário, inquilino, fiador e corretor, ou se são entidades separadas.
> 3. Modelo de `imoveis` como entidade central, com os ganchos que avaliação, vistoria, contrato, anúncio e site vão usar.
> 4. Estratégia de RLS por tenant, com política escrita para cada tabela.
> 5. Estratégia de timeline unificada de contato e de imóvel, como estrutura de dados e não como tela.
> 6. Convenção de nomenclatura, chaves, soft delete e auditoria.
> 7. Arquivos de migration Supabase prontos.
>
> Restrições:
> - Multi-tenant desde a primeira migration.
> - Proibido o termo antigo de quatro letras iniciado por P em qualquer nome de tabela, coluna, tipo ou rótulo.
> - Toda tabela nasce com RLS habilitada.
> - Não modelar módulos das Fases 3 em diante. Só o núcleo, mais o que a avaliação e a vistoria precisam.
>
> Comece questionando o que estiver ambíguo antes de modelar.

---

## 10. Prompt de abertura do chat de módulo Vistoria

Colar em chat novo, junto com este documento.

> Atue como sócio diretor estratégico do projeto. Português do Brasil, linguagem direta, objetiva e técnica. Sem emojis, sem floreios, sem travessão.
>
> Contexto no arquivo Contexto Mestre da Plataforma Imobiliária e no Dossiê Competitivo, anexos.
>
> Objetivo deste chat: especificação funcional completa do módulo Vistoria, pronta para execução.
>
> Backlog obrigatório, nesta ordem:
> 1. Persistência com modelo Inspection, Room, InspectionItem, Photo
> 2. Vínculo obrigatório com `imoveis` e com `contratos`
> 3. IA server-side via Edge Function, com controle de cota
> 4. Offline-first com fila de sincronização e indicador de status visível
> 5. Comparativo entrada e saída item a item, com foto pareada por ângulo
> 6. Assinatura eletrônica multiparte no laudo
> 7. Fluxo de contestação pelo inquilino com prazo configurável
> 8. Tabela de precificação de avarias e cálculo automático de ressarcimento
> 9. Roteiro guiado por tipo de imóvel, com ângulos obrigatórios por cômodo
> 10. Foto obrigatória por item
> 11. Vistoria de rotina, além de entrada e saída
> 12. Laudo em PDF com identidade visual da imobiliária contratante
>
> Os itens 5, 7 e 8 são onde ganhamos do mercado. Nenhum concorrente pesquisado entrega contestação estruturada nem cálculo de ressarcimento.

---

*Documento interno.*
