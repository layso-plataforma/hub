import { createClient } from '@layso/core-auth/client';
import { salvarSecao } from './queries';
import { validarAvaliador, validarDoImovel, validarLocalizacao } from './secoes-validacao';

// Prefill de criacao (Criterio 2, snapshot). Le imovel e perfil UMA vez na criacao,
// grava o conteudo inicial das secoes que espelham essas fontes e congela no jsonb.
// Depois disso a secao e dona do proprio valor; nunca mais le a fonte ao vivo.

export type BundlePrefill = {
  imovel: {
    tipo: string | null;
    quartos: number | null;
    banheiros: number | null;
    suites: number | null;
    vagas: number | null;
    ano_construcao: number | null;
    area_terreno: number | null;
    area_construida: number | null;
    endereco: {
      cep: string | null;
      logradouro: string | null;
      numero: string | null;
      complemento: string | null;
      bairro: string | null;
      cidade: string | null;
      uf: string | null;
    } | null;
  } | null;
  perfil: {
    nome_completo: string | null;
    email: string | null;
    telefone: string | null;
    documento: string | null;
    tipo_documento: string | null;
    creci: string | null;
    cau_crea: string | null;
  } | null;
};

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}
function numeroTexto(v: number | null | undefined): string {
  return v === null || v === undefined ? '' : String(v);
}

// O tipoImovel da avaliacao tem vocabulario proprio, diferente do enum imoveis.tipo.
// Mapeia exato onde da (apartamento, casa); o resto cai em "outros" e vem marcado como
// sugerido, para a UI (Lote 2c) pedir revisao. Nao popula como certo o que foi palpite.
const TIPO_EXATO: Record<string, string> = { apartamento: 'apartamento', casa: 'casa' };
export function mapTipoImovel(tipo: string | null | undefined): { tipo: string; sugerido: boolean } {
  const exato = tipo ? TIPO_EXATO[tipo] : undefined;
  return exato ? { tipo: exato, sugerido: false } : { tipo: 'outros', sugerido: true };
}

export function prefillAvaliador(b: BundlePrefill): Record<string, unknown> {
  const p = b.perfil;
  const doc = texto(p?.documento);
  const ehCpf = (texto(p?.tipo_documento) || 'cpf') === 'cpf';
  return {
    // Identidade: snapshot do perfil do logado, exibida travada.
    nome: texto(p?.nome_completo),
    email: texto(p?.email),
    telefone: texto(p?.telefone),
    cpf: ehCpf ? doc : '',
    cnpj: ehCpf ? '' : doc,
    // Credenciais: so creci vem do perfil. cau_crea NAO e auto-dividido entre CAU e CREA
    // (o perfil nao tem discriminador; documento probatorio nao adivinha registro). Guardado
    // cru em cau_crea para referencia; cnai/cau/crea ficam manuais (pendentes na UI do 2c).
    cnai: '',
    creci: texto(p?.creci),
    cau: '',
    crea: '',
    cau_crea: texto(p?.cau_crea),
    // Apresentacao: especifica da avaliacao, sem prefill, editavel.
    empresa: '',
    site: '',
    endereco: '',
    bio: '',
    comissao: '',
  };
}

export function prefillLocalizacao(b: BundlePrefill): Record<string, unknown> {
  const e = b.imovel?.endereco ?? null;
  return {
    cep: texto(e?.cep),
    logradouro: texto(e?.logradouro),
    numero: texto(e?.numero),
    complemento: texto(e?.complemento),
    bairro: texto(e?.bairro),
    cidade: texto(e?.cidade),
    uf: texto(e?.uf),
    descricao: '',
  };
}

export function prefillDoImovel(b: BundlePrefill): Record<string, unknown> {
  const im = b.imovel ?? null;
  const t = mapTipoImovel(im?.tipo);
  return {
    tipo: t.tipo,
    tipo_sugerido: t.sugerido,
    tipo_outro: '',
    quartos: numeroTexto(im?.quartos),
    banheiros: numeroTexto(im?.banheiros),
    suites: numeroTexto(im?.suites),
    vagas: numeroTexto(im?.vagas),
    ano_construcao: numeroTexto(im?.ano_construcao),
    descricao: '',
    area_terreno: numeroTexto(im?.area_terreno),
    area_construida: numeroTexto(im?.area_construida),
    medidas: '',
  };
}

