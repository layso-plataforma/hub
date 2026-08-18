// Renderer PDF do modelo de documento (Lote 4.1: chassi ABNT), com pdfkit (Node, sem DOM). Le o
// DocumentoModelo e devolve um Buffer. Motor vetorial proprio, cursor de fluxo explicito e addPage
// sob controle: nao ha canvas rasterizado nem fatiamento, entao o bug de "transicao de folha
// corrompida" da origem (html2canvas) nao se herda. Boxes futuros serao atomicos (Lote 4.2).
//
// Estrutura: capa dedicada (sem cabecalho/rodape), paginas de conteudo com cabecalho (nome da org)
// e rodape (contato + numero de pagina) estampados por cima via bufferPages, barras de secao na cor
// da marca e o fecho com assinatura, registro no conselho e local/data.

import PDFDocument from 'pdfkit';
import { DEJAVU_SANS, DEJAVU_SANS_BOLD, DEJAVU_SANS_OBLIQUE } from './assets/fontes-embutidas';
import { orientacaoFoto } from './imagem';
import type { Bloco, DocumentoModelo } from './modelo';

// Fonte embutida com subset, em base64 no proprio JS (assets/fontes-embutidas.ts). Sem leitura de
// disco de proposito: o @vercel/node empacota api/index.ts com esbuild e inlina o core-docs, o que
// quebraria readFileSync + import.meta.url (caminho relativo perdido apos o bundle). Documento
// probatorio nao pode depender de fonte do leitor; DejaVu Sans, licenca livre. pdfkit faz subset ao
// embutir (emb:yes, sub:yes).
const FONTE = 'DocSans';
const FONTE_BOLD = 'DocSans-Bold';
const FONTE_ITALIC = 'DocSans-Italic';
const TTF_REGULAR = Buffer.from(DEJAVU_SANS, 'base64');
const TTF_BOLD = Buffer.from(DEJAVU_SANS_BOLD, 'base64');
const TTF_ITALIC = Buffer.from(DEJAVU_SANS_OBLIQUE, 'base64');

const MARGEM = { topo: 74, base: 74, lado: 56 };
const COR_TEXTO = '#0F172A';
const COR_APOIO = '#475569';
const COR_BORDA = '#DCE3ED';
const COR_MARCA_DEFAULT = '#064ACB';
// Superficies e semanticos, espelhando os tokens de core-ui/theme.css (servidor sem CSS).
const COR_SUP_SUAVE = '#F7F9FC';
const COR_MUTED = '#F1F4F8';
const VERDE = '#159447';
const VERDE_BG = '#EAF8EF';
const VERM = '#DC2626';
const VERM_BG = '#FEECEC';
const AMBAR = '#D98A00';
const AMBAR_BG = '#FFF5DE';

function corValida(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : COR_MARCA_DEFAULT;
}

// Mistura hex com branco (0..1): imita o color-mix do tema para tons suaves (fundo de pill, linha).
function mistura(hex: string, brancoPct: number): string {
  const canal = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  const m = (v: number) => Math.round(v + (255 - v) * brancoPct);
  const h = (v: number) => m(canal(v)).toString(16).padStart(2, '0');
  return `#${h(1)}${h(3)}${h(5)}`;
}

