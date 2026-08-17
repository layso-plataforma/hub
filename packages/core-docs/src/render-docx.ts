// Renderer DOCX do modelo de documento (Lote 3.3c), com a lib docx (Node). Le o MESMO
// DocumentoModelo do render-pdf e devolve um Buffer .docx. E a prova do modelo intermediario:
// um segundo renderer, sem reescrever a montagem.

import {
  AlignmentType,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { Bloco, DocumentoModelo } from './modelo';

function corHex(hex: string): string {
  const limpo = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '064ACB';
  return limpo.toUpperCase();
}

function tipoImagem(buf: Buffer): 'png' | 'jpg' {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return 'png';
}

function blocoParaParagrafos(bloco: Bloco): Array<Paragraph | Table> {
  if (bloco.tipo === 'paragrafo') {
    return [new Paragraph({ children: [new TextRun(bloco.texto)], spacing: { after: 120 } })];
  }
  if (bloco.tipo === 'pares') {
    return bloco.itens.map(
      (p) =>
        new Paragraph({
          children: [new TextRun({ text: `${p.chave}: `, bold: true }), new TextRun(p.valor)],
          spacing: { after: 40 },
        }),
    );
  }
  if (bloco.tipo === 'tabela') {
    const linha = (celulas: string[], negrito: boolean) =>
      new TableRow({
        children: celulas.map(
          (c) =>
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: c, bold: negrito })] })],
            }),
        ),
      });
    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [linha(bloco.cabecalho, true), ...bloco.linhas.map((l) => linha(l, false))],
      }),
      new Paragraph({ text: '', spacing: { after: 120 } }),
    ];
  }
  // imagens
  const paras: Paragraph[] = [];
  for (const img of bloco.itens) {
    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            data: img.dados,
            type: tipoImagem(img.dados),
            transformation: { width: 360, height: 240 },
          }),
        ],
      }),
    );
    if (img.legenda) {
      paras.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: img.legenda, italics: true, size: 18 })],
          spacing: { after: 120 },
        }),
      );
    }
  }
  return paras;
}

export async function renderizarDocx(doc: DocumentoModelo): Promise<Buffer> {
  const cor = corHex(doc.marca.corPrimaria);
  const filhos: Array<Paragraph | Table> = [];

  // Cabecalho.
  filhos.push(
    new Paragraph({
      children: [new TextRun({ text: doc.titulo, bold: true, color: cor, size: 40 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `${doc.marca.nome}  ·  ${doc.numero}`, color: '475569', size: 22 })],
      spacing: { after: 200 },
    }),
  );

  for (const secao of doc.secoes) {
    if (secao.blocos.length === 0) continue;
    filhos.push(
      new Paragraph({
        children: [new TextRun({ text: secao.titulo, bold: true, color: cor, size: 26 })],
        spacing: { before: 200, after: 80 },
        border: { bottom: { color: cor, size: 6, space: 2, style: 'single' } },
      }),
    );
    for (const bloco of secao.blocos) {
      for (const p of blocoParaParagrafos(bloco)) filhos.push(p);
    }
  }

  // Fecho.
  const linhaFecho = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(', ');
  if (linhaFecho) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun(linhaFecho)],
        spacing: { before: 300 },
      }),
    );
  }
  if (doc.fecho.avaliador) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun('_______________________________________')],
        spacing: { before: 300 },
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: doc.fecho.avaliador, color: '475569' })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: 'Responsável técnico', color: '475569', size: 18 })],
      }),
    );
  }

  const documento = new Document({ sections: [{ children: filhos }] });
  return Packer.toBuffer(documento);
}
