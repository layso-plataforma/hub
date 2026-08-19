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

export const finalidadeImovelValues = [
  'venda',
  'locacao',
  'venda_e_locacao',
  'nenhuma',
] as const;

// Obrigatorios seguem o mockup de cadastro: referencia, tipo, finalidade e o endereco completo.
// Opcionais (area, ano, matricula) ficam na secao recolhivel. responsavel_membro_id e exigido
// pela tabela, nao aparece no formulario e recebe por padrao o membro do usuario logado.
export const novoImovelSchema = z.object({
  codigo_interno: z.string().min(1, 'Informe a referência.'),
  tipo: z.enum(tipoImovelValues),
  finalidade: z.enum(finalidadeImovelValues),
  responsavel_membro_id: z
    .string({ error: 'Sem membro responsável na organização ativa.' })
    .min(1, 'Sem membro responsável na organização ativa.'),
  logradouro: z.string().min(1, 'Informe o endereço.'),
  numero: z.string().min(1, 'Informe o número.'),
  complemento: z.string().optional(),
  bairro: z.string().min(1, 'Informe o bairro.'),
  cep: z.string().min(1, 'Informe o CEP.'),
  cidade: z.string().min(1, 'Informe a cidade.'),
  uf: z.string().regex(/^[A-Za-z]{2}$/, 'UF com duas letras.'),
  area_privativa: z.string().optional(),
  area_total: z.string().optional(),
  ano_construcao: z.string().optional(),
  matricula: z.string().optional(),
});

export type NovoImovel = z.infer<typeof novoImovelSchema>;