export function renderizarPdf(doc: DocumentoModelo): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({
      size: 'A4',
      margins: { top: MARGEM.topo, bottom: MARGEM.base, left: MARGEM.lado, right: MARGEM.lado },
      bufferPages: true,
    });
    const chunks: Buffer[] = [];
    pdf.on('data', (c: Buffer) => chunks.push(c));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    // Registra a familia embutida e a torna a fonte padrao.
    pdf.registerFont(FONTE, TTF_REGULAR);
    pdf.registerFont(FONTE_BOLD, TTF_BOLD);
    pdf.registerFont(FONTE_ITALIC, TTF_ITALIC);
    pdf.font(FONTE);

    const marca = corValida(doc.marca.corPrimaria);
    const largura = pdf.page.width - MARGEM.lado * 2;

    // Capa (pagina 0): sem cabecalho/rodape.
    desenharCapa(pdf, doc, marca, largura);

    // Conteudo: comeca em pagina nova.
    pdf.addPage();
    for (const secao of doc.secoes) {
      if (secao.blocos.length === 0) continue;
      manterSecaoJunta(pdf, secao.blocos, largura);
      desenharTituloSecao(pdf, secao.numero, secao.titulo, marca, largura);
      for (const bloco of secao.blocos) renderBloco(pdf, bloco, largura, marca);
      pdf.moveDown(0.7);
    }

    desenharFecho(pdf, doc, largura);
    renderAnexo(pdf, doc.anexoFotos, marca, largura);
    carimbarPaginas(pdf, doc, largura);
    pdf.end();
  });
}

function desenharCapa(
  pdf: PDFKit.PDFDocument,
  doc: DocumentoModelo,
  marca: string,
  largura: number,
): void {
  const W = pdf.page.width;
  const H = pdf.page.height;
  const centro = { x: MARGEM.lado, width: largura, align: 'center' as const };

  // Topo da capa: logo centralizado, se houver; senao, o nome da org em texto como fallback.
  const nomeTopo = () => {
    pdf.font(FONTE_BOLD).fontSize(20).fillColor(COR_TEXTO);
    pdf.text(doc.marca.nome, MARGEM.lado, 176, { width: largura, align: 'center' });
  };
  if (doc.marca.logo) {
    try {
      pdf.image(doc.marca.logo, (W - 150) / 2, 150, { fit: [150, 70], align: 'center' });
    } catch {
      if (doc.marca.nome) nomeTopo();
    }
  } else if (doc.marca.nome) {
    nomeTopo();
  }

  // Titulo grande centralizado.
  pdf.font(FONTE_BOLD).fontSize(26).fillColor(COR_TEXTO);
  pdf.text(doc.titulo.toUpperCase(), centro.x, 300, { width: largura, align: 'center' });

  // Regua da marca curta sob o titulo, acento fino.
  const barW = 72;
  const yBar = pdf.y + 12;
  pdf.rect((W - barW) / 2, yBar, barW, 2).fill(marca);

  // Subtitulo ABNT, duas linhas centralizadas.
  pdf.font(FONTE).fontSize(12).fillColor(COR_APOIO);
  pdf.text(doc.capa.subtitulo, MARGEM.lado, yBar + 22, { width: largura, align: 'center' });

  // Local e data no rodape da capa.
  const localData = [doc.capa.local, doc.capa.data].filter(Boolean).join(', ');
  if (localData) {
    pdf.font(FONTE).fontSize(11).fillColor(COR_TEXTO);
    pdf.text(localData, MARGEM.lado, H - 150, { width: largura, align: 'center' });
  }
}

// Titulo de secao no padrao da referencia: texto escuro em negrito, maior, com respiro em volta e
// uma regua fina abaixo. A marca aparece so na regua, discreta, nao como bloco de fundo.
function desenharTituloSecao(
  pdf: PDFKit.PDFDocument,
  numero: string,
  titulo: string,
  marca: string,
  largura: number,
): void {
  garantirEspaco(pdf, 66);
  const rotulo = numero === '' ? titulo : numero.includes('.') ? `${numero} ${titulo}` : `${numero}. ${titulo}`;
  pdf.moveDown(0.6);
  pdf.font(FONTE_BOLD).fontSize(13).fillColor(COR_TEXTO);
  pdf.text(rotulo, MARGEM.lado, pdf.y, { width: largura });
  pdf.moveDown(0.25);
  const yRegua = pdf.y;
  pdf.moveTo(MARGEM.lado, yRegua).lineTo(MARGEM.lado + largura, yRegua).strokeColor(marca).lineWidth(0.75).stroke();
  pdf.moveDown(0.6);
  pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO);
}

