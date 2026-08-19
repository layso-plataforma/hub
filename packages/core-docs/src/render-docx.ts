// Renderer DOCX do modelo de documento (Lote 3.3c, chassi ABNT no 4.1), com a lib docx (Node). Le o
// MESMO DocumentoModelo do render-pdf e devolve um Buffer .docx. Prova do modelo intermediario: um
// segundo renderer, sem reescrever a montagem. Capa em secao propria (sem cabecalho/rodape); corpo
// em segunda secao com cabecalho (nome da org) e rodape (contato + numero de pagina).

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeightRule,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { dimensoesImagem, orientacaoFoto } from './imagem';
import type { Bloco, DocumentoModelo } from './modelo';

const COR_TEXTO = '0F172A';
const COR_APOIO = '475569';
const COR_BORDA = 'DCE3ED';
const COR_SUP_SUAVE = 'F7F9FC';
const COR_MUTED = 'F1F4F8';
const VERDE = '159447';
const VERDE_BG = 'EAF8EF';
const VERM = 'DC2626';
const VERM_BG = 'FEECEC';
const AMBAR = 'D98A00';
const AMBAR_BG = 'FFF5DE';

function corHex(hex: string): string {
  const limpo = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '064ACB';
  return limpo.toUpperCase();
}

// Mistura hex (sem '#') com branco (0..1), para tons suaves de fundo. Espelha o color-mix do tema.
function misturaDocx(hex: string, brancoPct: number): string {
  const canal = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  const m = (v: number) => Math.round(v + (255 - v) * brancoPct);
  const h = (v: number) => m(canal(v)).toString(16).padStart(2, '0');
  return `${h(0)}${h(2)}${h(4)}`.toUpperCase();
}

function tipoImagem(buf: Buffer): 'png' | 'jpg' {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return 'png';
}

function celulaSemBorda(children: Array<Paragraph>, width: number, align: (typeof AlignmentType)[keyof typeof AlignmentType]): TableCell {
  const semBorda = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } as const;
  return new TableCell({
    width: { size: width, type: WidthType.PERCENTAGE },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: semBorda, bottom: semBorda, left: semBorda, right: semBorda },
    children: children.length ? children : [new Paragraph({ alignment: align, children: [] })],
  });
}

const SEM_BORDA = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } as const;
const BORDA_CAIXA = {
  top: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA },
  bottom: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA },
  left: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA },
  right: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA },
  insideHorizontal: SEM_BORDA,
  insideVertical: SEM_BORDA,
} as const;
const BORDAS_ZERO = {
  top: SEM_BORDA,
  bottom: SEM_BORDA,
  left: SEM_BORDA,
  right: SEM_BORDA,
  insideHorizontal: SEM_BORDA,
  insideVertical: SEM_BORDA,
} as const;

function espacador(): Paragraph {
  return new Paragraph({ text: '', spacing: { after: 120 } });
}

// Uma caixa emoldurada de largura total (borda + fundo suave), com paragrafos dentro.
function caixaEmoldurada(children: Paragraph[], fundo: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDA_CAIXA,
    rows: [
      new TableRow({
        cantSplit: true, // box nao parte entre paginas (item 4)
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: fundo },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children,
          }),
        ],
      }),
    ],
  });
}

