import { useEffect, useRef, useState } from 'react';

export type EnderecoViaCep = {
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export type CepAutofillEstado = { carregando: boolean; erro: boolean };

const DEBOUNCE_MS = 500;

function apenasDigitos(v: string): string {
  return (v ?? '').replace(/\D/g, '');
}

// Autofill de endereco por CEP via ViaCEP, API publica sem chave, consultada direto do client.
// Reutilizavel por qualquer formulario que peca CEP. Debounce nos 8 digitos. Erro silencioso e
// nao-bloqueante: se o CEP nao existe ou a API falha, o usuario preenche manualmente, o form nunca trava.
// Preenche logradouro, bairro, cidade e UF. Numero e complemento ficam com o usuario (ViaCEP nao retorna).
export function useCepAutofill(
  cep: string,
  aoEncontrar: (endereco: EnderecoViaCep) => void,
): CepAutofillEstado {
  const [estado, setEstado] = useState<CepAutofillEstado>({ carregando: false, erro: false });
  const aoEncontrarRef = useRef(aoEncontrar);
  aoEncontrarRef.current = aoEncontrar;

  const digitos = apenasDigitos(cep);

  useEffect(() => {
    if (digitos.length !== 8) {
      setEstado({ carregando: false, erro: false });
      return;
    }
    const controller = new AbortController();
    let ativo = true;

    const id = setTimeout(async () => {
      setEstado({ carregando: true, erro: false });
      try {
        const resp = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, {
          signal: controller.signal,
        });
        if (!resp.ok) throw new Error('resposta nao ok');
        const data = (await resp.json()) as Record<string, unknown>;
        if (!ativo) return;
        if (data.erro) {
          setEstado({ carregando: false, erro: true });
          return;
        }
        aoEncontrarRef.current({
          logradouro: typeof data.logradouro === 'string' ? data.logradouro : '',
          bairro: typeof data.bairro === 'string' ? data.bairro : '',
          cidade: typeof data.localidade === 'string' ? data.localidade : '',
          uf: typeof data.uf === 'string' ? data.uf : '',
        });
        setEstado({ carregando: false, erro: false });
      } catch {
        if (!ativo) return;
        // Erro silencioso e nao-bloqueante. O usuario preenche manualmente.
        setEstado({ carregando: false, erro: true });
      }
    }, DEBOUNCE_MS);

    return () => {
      ativo = false;
      controller.abort();
      clearTimeout(id);
    };
  }, [digitos]);

  return estado;
}