function desenharFecho(pdf: PDFKit.PDFDocument, doc: DocumentoModelo, largura: number): void {
  garantirEspaco(pdf, 130);
  pdf.moveDown(2);

  const localData = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(', ');
  if (localData) {
    pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO);
    pdf.text(localData, MARGEM.lado, pdf.y, { width: largura, align: 'center' });
    pdf.moveDown(2.5);
  }

  if (doc.fecho.avaliador) {
    const linhaW = 260;
    const xLinha = MARGEM.lado + (largura - linhaW) / 2;
    const yLinha = pdf.y;
    pdf.moveTo(xLinha, yLinha).lineTo(xLinha + linhaW, yLinha).strokeColor(COR_TEXTO).lineWidth(0.8).stroke();
    pdf.moveDown(0.6);
    pdf.font(FONTE_BOLD).fontSize(11).fillColor(COR_TEXTO);
    pdf.text(doc.fecho.avaliador, MARGEM.lado, pdf.y, { width: largura, align: 'center' });
    if (doc.fecho.registro) {
      pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
      pdf.text(doc.fecho.registro, MARGEM.lado, pdf.y, { width: largura, align: 'center' });
    }
    pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
    pdf.text('Responsável técnico', MARGEM.lado, pdf.y, { width: largura, align: 'center' });
  }
}

// Estampa cabecalho e rodape em todas as paginas menos a capa, depois de montar (numero total ja
// conhecido). Coordenadas absolutas e lineBreak:false para nunca adicionar pagina ao carimbar.
function carimbarPaginas(pdf: PDFKit.PDFDocument, doc: DocumentoModelo, largura: number): void {
  const W = pdf.page.width;
  const H = pdf.page.height;
  const range = pdf.bufferedPageRange();
  const total = range.count;
  const contato = [doc.marca.endereco, doc.marca.site, doc.marca.email].filter(Boolean);

  for (let i = range.start; i < range.start + total; i++) {
    if (i === range.start) continue; // capa
    pdf.switchToPage(i);
    // Zera a margem inferior desta pagina durante a estampa: sem isso, pdf.text perto da base
    // (y > altura - margem) dispara auto-paginacao e cria paginas em branco com o rodape picado.
    // E estampa por cima, nao fluxo, entao anular a margem aqui e seguro.
    pdf.page.margins.bottom = 0;

    // Cabecalho: nome da org centralizado + regua cinza.
    pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
    pdf.text(doc.marca.nome, MARGEM.lado, 42, { width: largura, align: 'center', lineBreak: false });
    pdf.moveTo(MARGEM.lado, 60).lineTo(W - MARGEM.lado, 60).strokeColor(COR_BORDA).lineWidth(0.5).stroke();

    // Rodape: regua cinza, tagline (esq), contato (centro, empilhado), numero de pagina (dir).
    const yBase = H - 62;
    pdf.moveTo(MARGEM.lado, yBase).lineTo(W - MARGEM.lado, yBase).strokeColor(COR_BORDA).lineWidth(0.5).stroke();
    pdf.font(FONTE).fontSize(7.5).fillColor(COR_APOIO);
    if (doc.marca.tagline) {
      pdf.text(doc.marca.tagline, MARGEM.lado, yBase + 12, {
        width: largura * 0.24,
        align: 'left',
        lineBreak: false,
      });
    }
    contato.forEach((linha, idx) => {
      pdf.text(linha, MARGEM.lado + largura * 0.26, yBase + 6 + idx * 9, {
        width: largura * 0.48,
        align: 'center',
        lineBreak: false,
      });
    });
    pdf.text(`Página ${i + 1}/${total}`, MARGEM.lado + largura * 0.76, yBase + 12, {
      width: largura * 0.24,
      align: 'right',
      lineBreak: false,
    });
  }
}

