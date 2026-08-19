// Modelo intermediario de documento (Lote 3.3). O core-docs monta este modelo a partir dos dados
// da avaliacao (montar-avaliacao.ts) e cada renderer (PDF agora, DOCX depois) le o MESMO modelo,
// sem reescrever a montagem. Nada aqui depende de pdfkit ou docx: e so estrutura.

export type Bloco =
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'pares'; itens: Array<{ chave: string; valor: string }> }
  | {
      // tabela: com linha final destacada (total) e alinhamento por coluna, opcionais.
      tipo: 'tabela';
      cabecalho: string[];
      linhas: string[][];
      total?: string[];
      alinhamento?: Array<'esquerda' | 'direita'>;
    }
  // Lote 4.2: componentes especiais. Reapresentacao visual dos mesmos campos, sem mudar valor.
  // Do Imovel: box com titulo de areas centralizado + texto descritivo.
  | { tipo: 'caixaImovel'; titulo: string; texto: string }
  // Fatores: dois boxes lado a lado, valorizantes (verde) e depreciantes (vermelho).
  | { tipo: 'fatores'; valorizantes: string[]; depreciantes: string[] }
  // Conclusao: box grande com valor em destaque, extenso e campo de arbitrio (nota +-X%).
  | { tipo: 'destaqueValor'; rotulo: string; valor: string; extenso: string; nota: string }
  // Liquidacao: box compacto com a frase, o valor e o extenso.
  | { tipo: 'liquidacao'; texto: string; valor: string; extenso: string }
  // Fundamentacao: badge de grau com cor dinamica (nivel 1/2/3) + texto de justificativa.
  | { tipo: 'badgeGrau'; rotulo: string; nivel: number | null; texto: string };

export type SecaoDocumento = {
  // Numero da secao no laudo: "1", "10.1", etc. O renderer monta "1. Titulo" ou "10.1 Titulo".
  numero: string;
  titulo: string;
  blocos: Bloco[];
};

export type Marca = {
  nome: string;
  corPrimaria: string; // hex, ex "#064ACB". Mesma fonte do --brand do app (organizacoes.cor_primaria).
  logo: Buffer | null;
  // Contato da org para o rodape de pagina. Omitido gracioso quando vazio.
  tagline: string;
  endereco: string;
  site: string;
  email: string;
};

export type DocumentoModelo = {
  // Sempre "Avaliacao Tecnica de Imoveis". O termo antigo proibido nunca aparece.
  titulo: string;
  numero: string;
  marca: Marca;
  // Capa: subtitulo ABNT e local/data no rodape da capa.
  capa: { subtitulo: string; local: string; data: string };
  secoes: SecaoDocumento[];
  // Fecho: "{cidade}, {data}", assinatura do avaliador e o registro no conselho (ABNT).
  fecho: { local: string; data: string; avaliador: string; registro: string };
  // Anexo fotografico (Lote 4.3), renderizado depois da assinatura, agrupado por orientacao.
  anexoFotos: Array<{ dados: Buffer; legenda: string | null }>;
};

// Entrada da montagem: colunas promovidas de avaliacoes + jsonb das secoes por codigo + fotos +
// marca da org. E o que o endpoint (3.3b) le do banco e passa para montarDocumentoAvaliacao.
export type DadosAvaliacao = {
  numero: string;
  finalidade: string | null;
  metodologia: string | null;
  data_vistoria: string | null;
  data_referencia: string | null;
  data_conclusao: string | null;
  valor_total: number | null;
  valor_terreno: number | null;
  valor_benfeitorias: number | null;
  valor_locacao_sugerido: number | null;
  valor_liquidacao_forcada: number | null;
  campo_arbitrio_pct: number | null;
  grau_fundamentacao: number | null;
  // conteudo jsonb por codigo_secao (do_imovel, valores, conclusao, ...).
  secoes: Record<string, Record<string, unknown>>;
  fotos: Array<{ dados: Buffer; legenda: string | null }>;
  marca: Marca;
};
