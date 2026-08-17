import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { Input } from '@layso/core-ui/input';
import { useCepAutofill } from '@layso/core-ui/use-cep-autofill';
import {
  atualizarLegendaFoto,
  listarFotosImovel,
  removerFotoImovel,
  uploadFotoImovel,
  type FotoImovel,
} from '../lib/queries';
import { MAX_FOTOS_IMOVEL, caminhoFoto, comprimirImagem } from '../lib/fotos-imovel';
import { UF_ESTADOS } from '../lib/imovel-format';
import { applyCPFMask, applyDateMask, applyRGMask, dataHojeBR, isValidCPF } from '../lib/mascaras';
import { numeroParaExtenso } from '../lib/numero-extenso';
import {
  applyCurrencyMask,
  applyNumericMask,
  currencyToNumber,
  formatarValor,
  normalizarMoeda,
  numericToNumber,
} from '../lib/moeda';
import {
  areaParaNumero,
  calcularCapRenda,
  calcularComparativo,
  calcularCub,
  calcularLiquidacao,
  calcularMedia,
  type ComparavelItem,
  type ResultadoCub,
} from '../lib/calc-avaliacao';
import { GRAUS_FUNDAMENTACAO, SITUACOES_OCUPACAO } from '../lib/secoes-opcoes';

// Componentes reais de secao (Lote 1 e Lote 2a). Controlados pelo editor: recebem o
// conteudo (jsonb da secao) e devolvem o conteudo novo por onChange. O editor cuida do
// autosave, do flush e da persistencia. As secoes de snapshot (Lote 2a) recebem o
// conteudo ja pre-preenchido na criacao; aqui so exibem e editam.
// Arquivo so de componentes (mais o tipo), para o Fast Refresh funcionar limpo.

export type SecaoProps = {
  conteudo: Record<string, unknown>;
  onChange: (conteudo: Record<string, unknown>) => void;
  // Leitura read-only do conteudo (jsonb) de uma secao irma, dentro do editor. Congelamento
  // acontece na gravacao da propria secao; isto le o draft da sessao, nao o banco ao vivo.
  lerSecao?: (codigo: string) => Record<string, unknown> | undefined;
  // Contexto para canais fora do jsonb (ex: fotos do Do Imovel em Storage + avaliacao_anexos).
  avaliacaoId?: string;
  organizacaoId?: string;
  // Documento concluido: seccao em leitura. O fieldset do editor ja desabilita inputs; o uploader
  // de fotos tem drop zone propria (nao e input), entao precisa da flag para travar o drop.
  somenteLeitura?: boolean;
};

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

const CAIXA_INFO = 'rounded-lg bg-muted p-4 text-sm text-muted-foreground';
const LABEL = 'text-sm font-medium text-foreground';
const APOIO = 'text-sm text-muted-foreground';
const CAMPO = 'flex flex-col gap-1.5';
const INPUT = 'h-[42px]';
const INPUT_TRAVADO = 'h-[42px] bg-muted text-muted-foreground';
const TEXTAREA =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';
const SELECT =
  'h-[42px] w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

function Obrigatorio() {
  return <span className="text-destructive">*</span>;
}

export function MetodologiaSecao({ conteudo, onChange }: SecaoProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Descreva os métodos de avaliação utilizados conforme ABNT NBR 14.653.
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="metodologia-descricao" className={LABEL}>
          Descrição da Metodologia <Obrigatorio />
        </label>
        <textarea
          id="metodologia-descricao"
          value={texto(conteudo.descricao)}
          onChange={(e) => onChange({ ...conteudo, descricao: e.target.value })}
          rows={8}
          placeholder="Descreva os métodos aplicados: Comparativo Direto, Evolutivo, Capitalização da Renda..."
          className={TEXTAREA}
        />
        <p className={APOIO}>
          Inclua: Método Comparativo Direto por Homogeneização, Método Evolutivo e Método de
          Capitalização da Renda (se aplicável).
        </p>
      </div>
    </div>
  );
}

export function SituacaoDocumentalSecao({ conteudo, onChange }: SecaoProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>Informações sobre a situação jurídica e documental do imóvel.</div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="situacao-documental" className={LABEL}>
          Situação Documental <Obrigatorio />
        </label>
        <textarea
          id="situacao-documental"
          value={texto(conteudo.descricao)}
          onChange={(e) => onChange({ ...conteudo, descricao: e.target.value })}
          rows={4}
          placeholder="Descreva a situação documental do imóvel, registro em nome do proprietário, eventuais ônus ou restrições..."
          className={TEXTAREA}
        />
      </div>
    </div>
  );
}

const FINALIDADES: { valor: string; rotulo: string }[] = [
  { valor: 'venda', rotulo: 'Venda' },
  { valor: 'compra', rotulo: 'Compra' },
  { valor: 'partilha', rotulo: 'Partilha' },
  { valor: 'financiamento', rotulo: 'Financiamento' },
  { valor: 'regularizacao', rotulo: 'Regularização' },
  { valor: 'inventario', rotulo: 'Inventário' },
  { valor: 'locacao', rotulo: 'Locação' },
  { valor: 'investimento', rotulo: 'Investimento' },
  { valor: 'outro', rotulo: 'Outro' },
];

export function FinalidadeSecao({ conteudo, onChange }: SecaoProps) {
  const finalidade = texto(conteudo.finalidade);
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>Especifique qual é o objetivo da avaliação do imóvel.</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="finalidade" className={LABEL}>
            Finalidade da Avaliação <Obrigatorio />
          </label>
          <select
            id="finalidade"
            value={finalidade}
            onChange={(e) => {
              const valor = e.target.value;
              const novo: Record<string, unknown> = { ...conteudo, finalidade: valor };
              if (valor !== 'outro') delete novo.finalidade_outro;
              onChange(novo);
            }}
            className={SELECT}
          >
            <option value="">Selecione a finalidade</option>
            {FINALIDADES.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.rotulo}
              </option>
            ))}
          </select>
        </div>
        {finalidade === 'outro' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="finalidade-outro" className={LABEL}>
              Especifique a Finalidade
            </label>
            <Input
              id="finalidade-outro"
              value={texto(conteudo.finalidade_outro)}
              onChange={(e) => onChange({ ...conteudo, finalidade_outro: e.target.value })}
              className="h-[42px]"
              placeholder="Digite a finalidade específica"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function ObjetoSecao({ conteudo, onChange }: SecaoProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Informe o número da matrícula do imóvel no Cartório de Registro de Imóveis ou a Inscrição
        Municipal.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="matricula" className={LABEL}>
            Número da Matrícula
          </label>
          <Input
            id="matricula"
            value={texto(conteudo.matricula)}
            onChange={(e) => onChange({ ...conteudo, matricula: e.target.value })}
            className="h-[42px]"
            placeholder="Ex: 12345 / R-1"
          />
          <p className={APOIO}>A matrícula é o número de registro do imóvel no cartório.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="iptu-inscricao" className={LABEL}>
            IPTU / ITR
          </label>
          <Input
            id="iptu-inscricao"
            value={texto(conteudo.iptu_inscricao)}
            onChange={(e) => onChange({ ...conteudo, iptu_inscricao: e.target.value })}
            className="h-[42px]"
            placeholder="Ex: 987.654.321-0"
          />
        </div>
      </div>
    </div>
  );
}

// --- Lote 2a: secoes de snapshot ---