function garantirEspaco(pdf: PDFKit.PDFDocument, altura: number): void {
  if (pdf.y + altura > pdf.page.height - MARGEM.base) pdf.addPage();
}

// Altura aproximada do titulo de secao (respiro + linha + regua + respiro).
const ALTURA_TITULO = 42;

// Mantem a secao junta: se ela nao cabe no que resta da pagina mas cabe numa pagina limpa, quebra
// antes do titulo (itens 3 e 4: titulo nunca orfao, box nunca separado da secao). Secao maior que
// uma pagina inteira nao tem como caber junta: garante ao menos titulo + primeiro bloco juntos.
function manterSecaoJunta(pdf: PDFKit.PDFDocument, blocos: Bloco[], largura: number): void {
  const primeiro = blocos[0];
  if (!primeiro) return;
  const hSecao = ALTURA_TITULO + blocos.reduce((s, b) => s + alturaBloco(pdf, b, largura), 0);
  const alturaUtil = pdf.page.height - MARGEM.topo - MARGEM.base;
  const restante = pdf.page.height - MARGEM.base - pdf.y;
  if (hSecao <= restante) return;
  if (hSecao <= alturaUtil) {
    pdf.addPage();
    return;
  }
  if (ALTURA_TITULO + alturaBloco(pdf, primeiro, largura) > restante) pdf.addPage();
}

// Estimativa de altura de um bloco, espelhando o que cada renderer desenha (+8 do respiro final).
// Superestimar um pouco e seguro: quebra cedo em vez de deixar orfao.
function alturaBloco(pdf: PDFKit.PDFDocument, bloco: Bloco, largura: number): number {
  if (bloco.tipo === 'paragrafo') {
    pdf.font(FONTE).fontSize(10);
    return pdf.heightOfString(bloco.texto, { width: largura, align: 'justify' }) + 6;
  }
  if (bloco.tipo === 'pares') return bloco.itens.length * 16 + 6;
  if (bloco.tipo === 'tabela') {
    return (1 + bloco.linhas.length + (bloco.total ? 1 : 0)) * 22 + 12;
  }
  if (bloco.tipo === 'caixaImovel') {
    const pad = 12;
    const wInner = largura - pad * 2;
    pdf.font(FONTE_BOLD).fontSize(12);
    const hT = pdf.heightOfString(bloco.titulo, { width: wInner, align: 'center' });
    pdf.font(FONTE).fontSize(9.5);
    const hTx = bloco.texto ? pdf.heightOfString(bloco.texto, { width: wInner, align: 'justify' }) : 0;
    return pad + hT + (bloco.texto ? 8 : 0) + hTx + pad + 8;
  }
  if (bloco.tipo === 'fatores') {
    const gutter = 16;
    const colW = (largura - gutter) / 2;
    const pad = 10;
    const wInner = colW - pad * 2;
    const medir = (itens: string[]) => {
      let h = pad + 12 + 8;
      const lista = itens.length ? itens : ['Nenhum fator informado'];
      pdf.font(FONTE).fontSize(9.5);
      for (const it of lista) h += pdf.heightOfString(it, { width: wInner - 12 }) + 5;
      return h + pad;
    };
    return Math.max(medir(bloco.valorizantes), medir(bloco.depreciantes)) + 8;
  }
  if (bloco.tipo === 'destaqueValor') {
    const pad = 16;
    const wInner = largura - pad * 2;
    pdf.font(FONTE_BOLD).fontSize(30);
    const hV = pdf.heightOfString(bloco.valor, { width: wInner, align: 'center' });
    pdf.font(FONTE_ITALIC).fontSize(11);
    const hE = bloco.extenso ? pdf.heightOfString(`(${bloco.extenso})`, { width: wInner, align: 'center' }) : 0;
    return pad + 14 + hV + 10 + (hE ? hE + 10 : 0) + (bloco.nota ? 26 : 0) + pad + 8;
  }
  if (bloco.tipo === 'liquidacao') {
    const pad = 12;
    const wInner = largura - pad * 2;
    pdf.font(FONTE).fontSize(10);
    const hT = pdf.heightOfString(bloco.texto, { width: wInner });
    return pad + hT + 10 + 16 + pad + 8;
  }
  if (bloco.tipo === 'badgeGrau') {
    pdf.font(FONTE).fontSize(10);
    const hT = bloco.texto ? pdf.heightOfString(bloco.texto, { width: largura - 14, align: 'justify' }) : 0;
    return 20 + (hT ? hT + 10 : 0) + 8;
  }
  return 0;
}