function blocoParaParagrafos(bloco: Bloco, cor: string): Array<Paragraph | Table> {
  if (bloco.tipo === 'paragrafo') {
    return [
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        children: [new TextRun(bloco.texto)],
        spacing: { after: 120 },
      }),
    ];
  }
  if (bloco.tipo === 'pares') {
    return bloco.itens.map(
      (p) =>
        new Paragraph({
          children: [
            new TextRun({ text: `${p.chave}: `, bold: true, color: COR_APOIO }),
            new TextRun({ text: p.valor, color: COR_TEXTO }),
          ],
          spacing: { after: 40 },
        }),
    );
  }
  if (bloco.tipo === 'tabela') {
    const alinhar = (i: number) =>
      bloco.alinhamento?.[i] === 'direita' ? AlignmentType.RIGHT : AlignmentType.LEFT;
    const cel = (
      txt: string,
      i: number,
      opts: { negrito: boolean; cor: string; fundo?: string; caixaAlta?: boolean },
    ) =>
      new TableCell({
        shading: opts.fundo ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fundo } : undefined,
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        children: [
          new Paragraph({
            alignment: alinhar(i),
            children: [
              new TextRun({ text: opts.caixaAlta ? txt.toUpperCase() : txt, bold: opts.negrito, color: opts.cor }),
            ],
          }),
        ],
      });
    const linhaTab = (
      celulas: string[],
      opts: { negrito: boolean; cor: string; fundo?: string; caixaAlta?: boolean },
    ) => new TableRow({ children: celulas.map((c, i) => cel(c, i, opts)) });
    const rows = [
      linhaTab(bloco.cabecalho, { negrito: true, cor: COR_TEXTO, fundo: COR_MUTED, caixaAlta: true }),
      ...bloco.linhas.map((l) => linhaTab(l, { negrito: false, cor: COR_APOIO })),
    ];
    if (bloco.total)
      rows.push(
        linhaTab(bloco.total, { negrito: true, cor, fundo: misturaDocx(cor, 0.9), caixaAlta: true }),
      );
    // Colunas proporcionais no caso de 3 colunas (Quadro): metodos larga, valores estreitas.
    const colunas = bloco.cabecalho.length === 3 ? [4680, 2620, 2060] : undefined;
    return [
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: colunas, rows }),
      espacador(),
    ];
  }
  if (bloco.tipo === 'caixaImovel') {
    const dentro: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: bloco.titulo, bold: true, color: COR_TEXTO, size: 24 })],
      }),
    ];
    if (bloco.texto)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 80 },
          children: [new TextRun({ text: bloco.texto, color: COR_APOIO, size: 19 })],
        }),
      );
    return [caixaEmoldurada(dentro, COR_SUP_SUAVE), espacador()];
  }
  if (bloco.tipo === 'fatores') {
    const boxCell = (titulo: string, itens: string[], corBox: string, fundo: string) =>
      new TableCell({
        width: { size: 50, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: fundo },
        margins: { top: 120, bottom: 120, left: 140, right: 140 },
        borders: BORDAS_ZERO,
        children: [
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: corBox, space: 2 } },
            spacing: { after: 80 },
            children: [new TextRun({ text: titulo, bold: true, color: corBox, size: 17 })],
          }),
          ...(itens.length
            ? itens.map(
                (it) =>
                  new Paragraph({
                    spacing: { after: 40 },
                    children: [
                      new TextRun({ text: '•  ', color: corBox }),
                      new TextRun({ text: it, color: COR_TEXTO, size: 19 }),
                    ],
                  }),
              )
            : // Estado vazio: sem marcador, texto em cinza.
              [
                new Paragraph({
                  children: [new TextRun({ text: 'Nenhum fator informado', color: COR_APOIO, size: 19 })],
                }),
              ]),
        ],
      });
    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: BORDAS_ZERO,
        columnWidths: [4680, 4680],
        rows: [
          new TableRow({
            cantSplit: true, // os dois boxes nao partem entre paginas (item 4)
            children: [
              boxCell('FATORES VALORIZANTES', bloco.valorizantes, VERDE, VERDE_BG),
              boxCell('FATORES DEPRECIANTES', bloco.depreciantes, VERM, VERM_BG),
            ],
          }),
        ],
      }),
      espacador(),
    ];
  }
  if (bloco.tipo === 'destaqueValor') {
    const dentro: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: bloco.rotulo.toUpperCase(), color: COR_APOIO, size: 18, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 60 },
        children: [new TextRun({ text: bloco.valor, bold: true, color: COR_TEXTO, size: 56 })],
      }),
    ];
    if (bloco.extenso)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: `(${bloco.extenso})`, italics: true, color: COR_APOIO, size: 22 })],
        }),
      );
    if (bloco.nota)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120 },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: misturaDocx(cor, 0.88) },
          children: [new TextRun({ text: bloco.nota, color: cor, size: 18 })],
        }),
      );
    return [caixaEmoldurada(dentro, COR_SUP_SUAVE), espacador()];
  }
  if (bloco.tipo === 'liquidacao') {
    const valorRun = [new TextRun({ text: bloco.valor, bold: true, color: COR_TEXTO, size: 26 })];
    if (bloco.extenso)
      valorRun.push(new TextRun({ text: `   (${bloco.extenso})`, color: COR_APOIO, size: 20 }));
    return [
      caixaEmoldurada(
        [
          new Paragraph({ children: [new TextRun({ text: bloco.texto, color: COR_TEXTO, size: 20 })] }),
          new Paragraph({ spacing: { before: 80 }, children: valorRun }),
        ],
        COR_SUP_SUAVE,
      ),
      espacador(),
    ];
  }
  if (bloco.tipo === 'badgeGrau') {
    const [corBadge, fundo] =
      bloco.nivel === 3
        ? [VERDE, VERDE_BG]
        : bloco.nivel === 2
          ? [AMBAR, AMBAR_BG]
          : bloco.nivel === 1
            ? [VERM, VERM_BG]
            : [COR_APOIO, COR_MUTED];
    const saida: Array<Paragraph | Table> = [
      new Paragraph({
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: fundo },
        spacing: { after: 120 },
        children: [
          new TextRun({ text: `Grau de Fundamentação: ${bloco.rotulo}`, bold: true, color: corBadge, size: 20 }),
        ],
      }),
    ];
    if (bloco.texto)
      saida.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          border: { left: { style: BorderStyle.SINGLE, size: 18, color: misturaDocx(cor, 0.3), space: 12 } },
          children: [new TextRun({ text: bloco.texto, color: COR_TEXTO })],
          spacing: { after: 120 },
        }),
      );
    return saida;
  }
  return [];
}