export function AvaliadorSecao({ conteudo, onChange }: SecaoProps) {
  // Identidade e credenciais: snapshot do perfil do logado, travadas. So a apresentacao
  // e editavel por avaliacao. A UI de "pendente" para credencial ausente entra no Lote 2c.
  const set = (campo: string, valor: string) => onChange({ ...conteudo, [campo]: valor });
  // Telefone e obrigatorio para concluir (contato do avaliador no documento probatorio). Se o
  // snapshot veio sem telefone (perfil sem o dado), destrava para preenchimento manual, entrando
  // no snapshot da secao; se veio preenchido, fica travado como o resto da identidade. Captura no
  // mount para nao re-travar no meio da digitacao. Estende o padrao pendente das credenciais.
  const [telefonePendente] = useState(() => !texto(conteudo.telefone));
  return (
    <div className="flex flex-col gap-6">
      <div className={CAIXA_INFO}>
        Identidade e credenciais vêm do seu perfil e ficam travadas. Só a apresentação é editável
        por avaliação.
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold text-foreground">Identidade</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={CAMPO}>
            <label className={LABEL}>
              Nome <Obrigatorio />
            </label>
            <Input value={texto(conteudo.nome)} disabled className={INPUT_TRAVADO} />
          </div>
          <div className={CAMPO}>
            <label className={LABEL}>
              E-mail <Obrigatorio />
            </label>
            <Input value={texto(conteudo.email)} disabled className={INPUT_TRAVADO} />
          </div>
          <div className={CAMPO}>
            <label htmlFor="avaliador-telefone" className={LABEL}>
              Telefone <Obrigatorio />
            </label>
            {telefonePendente ? (
              <>
                <Input
                  id="avaliador-telefone"
                  value={texto(conteudo.telefone)}
                  onChange={(e) => set('telefone', e.target.value)}
                  className={INPUT}
                  placeholder="Não consta no seu perfil, informe aqui"
                />
                <p className={APOIO}>Pendente: seu perfil não tem telefone. Informe para concluir.</p>
              </>
            ) : (
              <Input value={texto(conteudo.telefone)} disabled className={INPUT_TRAVADO} />
            )}
          </div>
          <div className={CAMPO}>
            <label className={LABEL}>CPF</label>
            <Input value={texto(conteudo.cpf)} disabled className={INPUT_TRAVADO} />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold text-foreground">Credenciais</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={CAMPO}>
            <label className={LABEL}>CRECI</label>
            <Input value={texto(conteudo.creci)} disabled className={INPUT_TRAVADO} />
          </div>
          <div className={CAMPO}>
            <label className={LABEL}>CNAI</label>
            <Input
              value={texto(conteudo.cnai)}
              disabled
              className={INPUT_TRAVADO}
              placeholder="Preenchimento manual"
            />
          </div>
          <div className={CAMPO}>
            <label className={LABEL}>CAU</label>
            <Input
              value={texto(conteudo.cau)}
              disabled
              className={INPUT_TRAVADO}
              placeholder="Preenchimento manual"
            />
          </div>
          <div className={CAMPO}>
            <label className={LABEL}>CREA</label>
            <Input
              value={texto(conteudo.crea)}
              disabled
              className={INPUT_TRAVADO}
              placeholder="Preenchimento manual"
            />
          </div>
        </div>
        <p className={APOIO}>
          Puxadas do perfil quando existem. As vazias ficam para preenchimento manual.
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold text-foreground">Apresentação</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className={CAMPO}>
            <label htmlFor="avaliador-empresa" className={LABEL}>
              Empresa
            </label>
            <Input
              id="avaliador-empresa"
              value={texto(conteudo.empresa)}
              onChange={(e) => set('empresa', e.target.value)}
              className={INPUT}
            />
          </div>
          <div className={CAMPO}>
            <label htmlFor="avaliador-site" className={LABEL}>
              Site
            </label>
            <Input
              id="avaliador-site"
              value={texto(conteudo.site)}
              onChange={(e) => set('site', e.target.value)}
              className={INPUT}
            />
          </div>
          <div className={CAMPO}>
            <label htmlFor="avaliador-endereco" className={LABEL}>
              Endereço
            </label>
            <Input
              id="avaliador-endereco"
              value={texto(conteudo.endereco)}
              onChange={(e) => set('endereco', e.target.value)}
              className={INPUT}
            />
          </div>
          <div className={CAMPO}>
            <label htmlFor="avaliador-comissao" className={LABEL}>
              Comissão
            </label>
            <Input
              id="avaliador-comissao"
              value={texto(conteudo.comissao)}
              onChange={(e) => set('comissao', e.target.value)}
              className={INPUT}
              placeholder="R$ ou %"
            />
          </div>
        </div>
        <div className={CAMPO}>
          <label htmlFor="avaliador-bio" className={LABEL}>
            Bio
          </label>
          <textarea
            id="avaliador-bio"
            value={texto(conteudo.bio)}
            onChange={(e) => set('bio', e.target.value)}
            rows={3}
            className={TEXTAREA}
          />
        </div>
      </fieldset>
    </div>
  );
}