function renderBloco(pdf: PDFKit.PDFDocument, bloco: Bloco, largura: number, marca: string): void {
  pdf.font(FONTE).fillColor(COR_TEXTO).fontSize(10);
  if (bloco.tipo === 'paragrafo') {
    pdf.text(bloco.texto, MARGEM.lado, pdf.y, { width: largura, align: 'justify' });
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === 'pares') {
    for (const { chave, valor } of bloco.itens) {
      garantirEspaco(pdf, 16);
      const y = pdf.y;
      pdf.font(FONTE).fontSize(10).fillColor(COR_APOIO).text(`${chave}:`, MARGEM.lado, y, { width: 160 });
      pdf.fillColor(COR_TEXTO).text(valor, MARGEM.lado + 165, y, { width: largura - 165 });
    }
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === 'tabela') {
    renderTabela(pdf, bloco, largura, marca);
    return;
  }
  if (bloco.tipo === 'caixaImovel') {
    renderCaixaImovel(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === 'fatores') {
    renderFatores(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === 'destaqueValor') {
    renderDestaqueValor(pdf, bloco, largura, marca);
    return;
  }
  if (bloco.tipo === 'liquidacao') {
    renderLiquidacao(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === 'badgeGrau') {
    renderBadgeGrau(pdf, bloco, largura, marca);
    return;
  }
}

function renderTabela(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'tabela' }>,
  largura: number,
  marca: string,
): void {
  const nc = bloco.cabecalho.length;
  // Larguras proporcionais: coluna de metodos larga, colunas de valor estreitas (o caso do Quadro
  // e 3 colunas). Evita que "Metodo Capitalizacao da Renda" e "VALOR MEDIO CONSIDERADO" quebrem.
  const props = nc === 3 ? [0.5, 0.28, 0.22] : Array.from({ length: nc }, () => 1 / nc);
  const alinha = (i: number): 'left' | 'right' =>
    bloco.alinhamento?.[i] === 'direita' ? 'right' : 'left';
  const alturaLinha = 22;
  // Mantem a tabela inteira junta quando cabe numa pagina: evita a linha de total orfa.
  const totalLinhas = 1 + bloco.linhas.length + (bloco.total ? 1 : 0);
  garantirEspaco(pdf, totalLinhas * alturaLinha + 4);
  const linha = (
    celulas: string[],
    opts: { fundo?: string; negrito: boolean; cor: string; tamanho: number; caixaAlta?: boolean },
  ) => {
    garantirEspaco(pdf, alturaLinha);
    const y = pdf.y;
    if (opts.fundo) pdf.rect(MARGEM.lado, y, largura, alturaLinha).fill(opts.fundo);
    let x = MARGEM.lado;
    celulas.forEach((c, i) => {
      const w = largura * (props[i] ?? 1 / nc);
      pdf
        .font(opts.negrito ? FONTE_BOLD : FONTE)
        .fontSize(opts.tamanho)
        .fillColor(opts.cor)
        .text(opts.caixaAlta ? c.toUpperCase() : c, x + 6, y + 7, {
          width: w - 12,
          align: alinha(i),
          lineBreak: false,
        });
      x += w;
    });
    pdf.moveTo(MARGEM.lado, y + alturaLinha).lineTo(MARGEM.lado + largura, y + alturaLinha).strokeColor(COR_BORDA).lineWidth(0.5).stroke();
    pdf.y = y + alturaLinha;
  };
  linha(bloco.cabecalho, { fundo: COR_MUTED, negrito: true, cor: COR_TEXTO, tamanho: 9, caixaAlta: true });
  for (const l of bloco.linhas) linha(l, { negrito: false, cor: COR_APOIO, tamanho: 9.5 });
  if (bloco.total)
    linha(bloco.total, { fundo: mistura(marca, 0.9), negrito: true, cor: marca, tamanho: 9.5, caixaAlta: true });
  pdf.moveDown(0.6);
}

function renderCaixaImovel(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'caixaImovel' }>,
  largura: number,
): void {
  const pad = 12;
  const wInner = largura - pad * 2;
  pdf.font(FONTE_BOLD).fontSize(12);
  const hTitulo = pdf.heightOfString(bloco.titulo, { width: wInner, align: 'center' });
  pdf.font(FONTE).fontSize(9.5);
  const hTexto = bloco.texto ? pdf.heightOfString(bloco.texto, { width: wInner, align: 'justify' }) : 0;
  const gap = bloco.texto ? 8 : 0;
  const boxH = pad + hTitulo + gap + hTexto + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 6).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE_BOLD).fontSize(12).fillColor(COR_TEXTO).text(bloco.titulo, MARGEM.lado + pad, y + pad, { width: wInner, align: 'center' });
  if (bloco.texto)
    pdf.font(FONTE).fontSize(9.5).fillColor(COR_APOIO).text(bloco.texto, MARGEM.lado + pad, y + pad + hTitulo + gap, { width: wInner, align: 'justify' });
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}