// Anexo fotografico (Lote 4.3) em DOCX: heading por orientacao + grid de 3 colunas por tabela.
// Cada grupo so aparece se tiver foto; linha de 3 nao parte entre paginas (cantSplit).
function tamanhoImagemDocx(buf: Buffer): { width: number; height: number } {
  const d = dimensoesImagem(buf);
  if (!d || d.largura === 0 || d.altura === 0) return { width: 150, height: 150 };
  const asp = d.altura / d.largura;
  if (asp > 1) {
    const h = 200;
    return { width: Math.round(h / asp), height: h };
  }
  const w = 180;
  return { width: w, height: Math.round(w * asp) };
}

function grupoAnexoDocx(
  titulo: string,
  fotos: Array<{ dados: Buffer; legenda: string | null }>,
  cor: string,
): Array<Paragraph | Table> {
  const heading = new Paragraph({
    spacing: { before: 280, after: 120 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: cor, space: 4 } },
    keepNext: true,
    children: [new TextRun({ text: titulo, bold: true, color: COR_TEXTO, size: 27 })],
  });
  const celula = (f: { dados: Buffer; legenda: string | null }) => {
    const tam = tamanhoImagemDocx(f.dados);
    const filhos: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({ data: f.dados, type: tipoImagem(f.dados), transformation: tam }),
        ],
      }),
    ];
    if (f.legenda)
      filhos.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: f.legenda, size: 16, color: COR_APOIO })],
        }),
      );
    return new TableCell({
      width: { size: 33.33, type: WidthType.PERCENTAGE },
      borders: BORDAS_ZERO,
      margins: { top: 60, bottom: 60, left: 60, right: 60 },
      children: filhos,
    });
  };
  const linhas: TableRow[] = [];
  for (let i = 0; i < fotos.length; i += 3) {
    const grupo = fotos.slice(i, i + 3);
    while (grupo.length < 3) grupo.push({ dados: Buffer.alloc(0), legenda: null });
    linhas.push(
      new TableRow({
        cantSplit: true,
        children: grupo.map((f) =>
          f.dados.length === 0
            ? new TableCell({ width: { size: 33.33, type: WidthType.PERCENTAGE }, borders: BORDAS_ZERO, children: [new Paragraph({ text: '' })] })
            : celula(f),
        ),
      }),
    );
  }
  return [
    heading,
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: BORDAS_ZERO, rows: linhas }),
    espacador(),
  ];
}