export function LocalizacaoSecao({ conteudo, onChange }: SecaoProps) {
  // Endereco do imovel, pre-preenchido e editavel. Autofill por CEP ao DIGITAR, com guarda por
  // edicao do usuario: sem a guarda, o hook dispararia no mount sobre o CEP ja semeado e
  // sobrescreveria o snapshot do imovel com dados do ViaCEP. No open mantem o endereco do
  // imovel; ao digitar um CEP novo, preenche logradouro, bairro, cidade e UF.
  const set = (campo: string, valor: string) => onChange({ ...conteudo, [campo]: valor });
  const cepEditado = useRef(false);
  const cepEstado = useCepAutofill(texto(conteudo.cep), (end) => {
    if (!cepEditado.current) return;
    onChange({
      ...conteudo,
      logradouro: end.logradouro,
      bairro: end.bairro,
      cidade: end.cidade,
      uf: end.uf,
    });
  });
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Endereço do imóvel, pré-preenchido e editável. Digite um CEP para preencher o endereço.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="loc-cep" className={LABEL}>
            CEP <Obrigatorio />
          </label>
          <Input
            id="loc-cep"
            value={texto(conteudo.cep)}
            onChange={(e) => {
              cepEditado.current = true;
              set('cep', e.target.value);
            }}
            maxLength={9}
            className={INPUT}
          />
          {cepEstado.carregando && <p className={APOIO}>Buscando endereço...</p>}
          {cepEstado.erro && <p className="text-sm text-destructive">CEP não encontrado.</p>}
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-logradouro" className={LABEL}>
            Logradouro <Obrigatorio />
          </label>
          <Input
            id="loc-logradouro"
            value={texto(conteudo.logradouro)}
            onChange={(e) => set('logradouro', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-numero" className={LABEL}>
            Número
          </label>
          <Input
            id="loc-numero"
            value={texto(conteudo.numero)}
            onChange={(e) => set('numero', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-complemento" className={LABEL}>
            Complemento
          </label>
          <Input
            id="loc-complemento"
            value={texto(conteudo.complemento)}
            onChange={(e) => set('complemento', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-bairro" className={LABEL}>
            Bairro
          </label>
          <Input
            id="loc-bairro"
            value={texto(conteudo.bairro)}
            onChange={(e) => set('bairro', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-cidade" className={LABEL}>
            Cidade <Obrigatorio />
          </label>
          <Input
            id="loc-cidade"
            value={texto(conteudo.cidade)}
            onChange={(e) => set('cidade', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="loc-uf" className={LABEL}>
            UF <Obrigatorio />
          </label>
          <select
            id="loc-uf"
            value={texto(conteudo.uf)}
            onChange={(e) => set('uf', e.target.value)}
            className={SELECT}
          >
            <option value="">UF</option>
            {UF_ESTADOS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={CAMPO}>
        <label htmlFor="loc-descricao" className={LABEL}>
          Descrição da localização
        </label>
        <textarea
          id="loc-descricao"
          value={texto(conteudo.descricao)}
          onChange={(e) => set('descricao', e.target.value)}
          rows={5}
          className={TEXTAREA}
          placeholder="Vizinhança, acesso, infraestrutura, pontos de referência..."
        />
      </div>
    </div>
  );
}

const TIPOS_DO_IMOVEL: { valor: string; rotulo: string }[] = [
  { valor: 'apartamento', rotulo: 'Apartamento' },
  { valor: 'casa', rotulo: 'Casa' },
  { valor: 'casa_condominio', rotulo: 'Casa em condomínio' },
  { valor: 'sobrado', rotulo: 'Sobrado' },
  { valor: 'sobrado_condominio', rotulo: 'Sobrado em condomínio' },
  { valor: 'outros', rotulo: 'Outros' },
];

// Compoe a descricao a partir dos campos, sem IA (fiel a origem). Pluraliza os detalhes.
function comporDescricaoImovel(c: Record<string, unknown>): string {
  const rotulo = TIPOS_DO_IMOVEL.find((t) => t.valor === texto(c.tipo))?.rotulo ?? 'Imóvel';
  const base =
    texto(c.tipo) === 'outros' && texto(c.tipo_outro)
      ? `Imóvel tipo ${texto(c.tipo_outro)}`
      : `Imóvel tipo ${rotulo}`;
  const partes: string[] = [];
  const q = texto(c.quartos);
  if (q) partes.push(`${q} quarto${Number(q) > 1 ? 's' : ''}`);
  const b = texto(c.banheiros);
  if (b) partes.push(`${b} banheiro${Number(b) > 1 ? 's' : ''}`);
  const s = texto(c.suites);
  if (s) partes.push(`${s} suíte${Number(s) > 1 ? 's' : ''}`);
  const v = texto(c.vagas);
  if (v) partes.push(`${v} vaga${Number(v) > 1 ? 's' : ''} na garagem`);
  return partes.length ? `${base}, ${partes.join(', ')}.` : `${base}.`;
}

export function DoImovelSecao({
  conteudo,
  onChange,
  avaliacaoId,
  organizacaoId,
  somenteLeitura,
}: SecaoProps) {
  const set = (campo: string, valor: string) => onChange({ ...conteudo, [campo]: valor });
  const tipo = texto(conteudo.tipo);
  const numericos: [string, string][] = [
    ['quartos', 'Quartos'],
    ['banheiros', 'Banheiros'],
    ['suites', 'Suítes'],
    ['vagas', 'Vagas'],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Características do imóvel, pré-preenchidas do cadastro e editáveis. Congela nesta avaliação.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="imo-tipo" className={LABEL}>
            Tipo <Obrigatorio />
          </label>
          <select
            id="imo-tipo"
            value={tipo}
            onChange={(e) => set('tipo', e.target.value)}
            className={SELECT}
          >
            {TIPOS_DO_IMOVEL.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </div>
        {tipo === 'outros' && (
          <div className={CAMPO}>
            <label htmlFor="imo-tipo-outro" className={LABEL}>
              Especifique o tipo
            </label>
            <Input
              id="imo-tipo-outro"
              value={texto(conteudo.tipo_outro)}
              onChange={(e) => set('tipo_outro', e.target.value)}
              className={INPUT}
            />
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {numericos.map(([campo, rotulo]) => (
          <div className={CAMPO} key={campo}>
            <label htmlFor={`imo-${campo}`} className={LABEL}>
              {rotulo}
            </label>
            <Input
              id={`imo-${campo}`}
              type="number"
              value={texto(conteudo[campo])}
              onChange={(e) => set(campo, e.target.value)}
              className={INPUT}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={CAMPO}>
          <label htmlFor="imo-ano" className={LABEL}>
            Ano de construção
          </label>
          <Input
            id="imo-ano"
            type="number"
            value={texto(conteudo.ano_construcao)}
            onChange={(e) => set('ano_construcao', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="imo-area-terreno" className={LABEL}>
            Área do terreno (m²) <Obrigatorio />
          </label>
          <Input
            id="imo-area-terreno"
            type="number"
            step="0.01"
            value={texto(conteudo.area_terreno)}
            onChange={(e) => set('area_terreno', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="imo-area-construida" className={LABEL}>
            Área construída (m²) <Obrigatorio />
          </label>
          <Input
            id="imo-area-construida"
            type="number"
            step="0.01"
            value={texto(conteudo.area_construida)}
            onChange={(e) => set('area_construida', e.target.value)}
            className={INPUT}
          />
        </div>
      </div>
      <div className={CAMPO}>
        <div className="flex items-center justify-between">
          <label htmlFor="imo-descricao" className={LABEL}>
            Descrição do imóvel <Obrigatorio />
          </label>
          <button
            type="button"
            onClick={() => set('descricao', comporDescricaoImovel(conteudo))}
            className="text-xs font-medium text-primary hover:underline"
          >
            Gerar descrição
          </button>
        </div>
        <textarea
          id="imo-descricao"
          value={texto(conteudo.descricao)}
          onChange={(e) => set('descricao', e.target.value)}
          rows={4}
          className={TEXTAREA}
        />
      </div>
      <div className={CAMPO}>
        <label htmlFor="imo-medidas" className={LABEL}>
          Medidas e confrontações
        </label>
        <textarea
          id="imo-medidas"
          value={texto(conteudo.medidas)}
          onChange={(e) => set('medidas', e.target.value)}
          rows={2}
          className={TEXTAREA}
        />
      </div>
      {avaliacaoId && organizacaoId ? (
        <FotosImovel
          avaliacaoId={avaliacaoId}
          organizacaoId={organizacaoId}
          somenteLeitura={somenteLeitura ?? false}
        />
      ) : null}
    </div>
  );
}

// Uploader de fotos do Do Imovel (Lote 3.2). Canal proprio: comprime no cliente, sobe ao Storage
// e grava avaliacao_anexos, fora do jsonb/autosave da secao. Preview por signed URL. Limite de 30
// so no cliente (risco registrado no BACKLOG). Em somenteLeitura, drop e botoes travados.
function FotosImovel({
  avaliacaoId,
  organizacaoId,
  somenteLeitura,
}: {
  avaliacaoId: string;
  organizacaoId: string;
  somenteLeitura: boolean;
}) {
  const [fotos, setFotos] = useState<FotoImovel[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [arrastando, setArrastando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vivo = true;
    listarFotosImovel(avaliacaoId)
      .then((fs) => {
        if (vivo) setFotos(fs);
      })
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Falha ao carregar as fotos.');
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, [avaliacaoId]);

  const enviar = async (lista: FileList | File[]) => {
    if (somenteLeitura || enviando) return;
    setErro('');
    const imagens = Array.from(lista).filter((a) => a.type.startsWith('image/'));
    if (imagens.length === 0) {
      setErro('Selecione arquivos de imagem.');
      return;
    }
    const espaco = MAX_FOTOS_IMOVEL - fotos.length;
    if (espaco <= 0) {
      setErro(`Limite de ${MAX_FOTOS_IMOVEL} fotos atingido.`);
      return;
    }
    const aEnviar = imagens.slice(0, espaco);
    if (imagens.length > espaco) {
      setErro(`Só cabem mais ${espaco}; ${imagens.length - espaco} ignorada(s).`);
    }
    setEnviando(true);
    try {
      let ordem = fotos.length;
      const novas: FotoImovel[] = [];
      for (const arq of aEnviar) {
        const comprimida = await comprimirImagem(arq);
        const caminho = caminhoFoto(organizacaoId, avaliacaoId, arq.name);
        const foto = await uploadFotoImovel({ avaliacaoId, organizacaoId, arquivo: comprimida, caminho, ordem });
        novas.push(foto);
        ordem += 1;
      }
      setFotos((prev) => [...prev, ...novas]);
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : 'Falha ao enviar a foto.');
    } finally {
      setEnviando(false);
    }
  };

  const remover = async (foto: FotoImovel) => {
    if (somenteLeitura) return;
    setErro('');
    try {
      await removerFotoImovel(foto.id, foto.caminho_storage);
      setFotos((prev) => prev.filter((f) => f.id !== foto.id));
    } catch (e: unknown) {
      setErro(e instanceof Error ? e.message : 'Falha ao remover a foto.');
    }
  };

  const salvarLegenda = (foto: FotoImovel, legenda: string) => {
    setFotos((prev) => prev.map((f) => (f.id === foto.id ? { ...f, legenda } : f)));
    void atualizarLegendaFoto(foto.id, legenda).catch((e: unknown) =>
      setErro(e instanceof Error ? e.message : 'Falha ao salvar a legenda.'),
    );
  };

  const cheio = fotos.length >= MAX_FOTOS_IMOVEL;

  return (
    <div className={CAMPO}>
      <div className="flex items-center justify-between">
        <label className={LABEL}>Fotos do imóvel</label>
        <span className={APOIO}>
          {fotos.length}/{MAX_FOTOS_IMOVEL}
        </span>
      </div>

      {!somenteLeitura ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!cheio) setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            if (!cheio) void enviar(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-md border border-dashed p-6 text-center ${
            arrastando ? 'border-primary bg-primary-soft' : 'border-border bg-muted/40'
          } ${cheio ? 'opacity-50' : ''}`}
        >
          <ImagePlus className="size-6 text-muted-foreground" />
          <p className={APOIO}>
            {cheio ? 'Limite de 30 fotos atingido.' : 'Arraste imagens aqui ou'}{' '}
            {!cheio ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="font-medium text-primary hover:underline"
              >
                selecione do computador
              </button>
            ) : null}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void enviar(e.target.files);
              e.target.value = '';
            }}
          />
          {enviando ? <p className={APOIO}>Enviando…</p> : null}
        </div>
      ) : null}

      {erro ? <p className="text-xs font-medium text-destructive">{erro}</p> : null}

      {carregando ? (
        <p className={APOIO}>Carregando fotos…</p>
      ) : fotos.length === 0 ? (
        <p className={APOIO}>Nenhuma foto ainda.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fotos.map((foto) => (
            <div key={foto.id} className="flex flex-col gap-1.5 rounded-md border border-border p-2">
              <div className="relative">
                <img
                  src={foto.url}
                  alt={foto.nome_original ?? 'Foto do imóvel'}
                  className="h-28 w-full rounded object-cover"
                />
                {!somenteLeitura ? (
                  <button
                    type="button"
                    onClick={() => void remover(foto)}
                    aria-label="Remover foto"
                    className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                ) : null}
              </div>
              <Input
                value={foto.legenda ?? ''}
                onChange={(e) => salvarLegenda(foto, e.target.value)}
                placeholder="Legenda"
                disabled={somenteLeitura}
                className="h-8 text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Lote 2b: Solicitante (snapshot + pessoa/FK) ---

export function SolicitanteSecao({ conteudo, onChange }: SecaoProps) {
  const set = (campo: string, valor: unknown) => onChange({ ...conteudo, [campo]: valor });
  const estrangeiro = conteudo.estrangeiro === true;
  const cpf = texto(conteudo.cpf);
  // Validacao visual local (digito verificador), so no ramo nacional. Sem servico externo.
  const cpfInvalido = !estrangeiro && cpf !== '' && !isValidCPF(cpf);

  // Autofill de CEP ao digitar, com a mesma guarda de mount da Localizacao.
  const cepEditado = useRef(false);
  const cepEstado = useCepAutofill(texto(conteudo.cep), (end) => {
    if (!cepEditado.current) return;
    onChange({
      ...conteudo,
      logradouro: end.logradouro,
      bairro: end.bairro,
      cidade: end.cidade,
      uf: end.uf,
    });
  });

  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Dados de quem solicitou a avaliação. Pode ser diferente do proprietário do imóvel.
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={estrangeiro}
          onChange={(e) => set('estrangeiro', e.target.checked)}
          className="size-4 rounded border-input accent-primary"
        />
        Solicitante estrangeiro
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="sol-nome" className={LABEL}>
            Nome completo <Obrigatorio />
          </label>
          <Input
            id="sol-nome"
            value={texto(conteudo.nome)}
            onChange={(e) => set('nome', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="sol-cpf" className={LABEL}>
            CPF <Obrigatorio />
          </label>
          <Input
            id="sol-cpf"
            value={cpf}
            onChange={(e) => set('cpf', applyCPFMask(e.target.value))}
            className={INPUT}
            placeholder="000.000.000-00"
            inputMode="numeric"
          />
          {cpfInvalido && <p className="text-sm text-destructive">CPF inválido.</p>}
        </div>
        <div className={CAMPO}>
          <label htmlFor="sol-nacionalidade" className={LABEL}>
            Nacionalidade
          </label>
          <Input
            id="sol-nacionalidade"
            value={texto(conteudo.nacionalidade)}
            onChange={(e) => set('nacionalidade', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="sol-estado-civil" className={LABEL}>
            Estado civil
          </label>
          <Input
            id="sol-estado-civil"
            value={texto(conteudo.estado_civil)}
            onChange={(e) => set('estado_civil', e.target.value)}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="sol-profissao" className={LABEL}>
            Profissão
          </label>
          <Input
            id="sol-profissao"
            value={texto(conteudo.profissao)}
            onChange={(e) => set('profissao', e.target.value)}
            className={INPUT}
          />
        </div>
        {!estrangeiro && (
          <div className={CAMPO}>
            <label htmlFor="sol-rg" className={LABEL}>
              RG
            </label>
            <Input
              id="sol-rg"
              value={texto(conteudo.rg)}
              onChange={(e) => set('rg', applyRGMask(e.target.value))}
              className={INPUT}
              placeholder="00.000.000-0"
              inputMode="numeric"
            />
          </div>
        )}
      </div>

      {!estrangeiro ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-foreground">Endereço</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={CAMPO}>
              <label htmlFor="sol-cep" className={LABEL}>
                CEP
              </label>
              <Input
                id="sol-cep"
                value={texto(conteudo.cep)}
                onChange={(e) => {
                  cepEditado.current = true;
                  set('cep', e.target.value);
                }}
                maxLength={9}
                className={INPUT}
              />
              {cepEstado.carregando && <p className={APOIO}>Buscando endereço...</p>}
              {cepEstado.erro && <p className="text-sm text-destructive">CEP não encontrado.</p>}
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-logradouro" className={LABEL}>
                Logradouro
              </label>
              <Input
                id="sol-logradouro"
                value={texto(conteudo.logradouro)}
                onChange={(e) => set('logradouro', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-numero" className={LABEL}>
                Número
              </label>
              <Input
                id="sol-numero"
                value={texto(conteudo.numero)}
                onChange={(e) => set('numero', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-complemento" className={LABEL}>
                Complemento
              </label>
              <Input
                id="sol-complemento"
                value={texto(conteudo.complemento)}
                onChange={(e) => set('complemento', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-bairro" className={LABEL}>
                Bairro
              </label>
              <Input
                id="sol-bairro"
                value={texto(conteudo.bairro)}
                onChange={(e) => set('bairro', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-cidade" className={LABEL}>
                Cidade
              </label>
              <Input
                id="sol-cidade"
                value={texto(conteudo.cidade)}
                onChange={(e) => set('cidade', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-uf" className={LABEL}>
                UF
              </label>
              <select
                id="sol-uf"
                value={texto(conteudo.uf)}
                onChange={(e) => set('uf', e.target.value)}
                className={SELECT}
              >
                <option value="">UF</option>
                {UF_ESTADOS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-foreground">Documentos e endereço no exterior</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={CAMPO}>
              <label htmlFor="sol-passaporte" className={LABEL}>
                Passaporte
              </label>
              <Input
                id="sol-passaporte"
                value={texto(conteudo.passaporte)}
                onChange={(e) => set('passaporte', e.target.value)}
                className={INPUT}
              />
            </div>
            <div className={CAMPO}>
              <label htmlFor="sol-pais" className={LABEL}>
                País de origem
              </label>
              <Input
                id="sol-pais"
                value={texto(conteudo.pais_origem)}
                onChange={(e) => set('pais_origem', e.target.value)}
                className={INPUT}
              />
            </div>
          </div>
          <div className={CAMPO}>
            <label htmlFor="sol-endereco-int" className={LABEL}>
              Endereço no exterior
            </label>
            <textarea
              id="sol-endereco-int"
              value={texto(conteudo.endereco_internacional)}
              onChange={(e) => set('endereco_internacional', e.target.value)}
              rows={2}
              className={TEXTAREA}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// --- Lote 3a: secoes simples independentes ---

export function VistoriaSecao({ conteudo, onChange }: SecaoProps) {
  const set = (campo: string, valor: string) => onChange({ ...conteudo, [campo]: valor });
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Data da vistoria e situação de ocupação do imóvel no momento da inspeção.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="vist-data" className={LABEL}>
            Data da vistoria <Obrigatorio />
          </label>
          <Input
            id="vist-data"
            value={texto(conteudo.data_vistoria)}
            onChange={(e) => set('data_vistoria', applyDateMask(e.target.value))}
            placeholder="dd/mm/aaaa"
            inputMode="numeric"
            maxLength={10}
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="vist-situacao" className={LABEL}>
            Situação do imóvel <Obrigatorio />
          </label>
          <select
            id="vist-situacao"
            value={texto(conteudo.situacao_ocupacao)}
            onChange={(e) => set('situacao_ocupacao', e.target.value)}
            className={SELECT}
          >
            <option value="">Selecione</option>
            {SITUACOES_OCUPACAO.map((s) => (
              <option key={s.valor} value={s.valor}>
                {s.rotulo}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function ListaFatores({
  titulo,
  itens,
  acento,
  onChange,
}: {
  titulo: string;
  itens: string[];
  acento: string;
  onChange: (itens: string[]) => void;
}) {
  const [novo, setNovo] = useState('');
  const adicionar = () => {
    const t = novo.trim();
    if (!t) return;
    onChange([...itens, t]);
    setNovo('');
  };
  const remover = (i: number) => onChange(itens.filter((_, idx) => idx !== i));
  return (
    <div className="flex flex-col gap-3">
      <p className={`text-sm font-semibold ${acento}`}>{titulo}</p>
      <div className="flex gap-2">
        <Input
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              adicionar();
            }
          }}
          placeholder="Descreva o fator"
          className={INPUT}
        />
        <button
          type="button"
          onClick={adicionar}
          aria-label="Adicionar fator"
          className="flex size-[42px] shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {itens.map((fator, i) => (
          <div
            key={`${i}-${fator}`}
            className="flex items-center justify-between rounded-md bg-muted px-3 py-2"
          >
            <span className="text-sm text-foreground">{fator}</span>
            <button
              type="button"
              onClick={() => remover(i)}
              aria-label="Remover fator"
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FatoresSecao({ conteudo, onChange }: SecaoProps) {
  const valorizacao = Array.isArray(conteudo.valorizacao) ? (conteudo.valorizacao as string[]) : [];
  const depreciacao = Array.isArray(conteudo.depreciacao) ? (conteudo.depreciacao as string[]) : [];
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>
        Fatores que valorizam ou depreciam o imóvel. Adicione quantos precisar.
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <ListaFatores
          titulo="Valorizam o imóvel"
          itens={valorizacao}
          acento="text-success"
          onChange={(itens) => onChange({ ...conteudo, valorizacao: itens })}
        />
        <ListaFatores
          titulo="Depreciam o imóvel"
          itens={depreciacao}
          acento="text-destructive"
          onChange={(itens) => onChange({ ...conteudo, depreciacao: itens })}
        />
      </div>
    </div>
  );
}

export function JustificativaSecao({ conteudo, onChange }: SecaoProps) {
  const set = (campo: string, valor: string) => onChange({ ...conteudo, [campo]: valor });
  return (
    <div className="flex flex-col gap-4">
      <div className={CAIXA_INFO}>Grau de fundamentação técnica e a justificativa da avaliação.</div>
      <div className={CAMPO}>
        <label htmlFor="just-grau" className={LABEL}>
          Grau de fundamentação técnica <Obrigatorio />
        </label>
        <select
          id="just-grau"
          value={texto(conteudo.grau_fundamentacao)}
          onChange={(e) => set('grau_fundamentacao', e.target.value)}
          className={SELECT}
        >
          <option value="">Selecione o grau</option>
          {GRAUS_FUNDAMENTACAO.map((g) => (
            <option key={g.valor} value={g.valor}>
              {g.rotulo}
            </option>
          ))}
        </select>
      </div>
      <div className={CAMPO}>
        <label htmlFor="just-detalhada" className={LABEL}>
          Justificativa detalhada
        </label>
        <textarea
          id="just-detalhada"
          value={texto(conteudo.detalhada)}
          onChange={(e) => set('detalhada', e.target.value)}
          rows={8}
          className={TEXTAREA}
          placeholder="Critérios, amostragem de mercado, levantamento in loco, métodos aplicados..."
        />
      </div>
    </div>
  );
}

// --- Lote 3b.1: Valores (hub) + calculadoras Comparativo e CUB ---

const SELECT_CALC =
  'h-10 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

// O campo guarda o ultimo valor importado e nao recalcula sozinho (fiel a origem). Num documento
// probatorio, a defasagem silenciosa e perigosa: o avaliador muda uma entrada e nao percebe que o
// valor no campo ficou velho. Este aviso aparece quando o resultado ao vivo difere (por numero, nao
// por formato) do que ja esta no campo. A acao de reimportar e o proprio botao "Importar".
// Numero da etapa na cadeia da Capitalizacao (1 alimenta 2). Badge pequeno, cor de marca suave.
function PassoNum({ n }: { n: number }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
      {n}
    </span>
  );
}

function AvisoImportDesatualizado({ valorAtual, resultado }: { valorAtual: string; resultado: string }) {
  const desatualizado =
    valorAtual.trim() !== '' && currencyToNumber(valorAtual) !== currencyToNumber(resultado);
  if (!desatualizado) return null;
  return (
    <p className="text-xs font-medium text-destructive">
      O valor no campo (R$ {valorAtual}) está desatualizado: os dados mudaram desde o último import.
      Clique em Importar para atualizar.
    </p>
  );
}

// Area do imovel avaliado nas calculadoras. Mesmo padrao do telefone do Avaliador: vem do
// Do Imovel via cross-section e fica TRAVADA quando existe; se o Do Imovel nao tiver a area,
// DESTRAVA para preenchimento manual, com aviso pendente. E obrigatoria para calcular.
function CampoAreaImovel({
  pendente,
  areaSnapshot,
  areaManual,
  setAreaManual,
}: {
  pendente: boolean;
  areaSnapshot: string;
  areaManual: string;
  setAreaManual: (v: string) => void;
}) {
  return (
    <div className={CAMPO}>
      <label className={LABEL}>
        Área do imóvel avaliado (m²)
        {pendente ? (
          <>
            {' '}
            <Obrigatorio />
          </>
        ) : null}
      </label>
      {pendente ? (
        <>
          <Input
            value={areaManual}
            onChange={(e) => setAreaManual(e.target.value.replace(/[^\d,.]/g, ''))}
            placeholder="m²"
            inputMode="decimal"
            className="h-10 sm:max-w-[220px]"
          />
          <p className={APOIO}>Área não encontrada em Do Imóvel. Preencha manualmente para calcular.</p>
        </>
      ) : (
        <Input value={`${areaSnapshot} m²`} disabled className={`${INPUT_TRAVADO} sm:max-w-[220px]`} />
      )}
    </div>
  );
}

// Calculadora de media por m2, sobre comparaveis (preco e m2). Serve o Comparativo (venda) e a
// Capitalizacao Comparativa (aluguel de mercado): mesma aritmetica, so mudam os rotulos.
// Origem: ComparativeCalculator.tsx e CapitalizationComparativeCalculator.tsx (identicas).
function CalcMediaM2({
  area,
  areaManualInicial,
  itensIniciais,
  valorAtual,
  rotuloValor,
  rotuloImportar,
  onImportar,
}: {
  area: string;
  areaManualInicial: string;
  itensIniciais: ComparavelItem[];
  valorAtual: string;
  rotuloValor: string;
  rotuloImportar: string;
  onImportar: (resultado: string, itens: ComparavelItem[], areaManual: string) => void;
}) {
  const [itens, setItens] = useState<ComparavelItem[]>(() => {
    if (itensIniciais.length >= 3) return itensIniciais;
    const faltam = 3 - itensIniciais.length;
    return [...itensIniciais, ...Array.from({ length: faltam }, () => ({ price: '', sqm: '' }))];
  });
  // Area travada quando vem do Do Imovel; destrava (manual) quando ausente. Capturado no mount.
  const [pendente] = useState(() => !area.trim());
  const [areaManual, setAreaManual] = useState(() => areaManualInicial);
  const areaEfetiva = pendente ? areaManual : area;
  const temArea = areaParaNumero(areaEfetiva) > 0;
  const calc = calcularComparativo(itens, areaEfetiva);
  const setItem = (i: number, campo: 'price' | 'sqm', v: string) =>
    setItens(
      itens.map((it, idx) =>
        idx === i
          ? { ...it, [campo]: campo === 'price' ? applyCurrencyMask(v) : v.replace(/[^\d,.]/g, '') }
          : it,
      ),
    );
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-3">
      <p className={APOIO}>
        Mínimo 3, máximo 10 comparáveis. O {rotuloValor.toLowerCase()} médio por m² dos comparáveis é
        aplicado à área do imóvel avaliado, não à área dos comparáveis.
      </p>
      {itens.map((it, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
          <Input
            value={it.price}
            onChange={(e) => setItem(i, 'price', e.target.value)}
            onBlur={(e) =>
              setItens(
                itens.map((it2, idx) =>
                  idx === i ? { ...it2, price: normalizarMoeda(e.target.value) } : it2,
                ),
              )
            }
            placeholder={`${rotuloValor} ${i + 1}`}
            className="h-10"
          />
          <Input
            value={it.sqm}
            onChange={(e) => setItem(i, 'sqm', e.target.value)}
            placeholder={`m² ${i + 1}`}
            inputMode="decimal"
            className="h-10"
          />
          <button
            type="button"
            onClick={() => itens.length > 3 && setItens(itens.filter((_, idx) => idx !== i))}
            disabled={itens.length <= 3}
            aria-label="Remover comparável"
            className="px-1 text-muted-foreground hover:text-destructive disabled:opacity-30"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => itens.length < 10 && setItens([...itens, { price: '', sqm: '' }])}
        disabled={itens.length >= 10}
        className="self-start text-sm font-medium text-primary hover:underline disabled:opacity-40"
      >
        + Adicionar comparável
      </button>
      <CampoAreaImovel
        pendente={pendente}
        areaSnapshot={area}
        areaManual={areaManual}
        setAreaManual={setAreaManual}
      />
      {calc.validos >= 3 && temArea ? (
        <div className="flex flex-col gap-2 rounded-md bg-background px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            {formatarValor(calc.avgPricePerSqm)}/m² × {areaEfetiva || '0'} m² (área do imóvel) ={' '}
            <strong className="text-foreground">R$ {calc.resultado}</strong>
          </span>
          <AvisoImportDesatualizado valorAtual={valorAtual} resultado={calc.resultado} />
          <button
            type="button"
            onClick={() => onImportar(calc.resultado, itens, pendente ? areaManual : '')}
            className="self-start text-sm font-medium text-primary hover:underline"
          >
            {rotuloImportar}
          </button>
        </div>
      ) : (
        <p className={APOIO}>
          {calc.validos < 3
            ? `Preencha ao menos 3 comparáveis (${rotuloValor.toLowerCase()} e m²).`
            : 'Informe a área do imóvel avaliado para calcular.'}
        </p>
      )}
    </div>
  );
}

type CubInputs = { cub: string; area: string; land_price: string; uf: string };

function CubCalc({
  area,
  uf,
  inputsIniciais,
  valorAtual,
  onImportar,
}: {
  area: string;
  uf: string;
  inputsIniciais: Partial<CubInputs>;
  valorAtual: string;
  onImportar: (calc: ResultadoCub, inputs: CubInputs) => void;
}) {
  const [cub, setCub] = useState(() => texto(inputsIniciais.cub));
  const [areaCub, setAreaCub] = useState(() => texto(inputsIniciais.area) || area);
  const [land, setLand] = useState(() => texto(inputsIniciais.land_price));
  const [ufSel, setUfSel] = useState(() => texto(inputsIniciais.uf) || uf);
  // Metragem do CUB e parametro do metodo, SEMPRE editavel (fiel a origem), pre-preenchida do
  // Do Imovel. Diferente do Comparativo, onde a area do imovel trava por consistencia entre secoes.
  const temArea = areaParaNumero(areaCub) > 0;
  const calc = calcularCub(cub, areaCub, land);
  const podeImportar = Boolean(cub && land && temArea);
  const buscaCub = `https://www.google.com/search?q=${encodeURIComponent(`Sinduscon CUB ${ufSel}`)}`;
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-3">
      <p className={APOIO}>
        Valor = (CUB × m²) + terreno. Não há base de CUB automática; escolha o estado e informe o
        CUB do mês.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <select
          value={ufSel}
          onChange={(e) => setUfSel(e.target.value)}
          aria-label="UF do CUB"
          className={SELECT_CALC}
        >
          <option value="">UF</option>
          {UF_ESTADOS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <Input
          value={cub}
          onChange={(e) => setCub(applyCurrencyMask(e.target.value))}
          onBlur={(e) => setCub(normalizarMoeda(e.target.value))}
          placeholder="CUB (R$)"
          className="h-10"
        />
        <Input
          value={areaCub}
          onChange={(e) => setAreaCub(e.target.value.replace(/[^\d,.]/g, ''))}
          placeholder="Metragem (m²)"
          inputMode="decimal"
          className="h-10"
        />
        <Input
          value={land}
          onChange={(e) => setLand(applyCurrencyMask(e.target.value))}
          onBlur={(e) => setLand(normalizarMoeda(e.target.value))}
          placeholder="Terreno (R$)"
          className="h-10"
        />
      </div>
      <a
        href={buscaCub}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start text-sm font-medium text-primary hover:underline"
      >
        Buscar CUB do Sinduscon{ufSel ? ` (${ufSel})` : ''}
      </a>
      {podeImportar ? (
        <div className="flex flex-col gap-2 rounded-md bg-background px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            (CUB × {areaCub || '0'} m²) {formatarValor(calc.valorBenfeitorias)} + terreno{' '}
            {formatarValor(calc.valorTerreno)} = <strong className="text-foreground">R$ {calc.resultado}</strong>
          </span>
          <AvisoImportDesatualizado valorAtual={valorAtual} resultado={calc.resultado} />
          <button
            type="button"
            onClick={() => onImportar(calc, { cub, area: areaCub, land_price: land, uf: ufSel })}
            className="self-start text-sm font-medium text-primary hover:underline"
          >
            Importar para venda
          </button>
        </div>
      ) : (
        <p className={APOIO}>
          {!temArea
            ? 'Informe a área do imóvel avaliado para calcular.'
            : 'Preencha CUB e terreno para calcular.'}
        </p>
      )}
    </div>
  );
}

// Metodo Capitalizacao da Renda: valor = aluguel mensal / (taxa% / 100). A CADEIA: o aluguel
// mensal pre-preenche do aluguel_capitalizacao (o que a Capitalizacao Comparativa importou),
// capturado no mount, e continua editavel. Origem: CapitalizationCalculator.tsx.
function CapRendaCalc({
  aluguelInicial,
  rateInicial,
  valorAtual,
  onImportar,
}: {
  aluguelInicial: string;
  rateInicial: string;
  valorAtual: string;
  onImportar: (resultado: string, rate: string) => void;
}) {
  const [monthlyRent, setMonthlyRent] = useState(() => aluguelInicial);
  const [rate, setRate] = useState(() => rateInicial);
  const calc = calcularCapRenda(monthlyRent, rate);
  const semAluguel = currencyToNumber(monthlyRent) <= 0;
  const podeImportar = !semAluguel && numericToNumber(rate) > 0;
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-3">
      <p className={APOIO}>
        Valor = aluguel mensal ÷ (taxa % ao mês ÷ 100). O aluguel vem do aluguel deste método
        (Capitalização Comparativa); ajuste se necessário.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className={CAMPO}>
          <label className={LABEL}>Aluguel mensal (R$)</label>
          <Input
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(applyCurrencyMask(e.target.value))}
            onBlur={(e) => setMonthlyRent(normalizarMoeda(e.target.value))}
            placeholder="R$ 0,00"
            className="h-10"
          />
        </div>
        <div className={CAMPO}>
          <label className={LABEL}>Taxa de capitalização (% ao mês)</label>
          <Input
            value={rate}
            onChange={(e) => setRate(applyNumericMask(e.target.value))}
            placeholder="ex: 0,6"
            inputMode="decimal"
            className="h-10"
          />
        </div>
      </div>
      {podeImportar ? (
        <div className="flex flex-col gap-2 rounded-md bg-background px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            {formatarValor(calc.rent)} ÷ ({rate || '0'}% ÷ 100) ={' '}
            <strong className="text-foreground">R$ {calc.resultado}</strong>
          </span>
          <AvisoImportDesatualizado valorAtual={valorAtual} resultado={calc.resultado} />
          <button
            type="button"
            onClick={() => onImportar(calc.resultado, rate)}
            className="self-start text-sm font-medium text-primary hover:underline"
          >
            Importar para venda
          </button>
        </div>
      ) : (
        <p className={APOIO}>
          {semAluguel
            ? 'Informe o aluguel mensal.'
            : 'Informe a taxa de capitalização (% ao mês).'}
        </p>
      )}
    </div>
  );
}

export function ValoresSecao({ conteudo, onChange, lerSecao }: SecaoProps) {
  const area = texto(lerSecao?.('do_imovel')?.area_construida);
  const uf = texto(lerSecao?.('localizacao')?.uf);
  const [calcAberta, setCalcAberta] = useState<
    'comparativo' | 'cub' | 'cap_comparativa' | 'cap_renda' | null
  >(null);

  // Atualiza campo(s) de metodo e recalcula as medias na hora (nao em useEffect).
  const atualizar = (patch: Record<string, unknown>) => {
    const novo = { ...conteudo, ...patch };
    novo.valor_medio = calcularMedia([
      texto(novo.valor_comparativo),
      texto(novo.valor_evolutivo),
      texto(novo.valor_capitalizacao),
    ]);
    novo.aluguel_medio = calcularMedia([
      texto(novo.aluguel_comparativo),
      texto(novo.aluguel_evolutivo),
      texto(novo.aluguel_capitalizacao),
    ]);
    onChange(novo);
  };

  const comparativoItens = Array.isArray(conteudo.comparativo_itens)
    ? (conteudo.comparativo_itens as ComparavelItem[])
    : [];
  const cubInputs =
    conteudo.cub_inputs && typeof conteudo.cub_inputs === 'object'
      ? (conteudo.cub_inputs as Partial<CubInputs>)
      : {};
  const capComparativaItens = Array.isArray(conteudo.cap_comparativa_itens)
    ? (conteudo.cap_comparativa_itens as ComparavelItem[])
    : [];

  const campoMoeda = (chave: string, rotulo: string, id: string) => (
    <div className={CAMPO}>
      <label htmlFor={id} className={LABEL}>
        {rotulo}
      </label>
      <Input
        id={id}
        value={texto(conteudo[chave])}
        onChange={(e) => atualizar({ [chave]: applyCurrencyMask(e.target.value) })}
        onBlur={(e) => atualizar({ [chave]: normalizarMoeda(e.target.value) })}
        placeholder="R$ 0,00"
        className={INPUT}
      />
    </div>
  );

  const toggle = (qual: 'comparativo' | 'cub' | 'cap_comparativa' | 'cap_renda') => (
    <button
      type="button"
      onClick={() => setCalcAberta(calcAberta === qual ? null : qual)}
      className="text-sm font-medium text-primary hover:underline"
    >
      {calcAberta === qual ? 'Fechar calculadora' : 'Abrir calculadora'}
    </button>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className={CAIXA_INFO}>
        Valores por método. As calculadoras estimam o valor e importam para o campo de venda ou de
        aluguel; os valores médios são a média dos métodos preenchidos.
      </div>

      <fieldset className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <legend className="text-sm font-semibold text-foreground">Método Comparativo Direto</legend>
          {toggle('comparativo')}
        </div>
        {calcAberta === 'comparativo' && (
          <CalcMediaM2
            area={area}
            areaManualInicial={texto(conteudo.comparativo_area)}
            itensIniciais={comparativoItens}
            valorAtual={texto(conteudo.valor_comparativo)}
            rotuloValor="Preço"
            rotuloImportar="Importar para venda"
            onImportar={(resultado, itens, areaManual) => {
              atualizar({
                valor_comparativo: resultado,
                comparativo_itens: itens,
                comparativo_area: areaManual,
              });
              setCalcAberta(null);
            }}
          />
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {campoMoeda('valor_comparativo', 'Valor de venda', 'val-comparativo')}
          {campoMoeda('aluguel_comparativo', 'Valor de aluguel', 'alu-comparativo')}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <legend className="text-sm font-semibold text-foreground">Método Evolutivo (CUB)</legend>
          {toggle('cub')}
        </div>
        {calcAberta === 'cub' && (
          <CubCalc
            area={area}
            uf={uf}
            inputsIniciais={cubInputs}
            valorAtual={texto(conteudo.valor_evolutivo)}
            onImportar={(calc, inputs) => {
              atualizar({
                valor_evolutivo: calc.resultado,
                valor_terreno: calc.valorTerreno,
                valor_benfeitorias: calc.valorBenfeitorias,
                cub_inputs: inputs,
              });
              setCalcAberta(null);
            }}
          />
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {campoMoeda('valor_evolutivo', 'Valor de venda', 'val-evolutivo')}
          {campoMoeda('aluguel_evolutivo', 'Valor de aluguel', 'alu-evolutivo')}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold text-foreground">
          Método da Capitalização da Renda
        </legend>
        <p className={APOIO}>
          Duas etapas em cadeia: o aluguel de mercado (1) alimenta a capitalização da renda (2).
        </p>

        <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PassoNum n={1} />
              <span className="text-sm font-medium text-foreground">
                Aluguel de mercado (comparativo de aluguéis)
              </span>
            </div>
            {toggle('cap_comparativa')}
          </div>
          {calcAberta === 'cap_comparativa' && (
            <CalcMediaM2
              area={area}
              areaManualInicial={texto(conteudo.cap_comparativa_area)}
              itensIniciais={capComparativaItens}
              valorAtual={texto(conteudo.aluguel_capitalizacao)}
              rotuloValor="Aluguel"
              rotuloImportar="Importar aluguel"
              onImportar={(resultado, itens, areaManual) => {
                atualizar({
                  aluguel_capitalizacao: resultado,
                  cap_comparativa_itens: itens,
                  cap_comparativa_area: areaManual,
                });
                setCalcAberta(null);
              }}
            />
          )}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <PassoNum n={2} />
              <span className="text-sm font-medium text-foreground">
                Capitalização da renda (aluguel ÷ taxa)
              </span>
            </div>
            {toggle('cap_renda')}
          </div>
          {calcAberta === 'cap_renda' && (
            <CapRendaCalc
              aluguelInicial={texto(conteudo.aluguel_capitalizacao)}
              rateInicial={texto(conteudo.cap_renda_rate)}
              valorAtual={texto(conteudo.valor_capitalizacao)}
              onImportar={(resultado, rate) => {
                atualizar({ valor_capitalizacao: resultado, cap_renda_rate: rate });
                setCalcAberta(null);
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {campoMoeda('valor_capitalizacao', 'Valor de venda', 'val-capitalizacao')}
          {campoMoeda('aluguel_capitalizacao', 'Valor de aluguel', 'alu-capitalizacao')}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label className={LABEL}>Valor médio de venda</label>
          <Input value={texto(conteudo.valor_medio)} disabled className={INPUT_TRAVADO} placeholder="R$ 0,00" />
        </div>
        <div className={CAMPO}>
          <label className={LABEL}>Valor médio de aluguel</label>
          <Input value={texto(conteudo.aluguel_medio)} disabled className={INPUT_TRAVADO} placeholder="R$ 0,00" />
        </div>
      </div>
    </div>
  );
}

// --- Lote 3c: Conclusao, Liquidacao, Consideracoes Finais ---

const TEXTO_PADRAO_CONSIDERACOES =
  'Este documento reflete os valores praticados atualmente, sem qualquer projeção futura.';

// Botao "preencher por extenso", estilo link, reusado pela Conclusao e pela Liquidacao. O extenso
// e congelado no jsonb (documento probatorio), por acao explicita, nao regenerado no render.
function BotaoExtenso({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-sm font-medium text-primary hover:underline disabled:opacity-40"
    >
      Preencher por extenso
    </button>
  );
}

export function ConclusaoSecao({ conteudo, onChange, lerSecao }: SecaoProps) {
  const valorMedio = texto(lerSecao?.('valores')?.valor_medio);
  const valorFinal = texto(conteudo.valor_final);

  // Prefill unico da cadeia Valores -> Conclusao: valorFinal vem do valor_medio enquanto vazio,
  // editavel depois; percentual_variacao ganha o default 10 junto. Guarda (valorFinal vazio) evita
  // re-seed e loop. concluida deriva de valor_final > 0, nao da visita.
  useEffect(() => {
    if (valorMedio && !valorFinal) {
      onChange({
        ...conteudo,
        valor_final: valorMedio,
        percentual_variacao: texto(conteudo.percentual_variacao) || '10',
      });
    }
  }, [valorMedio, valorFinal, conteudo, onChange]);

  const atualizar = (patch: Record<string, unknown>) => onChange({ ...conteudo, ...patch });

  return (
    <div className="flex flex-col gap-6">
      <div className={CAIXA_INFO}>
        Valor final de mercado e a variação admitida. O valor final vem pré-preenchido da média dos
        métodos (Valores) e pode ser sobrescrito.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="conc-valor-final" className={LABEL}>
            Valor final de mercado (R$) <Obrigatorio />
          </label>
          <Input
            id="conc-valor-final"
            value={valorFinal}
            onChange={(e) => atualizar({ valor_final: applyCurrencyMask(e.target.value) })}
            onBlur={(e) => atualizar({ valor_final: normalizarMoeda(e.target.value) })}
            placeholder="R$ 0,00"
            className={INPUT}
          />
          {valorMedio ? (
            <p className={APOIO}>Média dos métodos (Valores): R$ {valorMedio}</p>
          ) : (
            <p className={APOIO}>Preencha Valores para sugerir a média aqui.</p>
          )}
        </div>
        <div className={CAMPO}>
          <label htmlFor="conc-variacao" className={LABEL}>
            Percentual de variação admitida (%) <Obrigatorio />
          </label>
          <Input
            id="conc-variacao"
            value={texto(conteudo.percentual_variacao)}
            onChange={(e) => atualizar({ percentual_variacao: e.target.value.replace(/[^\d,.]/g, '') })}
            placeholder="Ex: 10"
            inputMode="decimal"
            className={INPUT}
          />
          <p className={APOIO}>Normalmente entre 10% e 15%.</p>
        </div>
      </div>
      <div className={CAMPO}>
        <div className="flex items-center justify-between">
          <label htmlFor="conc-extenso" className={LABEL}>
            Valor por extenso
          </label>
          <BotaoExtenso
            onClick={() => atualizar({ valor_total_extenso: numeroParaExtenso(valorFinal) })}
            disabled={currencyToNumber(valorFinal) <= 0}
          />
        </div>
        <Input
          id="conc-extenso"
          value={texto(conteudo.valor_total_extenso)}
          onChange={(e) => atualizar({ valor_total_extenso: e.target.value })}
          placeholder="Ex: quinhentos e vinte e três mil reais"
          className={INPUT}
        />
      </div>
    </div>
  );
}

export function LiquidacaoSecao({ conteudo, onChange, lerSecao }: SecaoProps) {
  const valorFinal = texto(lerSecao?.('conclusao')?.valor_final);
  const percentual = texto(conteudo.percentual_liquidacao) || '80';
  const calc = calcularLiquidacao(valorFinal, percentual);

  // Recompute ao vivo (cadeia Conclusao -> Liquidacao): valorLiquidacao = valorFinal x pct/100,
  // sincronizado no draft quando muda (mudou o percentual, ou o valorFinal ao voltar da Conclusao).
  // Derivado direto, sem botao de import, logo sem o aviso de defasagem do 3b (decisao 2). Semeia
  // tambem o percentual default 80 quando vazio. So grava valorLiquidacao quando ha base (> 0).
  useEffect(() => {
    const patch: Record<string, unknown> = {};
    if (!texto(conteudo.percentual_liquidacao)) patch.percentual_liquidacao = '80';
    if (calc.valor > 0 && calc.resultado !== texto(conteudo.valor_liquidacao)) {
      patch.valor_liquidacao = calc.resultado;
    }
    if (Object.keys(patch).length) onChange({ ...conteudo, ...patch });
  }, [calc.valor, calc.resultado, conteudo, onChange]);

  const atualizar = (patch: Record<string, unknown>) => onChange({ ...conteudo, ...patch });

  return (
    <div className="flex flex-col gap-6">
      <div className={CAIXA_INFO}>
        Valor de liquidação forçada, geralmente 80% do valor de mercado. Calculado do valor final da
        Conclusão pelo percentual abaixo.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="liq-percentual" className={LABEL}>
            Percentual de liquidação (%) <Obrigatorio />
          </label>
          <Input
            id="liq-percentual"
            value={texto(conteudo.percentual_liquidacao)}
            onChange={(e) => atualizar({ percentual_liquidacao: e.target.value.replace(/[^\d,.]/g, '') })}
            placeholder="Ex: 80"
            inputMode="decimal"
            className={INPUT}
          />
          <p className={APOIO}>Normalmente 80% do valor de mercado.</p>
        </div>
        <div className={CAMPO}>
          <label className={LABEL}>Valor de liquidação (calculado)</label>
          <Input value={`R$ ${calc.resultado}`} disabled className={INPUT_TRAVADO} />
          {valorFinal ? (
            <p className={APOIO}>
              R$ {formatarValor(calc.base)} × {percentual}% = R$ {calc.resultado}
            </p>
          ) : (
            <p className={APOIO}>Defina o valor final na Conclusão para calcular.</p>
          )}
        </div>
      </div>
      <div className={CAMPO}>
        <div className="flex items-center justify-between">
          <label htmlFor="liq-extenso" className={LABEL}>
            Valor de liquidação por extenso
          </label>
          <BotaoExtenso
            onClick={() => atualizar({ valor_liquidacao_extenso: numeroParaExtenso(calc.resultado) })}
            disabled={calc.valor <= 0}
          />
        </div>
        <Input
          id="liq-extenso"
          value={texto(conteudo.valor_liquidacao_extenso)}
          onChange={(e) => atualizar({ valor_liquidacao_extenso: e.target.value })}
          placeholder="Ex: quatrocentos e dezoito mil e quatrocentos reais"
          className={INPUT}
        />
      </div>
    </div>
  );
}

export function ConsideracoesFinaisSecao({ conteudo, onChange, lerSecao }: SecaoProps) {
  const cidade = texto(lerSecao?.('localizacao')?.cidade);
  const uf = texto(lerSecao?.('localizacao')?.uf);

  // Prefills unicos: descricao com o texto padrao; cidade_parecer "{cidade}, {uf}" da Localizacao
  // (cadeia); data_parecer com hoje. Cada um so quando vazio (guarda evita re-seed e loop).
  useEffect(() => {
    const patch: Record<string, unknown> = {};
    if (!texto(conteudo.descricao)) patch.descricao = TEXTO_PADRAO_CONSIDERACOES;
    if (!texto(conteudo.cidade_parecer) && cidade && uf) patch.cidade_parecer = `${cidade}, ${uf}`;
    if (!texto(conteudo.data_parecer)) patch.data_parecer = dataHojeBR();
    if (Object.keys(patch).length) onChange({ ...conteudo, ...patch });
  }, [cidade, uf, conteudo, onChange]);

  const atualizar = (patch: Record<string, unknown>) => onChange({ ...conteudo, ...patch });

  return (
    <div className="flex flex-col gap-6">
      <div className={CAIXA_INFO}>
        Observações finais, cidade e data do documento. Cidade e data vêm pré-preenchidas; os dados
        do avaliador para assinatura vêm da seção Avaliador.
      </div>
      <div className={CAMPO}>
        <label htmlFor="cf-descricao" className={LABEL}>
          Considerações finais
        </label>
        <textarea
          id="cf-descricao"
          value={texto(conteudo.descricao)}
          onChange={(e) => atualizar({ descricao: e.target.value })}
          rows={4}
          className={TEXTAREA}
          placeholder={TEXTO_PADRAO_CONSIDERACOES}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={CAMPO}>
          <label htmlFor="cf-cidade" className={LABEL}>
            Cidade <Obrigatorio />
          </label>
          <Input
            id="cf-cidade"
            value={texto(conteudo.cidade_parecer)}
            onChange={(e) => atualizar({ cidade_parecer: e.target.value })}
            placeholder="Ex: Belo Horizonte, MG"
            className={INPUT}
          />
        </div>
        <div className={CAMPO}>
          <label htmlFor="cf-data" className={LABEL}>
            Data do documento <Obrigatorio />
          </label>
          <Input
            id="cf-data"
            value={texto(conteudo.data_parecer)}
            onChange={(e) => atualizar({ data_parecer: applyDateMask(e.target.value) })}
            placeholder="dd/mm/aaaa"
            inputMode="numeric"
            className={INPUT}
          />
        </div>
      </div>
    </div>
  );
}