type EnderecoRow = NonNullable<NonNullable<BundlePrefill['imovel']>['endereco']>;

type ImovelRow = {
  tipo: string | null;
  quartos: number | null;
  banheiros: number | null;
  suites: number | null;
  vagas: number | null;
  ano_construcao: number | null;
  area_terreno: number | null;
  area_construida: number | null;
  // O embed do PostgREST pode vir como objeto (relacao para-um) ou array; normalizado abaixo.
  enderecos: EnderecoRow | EnderecoRow[] | null;
};

type PerfilRow = NonNullable<BundlePrefill['perfil']>;

// Uma leitura por criacao. Sequencial e simples: criacao e rara, nao precisa paralelizar.
export async function fetchBundlePrefill(imovelId: string): Promise<BundlePrefill> {
  const supabase = createClient();
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;

  const imovelRes = await supabase
    .from('imoveis')
    .select(
      'tipo, quartos, banheiros, suites, vagas, ano_construcao, area_terreno, area_construida, enderecos(cep, logradouro, numero, complemento, bairro, cidade, uf)',
    )
    .eq('id', imovelId)
    .maybeSingle();
  if (imovelRes.error) throw imovelRes.error;

  let perfil: PerfilRow | null = null;
  if (uid) {
    const perfilRes = await supabase
      .from('perfis')
      .select('nome_completo, email, telefone, documento, tipo_documento, creci, cau_crea')
      .eq('id', uid)
      .maybeSingle();
    if (perfilRes.error) throw perfilRes.error;
    perfil = (perfilRes.data as PerfilRow | null) ?? null;
  }

  const im = imovelRes.data as ImovelRow | null;
  const end = im ? (Array.isArray(im.enderecos) ? (im.enderecos[0] ?? null) : im.enderecos) : null;

  return {
    imovel: im
      ? {
          tipo: im.tipo,
          quartos: im.quartos,
          banheiros: im.banheiros,
          suites: im.suites,
          vagas: im.vagas,
          ano_construcao: im.ano_construcao,
          area_terreno: im.area_terreno,
          area_construida: im.area_construida,
          endereco: end,
        }
      : null,
    perfil,
  };
}

type PlanoSecao = {
  codigo: string;
  prefill: (b: BundlePrefill) => Record<string, unknown>;
  validar: (c: Record<string, unknown>) => boolean;
};

// Lote 2a: as tres secoes de snapshot puro. Solicitante entra no 2b (grava pessoa + FK).
const PLANO_PREFILL: PlanoSecao[] = [
  { codigo: 'avaliador', prefill: prefillAvaliador, validar: validarAvaliador },
  { codigo: 'localizacao', prefill: prefillLocalizacao, validar: validarLocalizacao },
  { codigo: 'do_imovel', prefill: prefillDoImovel, validar: validarDoImovel },
];

// Best-effort e nao-bloqueante: falha de prefill deixa a secao vazia, o avaliador preenche
// a mao. Nunca derruba a criacao (a avaliacao ja existe quando isto roda).
export async function aplicarPrefill(avaliacaoId: string, imovelId: string): Promise<void> {
  let bundle: BundlePrefill;
  try {
    bundle = await fetchBundlePrefill(imovelId);
  } catch (e) {
    console.warn('Prefill da avaliacao: falha ao ler o bundle; secoes ficam vazias.', e);
    return;
  }
  for (const secao of PLANO_PREFILL) {
    try {
      const conteudo = secao.prefill(bundle);
      await salvarSecao(avaliacaoId, secao.codigo, conteudo, secao.validar(conteudo));
    } catch (e) {
      console.warn(`Prefill da avaliacao: falha ao gravar a secao ${secao.codigo}.`, e);
    }
  }
}
