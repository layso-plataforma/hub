import { z } from 'zod';

export const tipoImovelValues = [
  'apartamento',
  'casa',
  'terreno',
  'sala_comercial',
  'loja',
  'galpao',
  'sitio',
  'fazenda',
  'chacara',
  'predio',
  'garagem',
  'outro',
] as const;

// Obrigatorios espelham o que a tabela imoveis exige: codigo, tipo, responsavel e endereco.
// O resto e opcional e fica na secao recolhivel.
export const novoImovelSchema = z.object({
  codigo_interno: z.string().min(1, 'Informe o código interno.'),
  tipo: z.enum(tipoImovelValues),
  responsavel_membro_id: z.string().min(1, 'Selecione o responsável.'),
  logradouro: z.string().min(1, 'Informe o logradouro.'),
  numero: z.string().min(1, 'Informe o número.'),
  cidade: z.string().min(1, 'Informe a cidade.'),
  uf: z.string().regex(/^[A-Za-z]{2}$/, 'UF com duas letras.'),
  bairro: z.string().optional(),
  cep: z.string().optional(),
  titulo: z.string().optional(),
  area_total: z.string().optional(),
  quartos: z.string().optional(),
  valor_venda: z.string().optional(),
});

export type NovoImovel = z.infer<typeof novoImovelSchema>;