function renderFatores(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'fatores' }>,
  largura: number,
): void {
  const gutter = 16;
  const colW = (largura - gutter) / 2;
  const pad = 10;
  const wInner = colW - pad * 2;
  const medir = (itens: string[]): number => {
    let h = pad + 12 + 8;
    const lista = itens.length ? itens : ['Nenhum fator informado'];
    pdf.font(FONTE).fontSize(9.5);
    for (const it of lista) h += pdf.heightOfString(it, { width: wInner - 12 }) + 5;
    return h + pad;
  };
  const boxH = Math.max(medir(bloco.valorizantes), medir(bloco.depreciantes));
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  const box = (x: number, titulo: string, itens: string[], cor: string, fundo: string) => {
    pdf.roundedRect(x, y, colW, boxH, 6).fillAndStroke(fundo, mistura(cor, 0.55));
    pdf.font(FONTE_BOLD).fontSize(8.5).fillColor(cor).text(titulo, x + pad, y + pad, { width: wInner, characterSpacing: 0.4 });
    const yU = y + pad + 12;
    pdf.moveTo(x + pad, yU).lineTo(x + colW - pad, yU).strokeColor(cor).lineWidth(0.8).stroke();
    let yy = yU + 8;
    if (itens.length === 0) {
      // Estado vazio: sem marcador de lista, texto em cinza.
      pdf.font(FONTE).fontSize(9.5).fillColor(COR_APOIO).text('Nenhum fator informado', x + pad, yy, { width: wInner });
    } else {
      for (const it of itens) {
        pdf.circle(x + pad + 2, yy + 4.5, 1.4).fill(cor);
        pdf.font(FONTE).fontSize(9.5).fillColor(COR_TEXTO).text(it, x + pad + 10, yy, { width: wInner - 12 });
        yy = pdf.y + 5;
      }
    }
  };
  box(MARGEM.lado, 'FATORES VALORIZANTES', bloco.valorizantes, VERDE, VERDE_BG);
  box(MARGEM.lado + colW + gutter, 'FATORES DEPRECIANTES', bloco.depreciantes, VERM, VERM_BG);
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}

