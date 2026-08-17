// Renderer PDF do modelo de documento (Lote 3.3a), com pdfkit (Node, sem DOM). Le o DocumentoModelo
// e devolve um Buffer com o PDF. Layout funcional: cabecalho com marca, secoes com titulo em barra
// da cor da org, blocos (paragrafo, pares, tabela, imagens) e o fecho com local/data/assinatura.

import PDFDocument from 'pdfkit';
import type { Bloco, DocumentoModelo } from './modelo';

const MARGEM = 56;
const COR_TEXTO = '#0F172A';
const COR_APOIO = '#475569';

function corValida(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#064ACB';
}

export function renderizarPdf(doc: DocumentoModelo): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: 'A4', margin: MARGEM, bufferPages: true });
    const chunks: Buffer[] = [];
    pdf.on('data', (c: Buffer) => chunks.push(c));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    const marca = corValida(doc.marca.corPrimaria);
    const largura = pdf.page.width - MARGEM * 2;

    // Cabecalho: logo (se houver), titulo, numero.
    if (doc.marca.logo) {
      try {
        pdf.image(doc.marca.logo, MARGEM, MARGEM, { fit: [120, 48] });
      } catch {
        // logo invalido nao derruba o documento
      }
    }
    pdf.fillColor(marca).fontSize(20).text(doc.titulo, MARGEM, MARGEM + 4, { align: 'right' });
    pdf
      .fillColor(COR_APOIO)
      .fontSize(11)
      .text(`${doc.marca.nome}  ·  ${doc.numero}`, { align: 'right' });
    pdf.moveDown(1.2);
    pdf.moveTo(MARGEM, pdf.y).lineTo(MARGEM + largura, pdf.y).strokeColor(marca).lineWidth(2).stroke();
    pdf.moveDown(0.8);

    for (const secao of doc.secoes) {
      if (secao.blocos.length === 0) continue;
      garantirEspaco(pdf, 80);
      // Titulo da secao em barra da cor da marca.
      const yBarra = pdf.y;
      pdf.rect(MARGEM, yBarra, largura, 20).fill(marca);
      pdf.fillColor('#FFFFFF').fontSize(12).text(secao.titulo, MARGEM + 8, yBarra + 5);
      pdf.moveDown(0.6);
      pdf.fillColor(COR_TEXTO).fontSize(10);

      for (const bloco of secao.blocos) {
        renderBloco(pdf, bloco, largura);
      }
      pdf.moveDown(0.6);
    }

    // Fecho: local, data, assinatura do avaliador.
    garantirEspaco(pdf, 90);
    pdf.moveDown(1);
    const linhaFecho = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(', ');
    if (linhaFecho) pdf.fillColor(COR_TEXTO).fontSize(10).text(linhaFecho, { align: 'right' });
    pdf.moveDown(2);
    if (doc.fecho.avaliador) {
      pdf.text('_______________________________________', { align: 'right' });
      pdf.fillColor(COR_APOIO).text(doc.fecho.avaliador, { align: 'right' });
      pdf.text('Responsável técnico', { align: 'right' });
    }

    pdf.end();
  });
}

function garantirEspaco(pdf: PDFKit.PDFDocument, altura: number): void {
  if (pdf.y + altura > pdf.page.height - MARGEM) pdf.addPage();
}

function renderBloco(pdf: PDFKit.PDFDocument, bloco: Bloco, largura: number): void {
  pdf.fillColor(COR_TEXTO).fontSize(10);
  if (bloco.tipo === 'paragrafo') {
    pdf.text(bloco.texto, MARGEM, pdf.y, { width: largura, align: 'justify' });
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === 'pares') {
    for (const { chave, valor } of bloco.itens) {
      garantirEspaco(pdf, 16);
      const y = pdf.y;
      pdf.fillColor(COR_APOIO).text(`${chave}:`, MARGEM, y, { width: 160, continued: false });
      pdf.fillColor(COR_TEXTO).text(valor, MARGEM + 165, y, { width: largura - 165 });
    }
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === 'tabela') {
    const nc = bloco.cabecalho.length;
    const larguraCol = largura / nc;
    const linha = (celulas: string[], negrito: boolean) => {
      garantirEspaco(pdf, 18);
      const y = pdf.y;
      celulas.forEach((c, i) => {
        pdf
          .fillColor(negrito ? COR_TEXTO : COR_APOIO)
          .fontSize(negrito ? 10 : 9)
          .text(c, MARGEM + i * larguraCol, y, { width: larguraCol - 6 });
      });
      pdf.moveDown(0.2);
    };
    linha(bloco.cabecalho, true);
    for (const l of bloco.linhas) linha(l, false);
    pdf.moveDown(0.4);
    return;
  }
  // imagens
  for (const img of bloco.itens) {
    garantirEspaco(pdf, 180);
    try {
      pdf.image(img.dados, MARGEM, pdf.y, { fit: [largura, 160], align: 'center' });
      pdf.moveDown(0.2);
    } catch {
      // imagem invalida: ignora, nao derruba o documento
    }
    if (img.legenda) {
      pdf.fillColor(COR_APOIO).fontSize(9).text(img.legenda, { width: largura, align: 'center' });
    }
    pdf.moveDown(0.5);
  }
}
