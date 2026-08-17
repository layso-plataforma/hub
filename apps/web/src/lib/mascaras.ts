// Mascaras e validacoes de documento, transcritas da origem (sis-avaliego, lib/utils.ts).
// Validacao de CPF e local (digito verificador), sem servico externo. RG e texto mascarado,
// nao upload de documento. Nada aqui depende de infra que ainda nao existe.

export function apenasDigitos(v: string): string {
  return (v ?? '').replace(/\D/g, '');
}

// Nome completo: ao menos duas palavras, cada uma com dois ou mais caracteres.
export function isValidFullName(nome: string): boolean {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean);
  return partes.length >= 2 && partes.every((p) => p.length >= 2);
}

// CPF por digito verificador. Rejeita tamanho errado e sequencias repetidas (000..., 111...).
export function isValidCPF(cpf: string): boolean {
  const d = apenasDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (base: string, pesoInicial: number): number => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += Number(base.charAt(i)) * (pesoInicial - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const dv1 = calc(d.slice(0, 9), 10);
  const dv2 = calc(d.slice(0, 10), 11);
  return dv1 === Number(d.charAt(9)) && dv2 === Number(d.charAt(10));
}

// Mascara de CPF: 000.000.000-00, progressiva conforme o usuario digita.
export function applyCPFMask(v: string): string {
  const d = apenasDigitos(v).slice(0, 11);
  if (d.length > 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  if (d.length > 6) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  if (d.length > 3) return `${d.slice(0, 3)}.${d.slice(3)}`;
  return d;
}

// Mascara de RG: 00.000.000-0 (padrao SP da origem). RG nao tem formato nacional unico.
export function applyRGMask(v: string): string {
  const d = apenasDigitos(v).slice(0, 9);
  if (d.length > 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}-${d.slice(8)}`;
  if (d.length > 5) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length > 2) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return d;
}

// Mascara de data: dd/mm/aaaa, progressiva.
export function applyDateMask(v: string): string {
  const d = apenasDigitos(v).slice(0, 8);
  if (d.length > 4) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  if (d.length > 2) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
}

// Data de hoje em dd/mm/aaaa, para o default do parecer (Consideracoes Finais). Codigo de app
// (browser), new Date() e permitido aqui, ao contrario dos scripts de workflow.
export function dataHojeBR(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// dd/mm/aaaa -> ISO aaaa-mm-dd, ou null se incompleta ou invalida (ex: 31/02). Para as
// colunas promovidas de data, que sao date no banco; o jsonb guarda a mascara para exibir.
export function dataParaIso(v: string): string | null {
  const d = apenasDigitos(v);
  if (d.length !== 8) return null;
  const dia = Number(d.slice(0, 2));
  const mes = Number(d.slice(2, 4));
  const ano = Number(d.slice(4, 8));
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const iso = `${d.slice(4, 8)}-${d.slice(2, 4)}-${d.slice(0, 2)}`;
  const dt = new Date(`${iso}T00:00:00Z`);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getUTCDate() !== dia ||
    dt.getUTCMonth() + 1 !== mes ||
    dt.getUTCFullYear() !== ano
  ) {
    return null;
  }
  return iso;
}