function renderDestaqueValor(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'destaqueValor' }>,
  largura: number,
  marca: string,
): void {
  const W = pdf.page.width;
  const pad = 16;
  const wInner = largura - pad * 2;
  pdf.font(FONTE_BOLD).fontSize(30);
  const hValor = pdf.heightOfString(bloco.valor, { width: wInner, align: 'center' });
  pdf.font(FONTE_ITALIC).fontSize(11);
  const hExt = bloco.extenso ? pdf.heightOfString(`(${bloco.extenso})`, { width: wInner, align: 'center' }) : 0;
  const boxH = pad + 14 + hValor + 10 + (hExt ? hExt + 10 : 0) + (bloco.nota ? 26 : 0) + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 8).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE_BOLD).fontSize(9).fillColor(COR_APOIO).text(bloco.rotulo.toUpperCase(), MARGEM.lado + pad, y + pad, { width: wInner, align: 'center', characterSpacing: 1 });
  pdf.moveDown(0.5);
  pdf.font(FONTE_BOLD).fontSize(30).fillColor(COR_TEXTO).text(bloco.valor, MARGEM.lado + pad, pdf.y, { width: wInner, align: 'center' });
  const yU = pdf.y + 3;
  pdf.rect((W - 90) / 2, yU, 90, 2).fill(marca);
  pdf.y = yU + 10;
  if (bloco.extenso) {
    pdf.font(FONTE_ITALIC).fontSize(11).fillColor(COR_APOIO).text(`(${bloco.extenso})`, MARGEM.lado + pad, pdf.y, { width: wInner, align: 'center' });
    pdf.moveDown(0.4);
  }
  if (bloco.nota) {
    pdf.font(FONTE).fontSize(9);
    const pillW = pdf.widthOfString(bloco.nota) + 24;
    const pillX = (W - pillW) / 2;
    const pillY = pdf.y;
    pdf.roundedRect(pillX, pillY, pillW, 18, 9).fill(mistura(marca, 0.88));
    pdf.fillColor(marca).text(bloco.nota, pillX, pillY + 5, { width: pillW, align: 'center' });
  }
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}

function renderLiquidacao(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'liquidacao' }>,
  largura: number,
): void {
  const pad = 12;
  const wInner = largura - pad * 2;
  pdf.font(FONTE).fontSize(10);
  const hTexto = pdf.heightOfString(bloco.texto, { width: wInner });
  const boxH = pad + hTexto + 10 + 16 + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 6).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO).text(bloco.texto, MARGEM.lado + pad, y + pad, { width: wInner });
  pdf.font(FONTE_BOLD).fontSize(13).fillColor(COR_TEXTO).text(bloco.valor, MARGEM.lado + pad, pdf.y + 8, { continued: Boolean(bloco.extenso) });
  if (bloco.extenso) pdf.font(FONTE).fontSize(10).fillColor(COR_APOIO).text(`   (${bloco.extenso})`);
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}

function renderBadgeGrau(
  pdf: PDFKit.PDFDocument,
  bloco: Extract<Bloco, { tipo: 'badgeGrau' }>,
  largura: number,
  marca: string,
): void {
  const [cor, fundo] =
    bloco.nivel === 3
      ? [VERDE, VERDE_BG]
      : bloco.nivel === 2
        ? [AMBAR, AMBAR_BG]
        : bloco.nivel === 1
          ? [VERM, VERM_BG]
          : [COR_APOIO, COR_MUTED];
  const rotulo = `Grau de Fundamentação: ${bloco.rotulo}`;
  pdf.font(FONTE_BOLD).fontSize(10);
  const pillW = pdf.widthOfString(rotulo) + 24;
  pdf.font(FONTE).fontSize(10);
  const hTexto = bloco.texto ? pdf.heightOfString(bloco.texto, { width: largura - 14, align: 'justify' }) : 0;
  garantirEspaco(pdf, 20 + (hTexto ? hTexto + 10 : 0));
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, pillW, 20, 10).fill(fundo);
  pdf.font(FONTE_BOLD).fontSize(10).fillColor(cor).text(rotulo, MARGEM.lado, y + 6, { width: pillW, align: 'center' });
  pdf.y = y + 20 + 10;
  if (bloco.texto) {
    const yT = pdf.y;
    pdf.rect(MARGEM.lado, yT, 2.5, hTexto).fill(mistura(marca, 0.35));
    pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO).text(bloco.texto, MARGEM.lado + 12, yT, { width: largura - 14, align: 'justify' });
  }
  pdf.moveDown(0.6);
}

