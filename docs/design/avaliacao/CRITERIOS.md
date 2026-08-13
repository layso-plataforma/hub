# Critérios de mapeamento — Avaliação Técnica

Decisões transversais, confirmadas com o cliente, que valem para todos os documentos de mapeamento das 15 seções e das 4 calculadoras. Cada documento referencia este arquivo em vez de repetir o racional.

## Critério 1 — Coluna promovida em `avaliacoes` vs jsonb em `avaliacao_secoes`

Um campo só vai para **coluna promovida** em `avaliacoes` quando servir a pelo menos um destes três usos:

- (a) filtro de listagem ou busca;
- (b) agregação de BI ou relatório;
- (c) taxonomia curta e fechada (enum, categoria), **não** narrativa livre.

Narrativa, descrição longa ou texto de justificativa fica sempre em `avaliacao_secoes.conteudo` (jsonb), mesmo que exista uma coluna homônima na tabela `avaliacoes`. Nesse caso, o documento registra a coluna como **reservada para uso futuro** e explica o que ela deveria conter quando o produto tiver a taxonomia definida.

Caso ambíguo (campo que parece ter valor de filtro mas sem certeza): marcar **DECISÃO A CONFIRMAR** no documento e levar no resumo do lote. Não parar o trabalho, só sinalizar.

## Critério 2 — Snapshot de dados que espelham o imóvel

Qualquer campo de uma seção da avaliação que espelhe dado do imóvel (endereço, matrícula, IPTU, área, tipo, número de cômodos, etc.) é gravado como **snapshot no jsonb da seção**, pré-preenchido na criação da avaliação a partir do imóvel, e **nunca lido ao vivo** do imóvel depois.

Motivo, mais forte que imutabilidade de schema: a avaliação técnica de imóveis tem **valor probatório documental**. Ela precisa refletir o estado do imóvel no momento em que foi produzida, não o estado atual. Se o imóvel for atualizado depois (nova matrícula, IPTU recadastrado, reforma que muda a área), a avaliação já emitida não pode mudar de conteúdo por efeito de tabela: isso destruiria a validade dela como registro histórico. O schema reforça isso com `avaliacoes.bloqueada_em` e `avaliacoes.hash_documento`.

Consequência prática:

- Pré-preenchimento na criação: conveniência, lê do imóvel uma vez.
- Depois disso: a seção é dona do próprio valor congelado no jsonb.
- Leitura ao vivo do imóvel dentro de uma avaliação emitida: proibida.

## Termo proibido

A origem chama o documento de "Laudo" e usa o acrônimo de quatro letras iniciado por P (inclusive no nome do bucket de imagens, `ptam-images`). No Layso, o conceito é "avaliação técnica de imóveis"; o termo antigo não entra em nenhum artefato, código, tabela, rótulo ou nome de bucket novo. Referências aos arquivos de origem preservam o nome real do arquivo apenas como citação de caminho.
