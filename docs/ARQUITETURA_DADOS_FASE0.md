# Arquitetura de Dados. Fase 0

**Versão:** 1.0
**Escopo:** núcleo, avaliação técnica e vistoria. Nada da Fase 3 em diante.
**Saída:** 14 migrations, 40 tabelas, RLS forçada em todas.

---

## 1. Diagrama do núcleo

```
auth.users
    |
    v
  perfis (1 CPF = 1 login global)
    |
    | N:N via membros
    v
organizacoes ---- organizacao_pai_id (matriz e filial)
    |
    +-- membros ------ membro_papeis ---- papeis ---- papel_permissoes ---- permissoes
    |      |                                  (por organizacao ou de sistema)
    |      +-- pessoa_id (opcional)
    |
    +-- enderecos
    |
    +-- pessoas ------ pessoa_vinculos (cliente, proprietario, inquilino, fiador)
    |
    +-- imoveis  <=== ENTIDADE CENTRAL
    |      |
    |      +-- endereco_id            (obrigatorio)
    |      +-- responsavel_membro_id  (obrigatorio)
    |      +-- proprietario_id        (opcional)
    |      +-- imovel_proprietarios   (coproprietarios com percentual)
    |      +-- imovel_midias
    |
    +-- contratos ---- contrato_partes
    |
    +-- avaliacoes ---- avaliacao_secoes (15 secoes em jsonb)
    |      |            avaliacao_comparativos
    |      |            avaliacao_anexos
    |      +-- avaliacao_templates
    |
    +-- vistorias ---- vistoria_ambientes ---- vistoria_itens ---- vistoria_fotos
    |      |           vistoria_assinaturas
    |      |           vistoria_contestacoes
    |      +-- vistoria_referencia_id (comparativo entrada e saida)
    |
    +-- eventos ---- evento_vinculos (timeline unificada)
    +-- auditoria    (trilha tecnica, separada da timeline)
    +-- notificacoes
    +-- assinaturas ---- assinatura_modulos
    +-- gateways_pagamento
    +-- ia_saldos, ia_consumos
```

Globais, sem tenant: `permissoes`, `planos`, `plano_modulos`, `ia_provedores`, `ia_modelos`, papéis de sistema, templates de sistema.

---

## 2. Decisão sobre pessoas

**Uma tabela, não cinco.** Cliente, proprietário, inquilino, fiador e corretor externo são qualificações da mesma entidade, registradas em `pessoa_vinculos`. A mesma pessoa pode ser proprietária de um imóvel e inquilina de outro na mesma organização, sem duplicar cadastro.

**Separação entre identidade e relacionamento:**

| Conceito | Tabela | Escopo | Regra |
|---|---|---|---|
| Quem faz login | `perfis` | Global | Um CPF, um registro, válido em todas as organizações |
| Onde faz login | `membros` | Por tenant | N:N. O mesmo perfil pode ser membro de várias organizações |
| Quem aparece em documento | `pessoas` | Por tenant | Único por `(organizacao_id, documento)` |

Duas imobiliárias podem ter o mesmo CPF na carteira sem enxergar uma a outra. Quando essa pessoa acessa o portal, `pessoas.perfil_id` liga o registro ao login e ela vê apenas os próprios vínculos.

**Corretor:** é `membro` porque tem login e consome assento. Ganha registro em `pessoas` apenas quando precisa constar como parte em contrato ou laudo. Ligação por `membros.pessoa_id`.

---

## 3. Imóvel como entidade central

Registro mínimo válido: organização, endereço e membro responsável. Proprietário é opcional. Isso mantém a avaliação avulsa vendável, sem exigir cadastro de dono.

Ganchos previstos, todos por FK explícita para `imoveis.id`:

| Consumidor | Coluna | Fase |
|---|---|---|
| Avaliação | `avaliacoes.imovel_id` | 1 |
| Vistoria | `vistorias.imovel_id` | 2 |
| Contrato | `contratos.imovel_id` | 4 |
| Mídia e anúncio | `imovel_midias.imovel_id` | 3 |
| Site público | `imoveis.slug_site`, `publicar_no_site` | 6 |
| Timeline | `evento_vinculos.imovel_id` | 0 |
| Repasse e fiscal | `imovel_proprietarios` com percentual | 4 e 5 |

`imoveis.origem` distingue imóvel que entrou por avaliação, vistoria, captação ou carteira. Avaliação avulsa não polui o estoque comercial.

Atributos variáveis por tipo ficam em `caracteristicas jsonb`. Campos usados em filtro, listagem e BI são coluna real e indexada.

---

## 4. Estratégia de RLS

Predicado único, aplicado em todas as tabelas de domínio:

```sql
app.pertence(organizacao_id)
```

Ele resolve para: staff da plataforma, ou organização na qual o usuário é membro ativo.

**Recursão resolvida.** A política de `membros` não pode consultar `membros`. Todas as resoluções passam por funções `security definer` com `search_path` fixo:

| Função | Uso |
|---|---|
| `app.organizacoes_do_usuario()` | Lista de tenants do usuário |
| `app.pertence(uuid)` | Predicado padrão de leitura |
| `app.tem_permissao(uuid, text)` | Escrita sensível, granular |
| `app.modulo_ativo(uuid, text)` | Produto contratado |
| `app.org_ativa()` | Tenant ativo da sessão, via claim |
| `app.is_staff()` | Staff por claim de JWT, nunca por linha em `membros` |

**Padrão de política por tabela de domínio:** `select` por `app.pertence`, `insert` e `update` por `app.tem_permissao`, `delete using (false)`.

