// core-docs (Lote 3.3): motor de documento da avaliacao. Modelo intermediario + montagem a partir
// dos dados + renderers (PDF agora, DOCX depois). Pacote Node, consumido pelo apps/api server-side.
export type {
  Bloco,
  SecaoDocumento,
  Marca,
  DocumentoModelo,
  DadosAvaliacao,
} from './modelo';
export { montarDocumentoAvaliacao } from './montar-avaliacao';
export { renderizarPdf } from './render-pdf';
export { renderizarDocx } from './render-docx';
