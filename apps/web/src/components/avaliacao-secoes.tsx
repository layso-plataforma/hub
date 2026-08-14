import { Input } from '@layso/core-ui/input';

// Lote 1 da Etapa 2: os quatro componentes reais de secao. Controlados pelo editor:
// recebem o conteudo (jsonb da secao) e devolvem o conteudo novo por onChange.
// O editor cuida do autosave, do flush e da persistencia.
// Arquivo so de componentes (mais o tipo), para o Fast Refresh funcionar limpo.

export type SecaoProps = {
  conteudo: Record<string, unknown>;
  onChange: (conteudo: Record<string, unknown>) => void;
};

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

const CAIXA_INFO = 'rounded-lg bg-muted p-4 text-sm text-muted-foreground';
const LABEL = 'text-sm font-medium text-foreground';
const APOIO = 'text-sm text-muted-foreground';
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
