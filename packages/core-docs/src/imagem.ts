// Utilitario de imagem (Lote 4.3): le as dimensoes do cabecalho PNG/JPEG sem decodificar o pixel,
// para agrupar as fotos do anexo por orientacao. Regra: altura maior que largura e vertical; igual
// ou largura maior e horizontal (quadrada cai em horizontal).

export type Dimensoes = { largura: number; altura: number };

export function dimensoesImagem(buf: Buffer): Dimensoes | null {
  // PNG: assinatura 8 bytes, depois IHDR com largura (offset 16) e altura (offset 20), big-endian.
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { largura: buf.readUInt32BE(16), altura: buf.readUInt32BE(20) };
  }

  // JPEG: percorre os marcadores ate um SOF (Start Of Frame), que carrega altura e largura.
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2;
    while (off + 9 < buf.length) {
      if (buf[off] !== 0xff) {
        off++;
        continue;
      }
      const marcador = buf[off + 1];
      if (marcador === undefined) break;
      // SOF0..SOF15, exceto DHT(c4), DAC(cc) e RSTn(c8): carregam dimensoes.
      const ehSOF =
        marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc;
      if (ehSOF) {
        return { altura: buf.readUInt16BE(off + 5), largura: buf.readUInt16BE(off + 7) };
      }
      // Marcadores sem payload (SOI/EOI/RSTn): avanca 2 bytes. Os demais tem tamanho em 2 bytes.
      if (marcador === 0xd8 || marcador === 0xd9 || (marcador >= 0xd0 && marcador <= 0xd7)) {
        off += 2;
      } else {
        off += 2 + buf.readUInt16BE(off + 2);
      }
    }
  }

  return null;
}

export function orientacaoFoto(buf: Buffer): 'vertical' | 'horizontal' {
  const d = dimensoesImagem(buf);
  return d && d.altura > d.largura ? 'vertical' : 'horizontal';
}