// Anexo fotografico (Lote 4.3): comeca em pagina nova, depois da assinatura. Agrupa por orientacao,
// Verticais e Horizontais; cada grupo so aparece se tiver foto.
function renderAnexo(
  pdf: PDFKit.PDFDocument,
  fotos: Array<{ dados: Buffer; legenda: string | null }>,
  marca: string,
  largura: number,
): void {
  if (fotos.length === 0) return;
  const verticais = fotos.filter((f) => orientacaoFoto(f.dados) === 'vertical');
  const horizontais = fotos.filter((f) => orientacaoFoto(f.dados) === 'horizontal');
  pdf.addPage();
  if (verticais.length > 0)
    renderGrupoFotos(pdf, 'Anexo Fotográfico – Verticais', verticais, 'vertical', marca, largura);
  if (horizontais.length > 0)
    renderGrupoFotos(pdf, 'Anexo Fotográfico – Horizontais', horizontais, 'horizontal', marca, largura);
}

// Grid de 3 colunas. Cada foto numa caixa arredondada (recorte + cover), legenda abaixo. A linha de
// 3 e atomica: garantirEspaco reserva a altura toda antes de desenhar, entao nunca corta na borda
// da pagina nem sobrepoe o rodape.
function renderGrupoFotos(
  pdf: PDFKit.PDFDocument,
  titulo: string,
  fotos: Array<{ dados: Buffer; legenda: string | null }>,
  orientacao: 'vertical' | 'horizontal',
  marca: string,
  largura: number,
): void {
  desenharTituloSecao(pdf, '', titulo, marca, largura);
  const colunas = 3;
  const gutter = 12;
  const colW = (largura - gutter * (colunas - 1)) / colunas;
  const boxH = orientacao === 'vertical' ? colW * 1.33 : colW * 0.7;
  for (let i = 0; i < fotos.length; i += colunas) {
    const linha = fotos.slice(i, i + colunas);
    pdf.font(FONTE).fontSize(8);
    const legH = linha.reduce(
      (m, f) => (f.legenda ? Math.max(m, pdf.heightOfString(f.legenda, { width: colW, align: 'center' })) : m),
      0,
    );
    const rowH = boxH + (legH ? legH + 4 : 0) + 12;
    garantirEspaco(pdf, rowH);
    const y = pdf.y;
    linha.forEach((f, c) => {
      const x = MARGEM.lado + c * (colW + gutter);
      pdf.save();
      pdf.roundedRect(x, y, colW, boxH, 6).clip();
      try {
        pdf.image(f.dados, x, y, { cover: [colW, boxH], align: 'center', valign: 'center' });
      } catch {
        // imagem invalida: ignora, a borda ainda desenha
      }
      pdf.restore();
      pdf.roundedRect(x, y, colW, boxH, 6).lineWidth(0.75).stroke(COR_BORDA);
      if (f.legenda) {
        pdf.font(FONTE).fontSize(8).fillColor(COR_APOIO).text(f.legenda, x, y + boxH + 4, { width: colW, align: 'center' });
      }
    });
    pdf.y = y + rowH;
  }
  pdf.moveDown(0.4);
}
