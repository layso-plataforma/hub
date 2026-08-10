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

export const novoImovelSchema = z.object({
  codigo_interno: z.string().min(1, 'Informe o código interno.'),
  tipo: z.enum(tipoImovelValues),
  titulo: z.string().optional(),
  cidade: z.string().min(1, 'Informe a cidade.'),
  uf: z.string().regex(/^[A-Za-z]{2}$/, 'UF com duas letras.'),
  logradouro: z.string().min(1, 'Informe o logradouro.'),
  numero: z.string().min(1, 'Informe o número.'),
  bairro: z.string().optional(),
  cep: z.string().optional(),
});

export type NovoImovel = z.infer<typeof novoImovelSchema>;