function anexoDocx(
  fotos: Array<{ dados: Buffer; legenda: string | null }>,
  cor: string,
): Array<Paragraph | Table> {
  if (fotos.length === 0) return [];
  const verticais = fotos.filter((f) => orientacaoFoto(f.dados) === 'vertical');
  const horizontais = fotos.filter((f) => orientacaoFoto(f.dados) === 'horizontal');
  const saida: Array<Paragraph | Table> = [];
  if (verticais.length > 0) saida.push(...grupoAnexoDocx('Anexo Fotográfico – Verticais', verticais, cor));
  if (horizontais.length > 0)
    saida.push(...grupoAnexoDocx('Anexo Fotográfico – Horizontais', horizontais, cor));
  return saida;
}

// Capa: logo, titulo grande, regua da marca, subtitulo ABNT, local/data. Secao propria, limpa.
function paginaCapa(doc: DocumentoModelo, cor: string): Array<Paragraph | Table> {
  const filhos: Array<Paragraph | Table> = [];

  if (doc.marca.logo) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 2400, after: 200 },
        children: [
          new ImageRun({
            data: doc.marca.logo,
            type: tipoImagem(doc.marca.logo),
            transformation: { width: 150, height: 70 },
          }),
        ],
      }),
    );
  } else if (doc.marca.nome) {
    // Fallback: nome da org em texto quando nao ha logo.
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 2600, after: 200 },
        children: [new TextRun({ text: doc.marca.nome, bold: true, size: 40, color: COR_TEXTO })],
      }),
    );
  } else {
    filhos.push(new Paragraph({ text: '', spacing: { before: 2600 } }));
  }

  filhos.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 160 },
      children: [new TextRun({ text: doc.titulo.toUpperCase(), bold: true, size: 52, color: COR_TEXTO })],
    }),
  );

  // Regua azul curta, centralizada (tabela 1x1 preenchida da marca).
  filhos.push(
    new Table({
      alignment: AlignmentType.CENTER,
      width: { size: 1440, type: WidthType.DXA },
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      },
      rows: [
        new TableRow({
          height: { value: 40, rule: HeightRule.EXACT },
          children: [
            new TableCell({
              shading: { type: ShadingType.CLEAR, color: 'auto', fill: cor },
              children: [new Paragraph({ text: '' })],
            }),
          ],
        }),
      ],
    }),
  );

  for (const linha of doc.capa.subtitulo.split('\n')) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120 },
        children: [new TextRun({ text: linha, size: 24, color: COR_APOIO })],
      }),
    );
  }

  const localData = [doc.capa.local, doc.capa.data].filter(Boolean).join(', ');
  if (localData) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 5200 },
        children: [new TextRun({ text: localData, size: 22, color: COR_TEXTO })],
      }),
    );
  }

  return filhos;
}