**Exceções deliberadas:**
- `perfis`: visível para si mesmo e para quem compartilha organização.
- `vistoria_assinaturas` e `vistoria_contestacoes`: o signatário externo enxerga o próprio registro pelo portal.
- `eventos` e `evento_vinculos`: append-only, `update` e `delete` bloqueados.
- `auditoria`: leitura por permissão explícita, escrita apenas por trigger.
- `ia_consumos`: leitura pelo tenant, escrita apenas pela Edge Function via `service_role`.

**Storage:** path obrigatório `{organizacao_id}/{entidade_id}/{arquivo}`. A política espelha a RLS do banco. Path fora da convenção retorna nulo e nega acesso.

---

## 5. Timeline unificada

Duas tabelas, não uma coluna de histórico em cada entidade.

`eventos` guarda o fato. `evento_vinculos` liga o mesmo fato a várias entidades. Uma visita registrada aparece na linha do tempo do imóvel, do cliente e do corretor sem triplicar registro.

Sem polimorfismo. Nada de `entidade_tipo` mais `entidade_id`. São colunas de FK nullable com check de exatamente uma preenchida. Integridade referencial preservada, índice funcional por entidade.

`auditoria` é outra coisa. Guarda diff de campo, IP e user agent. Alimentada por trigger nas oito tabelas sensíveis. Não aparece na timeline de negócio.

---

## 6. Convenções

**Nomenclatura.** Português, snake_case, sem acento, tabelas no plural. Enums em `app`, valores em português. FK no formato `entidade_id`.

**Chaves.** PK `uuid` com `gen_random_uuid()`. Toda tabela de domínio carrega `organizacao_id` mesmo quando derivável por join. Custo de storage baixo, ganho de RLS e de índice alto.

**Colunas de controle.** `criado_em`, `atualizado_em`, `criado_por`, `atualizado_por`, `excluido_em`. Instaladas por `app.aplicar_padroes()`, junto com RLS forçada e triggers.

**Soft delete.** `excluido_em` nulo significa ativo. Todo índice único é parcial com `where excluido_em is null`. Delete físico bloqueado por política em todas as tabelas de domínio. Exclusão via `app.excluir(tabela, id)`.

**Append-only sem soft delete:** `eventos`, `evento_vinculos`, `auditoria`, `ia_consumos`, `notificacoes`.

**Credenciais.** Nenhuma chave em coluna. `ia_provedores.referencia_segredo` e `gateways_pagamento.referencia_segredo` guardam o nome do segredo no Supabase Vault. Provedores nascem inativos.

---

## 7. Ordem de execução

```
0001_fundacao.sql                extensoes, schema app, enums, utilitarios
0002_organizacoes_enderecos.sql  tenant e enderecos
0003_identidade_membros_papeis   perfis, membros, papeis, permissoes
0004_rls_nucleo.sql              funcoes security definer e politicas do nucleo
0005_pessoas.sql                 pessoas e vinculos
0006_imoveis.sql                 entidade central, proprietarios, midias
0007_contratos_stub.sql          stub para desbloquear a vistoria
0008_avaliacoes.sql              avaliacao tecnica, 15 secoes em jsonb
0009_vistorias.sql               vistoria, offline, assinatura, contestacao
0010_eventos_auditoria.sql       timeline, auditoria, notificacoes
0011_billing_ia.sql              planos, assinaturas, modulos, cota de IA
0012_storage_seeds.sql           buckets, permissoes, papeis, soft delete
0013_auth_hook_org_ativa.sql     hook de access token, org ativa e staff no JWT
0014_wrapper_definir_org_ativa.sql  wrapper public de definir_org_ativa
```

Aplicar com `supabase db push`. Sintaxe validada com o parser oficial do Postgres.

---

## 8. Teste de aceite da Fase 0

Critério do roadmap: login, organização, membro e imóvel funcionando ponta a ponta, com RLS provada por teste.

Sequência mínima:

1. Criar dois usuários em organizações diferentes.
2. Cada um cria um imóvel.
3. Usuário A consulta `imoveis`. Deve ver um registro, nunca dois.
4. Usuário A tenta `update` no imóvel de B. Deve retornar zero linhas.
5. Usuário A tenta `delete` no próprio imóvel. Deve falhar por política.
6. Usuário A chama `app.excluir('imoveis', id)`. Deve marcar `excluido_em`.
7. Adicionar A como membro da organização de B. A passa a ver os dois imóveis.
8. Upload em `vistorias/{org_B}/...` autenticado como A sem vínculo. Deve negar.

Sem esses oito passos verdes, a Fase 1 não começa.

---

## 9. Pendências que este schema não resolve

1. **Parceiro de pagamento.** `gateways_pagamento` está estruturado, mas a escolha entre Asaas, PJBank ou banco direto continua aberta. Trava a Fase 4. Precisa sair até o fim da Fase 1.
2. **Provedor de IA padrão.** A camada nasce agnóstica com fallback por prioridade. Falta decidir o provedor primário e gravar a chave no Vault.
3. **Tabela de precificação de avarias.** `vistoria_itens.valor_ressarcimento` existe, mas a tabela de preços por tipo de avaria é modelagem da Fase 2.
4. **Contrato completo.** O stub cobre o vínculo. Garantia, reajuste, rescisão e régua entram na Fase 4, sem alterar as chaves criadas agora.
5. **Condomínio como entidade.** Hoje é texto em `imoveis.condominio_nome`. Vira tabela na Fase 3.
