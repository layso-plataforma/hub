// Modelo intermediario de documento (Lote 3.3). O core-docs monta este modelo a partir dos dados
// da avaliacao (montar-avaliacao.ts) e cada renderer (PDF agora, DOCX depois) le o MESMO modelo,
// sem reescrever a montagem. Nada aqui depende de pdfkit ou docx: e so estrutura.

export type Bloco =
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'pares'; itens: Array<{ chave: string; valor: string }> }
  | { tipo: 'tabela'; cabecalho: string[]; linhas: string[][] }
  | { tipo: 'imagens'; itens: Array<{ dados: Buffer; legenda: string | null }> };

export type SecaoDocumento = {
  titulo: string;
  blocos: Bloco[];
};

export type Marca = {
  nome: string;
  corPrimaria: string; // hex, ex "#064ACB"
  logo: Buffer | null;
};

export type DocumentoModelo = {
  // Sempre "Avaliacao Tecnica de Imoveis". O termo antigo proibido nunca aparece.
  titulo: string;
  numero: string;
  marca: Marca;
  secoes: SecaoDocumento[];
  // Linha de fecho: "{cidade}, {data}" e a assinatura do avaliador.
  fecho: { local: string; data: string; avaliador: string };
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