// Fecho: local/data, linha de assinatura (tabela 1x1 com borda superior), nome, registro.
function fecho(doc: DocumentoModelo): Array<Paragraph | Table> {
  const filhos: Array<Paragraph | Table> = [];
  const localData = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(', ');
  if (localData) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 600, after: 400 },
        children: [new TextRun({ text: localData, color: COR_TEXTO })],
      }),
    );
  }
  if (!doc.fecho.avaliador) return filhos;

  const invisivel = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } as const;
  filhos.push(
    new Table({
      alignment: AlignmentType.CENTER,
      width: { size: 3600, type: WidthType.DXA },
      borders: {
        top: invisivel,
        bottom: invisivel,
        left: invisivel,
        right: invisivel,
        insideHorizontal: invisivel,
        insideVertical: invisivel,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: COR_TEXTO },
                bottom: invisivel,
                left: invisivel,
                right: invisivel,
              },
              children: [new Paragraph({ text: '' })],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80 },
      children: [new TextRun({ text: doc.fecho.avaliador, bold: true, color: COR_TEXTO })],
    }),
  );
  if (doc.fecho.registro) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: doc.fecho.registro, size: 18, color: COR_APOIO })],
      }),
    );
  }
  filhos.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'Responsável técnico', size: 18, color: COR_APOIO })],
    }),
  );
  return filhos;
}

export async function renderizarDocx(doc: DocumentoModelo): Promise<Buffer> {
  const cor = corHex(doc.marca.corPrimaria);

  // Corpo: titulos de secao (texto escuro negrito + regua fina da marca) + blocos + fecho.
  const corpo: Array<Paragraph | Table> = [];
  for (const secao of doc.secoes) {
    if (secao.blocos.length === 0) continue;
    const rotulo = secao.numero.includes('.')
      ? `${secao.numero} ${secao.titulo}`
      : `${secao.numero}. ${secao.titulo}`;
    corpo.push(
      new Paragraph({
        spacing: { before: 280, after: 120 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: cor, space: 4 } },
        keepNext: true, // nao separa o titulo do bloco seguinte (item 3)
        children: [new TextRun({ text: rotulo, bold: true, color: COR_TEXTO, size: 27 })],
      }),
    );
    for (const bloco of secao.blocos) {
      for (const p of blocoParaParagrafos(bloco, cor)) corpo.push(p);
    }
  }
  for (const p of fecho(doc)) corpo.push(p);
  for (const p of anexoDocx(doc.anexoFotos, cor)) corpo.push(p);

  // Cabecalho do corpo: nome da org centralizado + regua cinza.
  const cabecalho = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: COR_BORDA, space: 4 } },
        children: [new TextRun({ text: doc.marca.nome, size: 16, color: COR_APOIO })],
      }),
    ],
  });

  // Rodape do corpo: tagline (esq), contato (centro), numero de pagina (dir), em tabela sem borda.
  const contato = [doc.marca.endereco, doc.marca.site, doc.marca.email]
    .filter(Boolean)
    .map(
      (linha) =>
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: linha, size: 14, color: COR_APOIO })],
        }),
    );
  const rodape = new Footer({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: COR_BORDA },
          bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        },
        rows: [
          new TableRow({
            children: [
              celulaSemBorda(
                doc.marca.tagline
                  ? [
                      new Paragraph({
                        children: [new TextRun({ text: doc.marca.tagline, size: 14, color: COR_APOIO })],
                      }),
                    ]
                  : [],
                24,
                AlignmentType.LEFT,
              ),
              celulaSemBorda(contato, 52, AlignmentType.CENTER),
              celulaSemBorda(
                [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: 'Página ', size: 14, color: COR_APOIO }),
                      new TextRun({ children: [PageNumber.CURRENT], size: 14, color: COR_APOIO }),
                      new TextRun({ text: '/', size: 14, color: COR_APOIO }),
                      new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 14, color: COR_APOIO }),
                    ],
                  }),
                ],
                24,
                AlignmentType.RIGHT,
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const margem = { top: 1480, bottom: 1480, left: 1120, right: 1120, header: 720, footer: 560 };
  const documento = new Document({
    sections: [
      // Capa: sem cabecalho/rodape.
      {
        properties: { page: { margin: margem } },
        children: paginaCapa(doc, cor),
      },
      // Corpo: cabecalho e rodape proprios.
      {
        properties: { page: { margin: margem } },
        headers: { default: cabecalho },
        footers: { default: rodape },
        children: corpo,
      },
    ],
  });
  return Packer.toBuffer(documento);
}
