export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  app: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aplicar_padroes: { Args: { p_tabela: unknown }; Returns: undefined }
      claims: { Args: never; Returns: Json }
      compartilha_organizacao: {
        Args: { p_perfil_id: string }
        Returns: boolean
      }
      creditos_ia_disponiveis: {
        Args: { p_organizacao_id: string }
        Returns: number
      }
      definir_org_ativa: {
        Args: { p_organizacao_id: string }
        Returns: undefined
      }
      excluir: { Args: { p_id: string; p_tabela: string }; Returns: undefined }
      is_staff: { Args: never; Returns: boolean }
      membro_id: { Args: { p_organizacao_id: string }; Returns: string }
      modulo_ativo: {
        Args: { p_modulo: string; p_organizacao_id: string }
        Returns: boolean
      }
      org_ativa: { Args: never; Returns: string }
      organizacao_do_caminho: { Args: { p_caminho: string }; Returns: string }
      organizacao_do_membro: { Args: { p_membro_id: string }; Returns: string }
      organizacao_do_papel: { Args: { p_papel_id: string }; Returns: string }
      organizacoes_do_usuario: { Args: never; Returns: string[] }
      pertence: { Args: { p_organizacao_id: string }; Returns: boolean }
      tem_permissao: {
        Args: { p_codigo: string; p_organizacao_id: string }
        Returns: boolean
      }
      uid: { Args: never; Returns: string }
    }
    Enums: {
      finalidade_imovel: "venda" | "locacao" | "venda_e_locacao" | "nenhuma"
      modalidade_ia: "texto" | "visao" | "voz" | "embedding"
      origem_imovel:
        | "avaliacao"
        | "vistoria"
        | "captacao"
        | "carteira"
        | "importacao"
      situacao_assinatura:
        | "trial"
        | "ativa"
        | "inadimplente"
        | "suspensa"
        | "cancelada"
      situacao_avaliacao: "rascunho" | "em_revisao" | "concluida" | "cancelada"
      situacao_contrato:
        | "rascunho"
        | "aguardando_assinatura"
        | "vigente"
        | "encerrado"
        | "rescindido"
        | "cancelado"
      situacao_imovel:
        | "rascunho"
        | "disponivel"
        | "reservado"
        | "em_negociacao"
        | "alugado"
        | "vendido"
        | "inativo"
      situacao_item_vistoria:
        | "conforme"
        | "nao_conforme"
        | "pendente"
        | "nao_aplicavel"
      situacao_membro: "convidado" | "ativo" | "suspenso" | "removido"
      situacao_organizacao: "ativa" | "suspensa" | "cancelada" | "trial"
      situacao_vistoria:
        | "rascunho"
        | "em_execucao"
        | "aguardando_sincronizacao"
        | "concluida"
        | "em_contestacao"
        | "encerrada"
        | "cancelada"
      tipo_contrato:
        | "locacao_residencial"
        | "locacao_comercial"
        | "locacao_temporada"
        | "venda"
        | "administracao"
      tipo_evento:
        | "criacao"
        | "alteracao_situacao"
        | "nota"
        | "ligacao"
        | "mensagem"
        | "email"
        | "visita"
        | "proposta"
        | "documento"
        | "avaliacao"
        | "vistoria"
        | "financeiro"
        | "sistema"
      tipo_imovel:
        | "apartamento"
        | "casa"
        | "terreno"
        | "sala_comercial"
        | "loja"
        | "galpao"
        | "sitio"
        | "fazenda"
        | "chacara"
        | "predio"
        | "garagem"
        | "outro"
      tipo_organizacao:
        | "imobiliaria"
        | "corretor_autonomo"
        | "avaliador"
        | "construtora"
        | "filial"
      tipo_pessoa: "fisica" | "juridica"
      tipo_vistoria: "entrada" | "saida" | "rotina" | "avulsa"
      vinculo_pessoa:
        | "cliente"
        | "proprietario"
        | "inquilino"
        | "fiador"
        | "corretor_externo"
        | "solicitante"
        | "fornecedor"
        | "testemunha"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      assinatura_modulos: {
        Row: {
          assinatura_id: string
          ativado_em: string
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          desativado_em: string | null
          excluido_em: string | null
          id: string
          modulo: string
          organizacao_id: string
          preco_aplicado: number | null
        }
        Insert: {
          assinatura_id: string
          ativado_em?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          desativado_em?: string | null
          excluido_em?: string | null
          id?: string
          modulo: string
          organizacao_id: string
          preco_aplicado?: number | null
        }
        Update: {
          assinatura_id?: string
          ativado_em?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          desativado_em?: string | null
          excluido_em?: string | null
          id?: string
          modulo?: string
          organizacao_id?: string
          preco_aplicado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assinatura_modulos_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinatura_modulos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          assentos_contratados: number
          atualizado_em: string
          atualizado_por: string | null
          cancelada_em: string | null
          ciclo: string
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          fim_trial_em: string | null
          id: string
          inicio_em: string
          organizacao_id: string
          plano_id: string
          proximo_ciclo_em: string | null
          referencia_externa: string | null
          situacao: Database["app"]["Enums"]["situacao_assinatura"]
          valor_vigente: number
        }
        Insert: {
          assentos_contratados?: number
          atualizado_em?: string
          atualizado_por?: string | null
          cancelada_em?: string | null
          ciclo?: string
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          fim_trial_em?: string | null
          id?: string
          inicio_em?: string
          organizacao_id: string
          plano_id: string
          proximo_ciclo_em?: string | null
          referencia_externa?: string | null
          situacao?: Database["app"]["Enums"]["situacao_assinatura"]
          valor_vigente?: number
        }
        Update: {
          assentos_contratados?: number
          atualizado_em?: string
          atualizado_por?: string | null
          cancelada_em?: string | null
          ciclo?: string
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          fim_trial_em?: string | null
          id?: string
          inicio_em?: string
          organizacao_id?: string
          plano_id?: string
          proximo_ciclo_em?: string | null
          referencia_externa?: string | null
          situacao?: Database["app"]["Enums"]["situacao_assinatura"]
          valor_vigente?: number
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          campos_alterados: string[] | null
          id: string
          ip: unknown
          ocorrido_em: string
          operacao: string
          organizacao_id: string | null
          perfil_id: string | null
          registro_id: string
          tabela: string
          user_agent: string | null
          valores_antes: Json | null
          valores_depois: Json | null
        }
        Insert: {
          campos_alterados?: string[] | null
          id?: string
          ip?: unknown
          ocorrido_em?: string
          operacao: string
          organizacao_id?: string | null
          perfil_id?: string | null
          registro_id: string
          tabela: string
          user_agent?: string | null
          valores_antes?: Json | null
          valores_depois?: Json | null
        }
        Update: {
          campos_alterados?: string[] | null
          id?: string
          ip?: unknown
          ocorrido_em?: string
          operacao?: string
          organizacao_id?: string | null
          perfil_id?: string | null
          registro_id?: string
          tabela?: string
          user_agent?: string | null
          valores_antes?: Json | null
          valores_depois?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_anexos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          avaliacao_id: string
          caminho_storage: string
          codigo_secao: string | null
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          legenda: string | null
          metadados: Json
          nome_original: string | null
          ordem: number
          organizacao_id: string
          tipo: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id: string
          caminho_storage: string
          codigo_secao?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          legenda?: string | null
          metadados?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id: string
          tipo?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id?: string
          caminho_storage?: string
          codigo_secao?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          legenda?: string | null
          metadados?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_anexos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_anexos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_comparativos: {
        Row: {
          area_construida: number | null
          area_total: number | null
          atualizado_em: string
          atualizado_por: string | null
          avaliacao_id: string
          contato_fonte: string | null
          criado_em: string
          criado_por: string | null
          data_coleta: string | null
          descricao: string | null
          endereco_texto: string | null
          excluido_em: string | null
          fatores: Json
          fonte: string | null
          id: string
          latitude: number | null
          longitude: number | null
          motivo_descarte: string | null
          ordem: number
          organizacao_id: string
          utilizado: boolean
          valor_homogeneizado: number | null
          valor_ofertado: number | null
        }
        Insert: {
          area_construida?: number | null
          area_total?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id: string
          contato_fonte?: string | null
          criado_em?: string
          criado_por?: string | null
          data_coleta?: string | null
          descricao?: string | null
          endereco_texto?: string | null
          excluido_em?: string | null
          fatores?: Json
          fonte?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          motivo_descarte?: string | null
          ordem?: number
          organizacao_id: string
          utilizado?: boolean
          valor_homogeneizado?: number | null
          valor_ofertado?: number | null
        }
        Update: {
          area_construida?: number | null
          area_total?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id?: string
          contato_fonte?: string | null
          criado_em?: string
          criado_por?: string | null
          data_coleta?: string | null
          descricao?: string | null
          endereco_texto?: string | null
          excluido_em?: string | null
          fatores?: Json
          fonte?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          motivo_descarte?: string | null
          ordem?: number
          organizacao_id?: string
          utilizado?: boolean
          valor_homogeneizado?: number | null
          valor_ofertado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_comparativos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_comparativos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_secoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          avaliacao_id: string
          codigo_secao: string
          concluida: boolean
          conteudo: Json
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          ordem: number
          organizacao_id: string
          versao: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id: string
          codigo_secao: string
          concluida?: boolean
          conteudo?: Json
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          ordem?: number
          organizacao_id: string
          versao?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          avaliacao_id?: string
          codigo_secao?: string
          concluida?: boolean
          conteudo?: Json
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          ordem?: number
          organizacao_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_secoes_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_secoes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_templates: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          criado_em: string
          criado_por: string | null
          de_sistema: boolean
          descricao: string | null
          estrutura: Json
          excluido_em: string | null
          id: string
          nome: string
          organizacao_id: string | null
          versao: number
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          criado_em?: string
          criado_por?: string | null
          de_sistema?: boolean
          descricao?: string | null
          estrutura: Json
          excluido_em?: string | null
          id?: string
          nome: string
          organizacao_id?: string | null
          versao?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          criado_em?: string
          criado_por?: string | null
          de_sistema?: boolean
          descricao?: string | null
          estrutura?: Json
          excluido_em?: string | null
          id?: string
          nome?: string
          organizacao_id?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_templates_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bloqueada_em: string | null
          campo_arbitrio_pct: number | null
          criado_em: string
          criado_por: string | null
          data_conclusao: string | null
          data_referencia: string | null
          data_vistoria: string | null
          excluido_em: string | null
          finalidade: string | null
          grau_fundamentacao: number | null
          grau_precisao: number | null
          hash_documento: string | null
          id: string
          imovel_id: string
          metodologia: string | null
          numero: string
          organizacao_id: string
          responsavel_membro_id: string
          situacao: Database["app"]["Enums"]["situacao_avaliacao"]
          solicitante_pessoa_id: string | null
          template_id: string
          valor_benfeitorias: number | null
          valor_liquidacao_forcada: number | null
          valor_locacao_sugerido: number | null
          valor_terreno: number | null
          valor_total: number | null
          versao_estrutura: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueada_em?: string | null
          campo_arbitrio_pct?: number | null
          criado_em?: string
          criado_por?: string | null
          data_conclusao?: string | null
          data_referencia?: string | null
          data_vistoria?: string | null
          excluido_em?: string | null
          finalidade?: string | null
          grau_fundamentacao?: number | null
          grau_precisao?: number | null
          hash_documento?: string | null
          id?: string
          imovel_id: string
          metodologia?: string | null
          numero: string
          organizacao_id: string
          responsavel_membro_id: string
          situacao?: Database["app"]["Enums"]["situacao_avaliacao"]
          solicitante_pessoa_id?: string | null
          template_id: string
          valor_benfeitorias?: number | null
          valor_liquidacao_forcada?: number | null
          valor_locacao_sugerido?: number | null
          valor_terreno?: number | null
          valor_total?: number | null
          versao_estrutura?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueada_em?: string | null
          campo_arbitrio_pct?: number | null
          criado_em?: string
          criado_por?: string | null
          data_conclusao?: string | null
          data_referencia?: string | null
          data_vistoria?: string | null
          excluido_em?: string | null
          finalidade?: string | null
          grau_fundamentacao?: number | null
          grau_precisao?: number | null
          hash_documento?: string | null
          id?: string
          imovel_id?: string
          metodologia?: string | null
          numero?: string
          organizacao_id?: string
          responsavel_membro_id?: string
          situacao?: Database["app"]["Enums"]["situacao_avaliacao"]
          solicitante_pessoa_id?: string | null
          template_id?: string
          valor_benfeitorias?: number | null
          valor_liquidacao_forcada?: number | null
          valor_locacao_sugerido?: number | null
          valor_terreno?: number | null
          valor_total?: number | null
          versao_estrutura?: number
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_responsavel_membro_id_fkey"
            columns: ["responsavel_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_solicitante_pessoa_id_fkey"
            columns: ["solicitante_pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "avaliacao_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_partes: {
        Row: {
          assinou_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          contrato_id: string
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          organizacao_id: string
          papel: Database["app"]["Enums"]["vinculo_pessoa"]
          participacao_pct: number | null
          pessoa_id: string
          principal: boolean
        }
        Insert: {
          assinou_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contrato_id: string
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id: string
          papel: Database["app"]["Enums"]["vinculo_pessoa"]
          participacao_pct?: number | null
          pessoa_id: string
          principal?: boolean
        }
        Update: {
          assinou_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contrato_id?: string
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id?: string
          papel?: Database["app"]["Enums"]["vinculo_pessoa"]
          participacao_pct?: number | null
          pessoa_id?: string
          principal?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "contrato_partes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_partes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_partes_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          dados_extras: Json
          data_fim: string | null
          data_inicio: string | null
          dia_vencimento: number | null
          excluido_em: string | null
          id: string
          imovel_id: string
          indice_reajuste: string | null
          numero: string
          observacoes: string | null
          organizacao_id: string
          periodicidade_reajuste_meses: number | null
          prazo_meses: number | null
          responsavel_membro_id: string
          situacao: Database["app"]["Enums"]["situacao_contrato"]
          taxa_administracao_pct: number | null
          tipo: Database["app"]["Enums"]["tipo_contrato"]
          tipo_garantia: string | null
          valor_aluguel: number | null
          valor_condominio: number | null
          valor_iptu: number | null
          valor_venda: number | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extras?: Json
          data_fim?: string | null
          data_inicio?: string | null
          dia_vencimento?: number | null
          excluido_em?: string | null
          id?: string
          imovel_id: string
          indice_reajuste?: string | null
          numero: string
          observacoes?: string | null
          organizacao_id: string
          periodicidade_reajuste_meses?: number | null
          prazo_meses?: number | null
          responsavel_membro_id: string
          situacao?: Database["app"]["Enums"]["situacao_contrato"]
          taxa_administracao_pct?: number | null
          tipo: Database["app"]["Enums"]["tipo_contrato"]
          tipo_garantia?: string | null
          valor_aluguel?: number | null
          valor_condominio?: number | null
          valor_iptu?: number | null
          valor_venda?: number | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extras?: Json
          data_fim?: string | null
          data_inicio?: string | null
          dia_vencimento?: number | null
          excluido_em?: string | null
          id?: string
          imovel_id?: string
          indice_reajuste?: string | null
          numero?: string
          observacoes?: string | null
          organizacao_id?: string
          periodicidade_reajuste_meses?: number | null
          prazo_meses?: number | null
          responsavel_membro_id?: string
          situacao?: Database["app"]["Enums"]["situacao_contrato"]
          taxa_administracao_pct?: number | null
          tipo?: Database["app"]["Enums"]["tipo_contrato"]
          tipo_garantia?: string | null
          valor_aluguel?: number | null
          valor_condominio?: number | null
          valor_iptu?: number | null
          valor_venda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_responsavel_membro_id_fkey"
            columns: ["responsavel_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
        ]
      }
      enderecos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bairro: string | null
          cep: string | null
          cidade: string
          complemento: string | null
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          latitude: number | null
          logradouro: string | null
          longitude: number | null
          numero: string | null
          organizacao_id: string
          pais: string
          precisao_geo: string | null
          referencia: string | null
          uf: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          cidade: string
          complemento?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          latitude?: number | null
          logradouro?: string | null
          longitude?: number | null
          numero?: string | null
          organizacao_id: string
          pais?: string
          precisao_geo?: string | null
          referencia?: string | null
          uf: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string
          complemento?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          latitude?: number | null
          logradouro?: string | null
          longitude?: number | null
          numero?: string | null
          organizacao_id?: string
          pais?: string
          precisao_geo?: string | null
          referencia?: string | null
          uf?: string
        }
        Relationships: [
          {
            foreignKeyName: "enderecos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_vinculos: {
        Row: {
          avaliacao_id: string | null
          contrato_id: string | null
          criado_em: string
          evento_id: string
          imovel_id: string | null
          membro_id: string | null
          organizacao_id: string
          papel_vinculo: string | null
          pessoa_id: string | null
          vistoria_id: string | null
        }
        Insert: {
          avaliacao_id?: string | null
          contrato_id?: string | null
          criado_em?: string
          evento_id: string
          imovel_id?: string | null
          membro_id?: string | null
          organizacao_id: string
          papel_vinculo?: string | null
          pessoa_id?: string | null
          vistoria_id?: string | null
        }
        Update: {
          avaliacao_id?: string | null
          contrato_id?: string | null
          criado_em?: string
          evento_id?: string
          imovel_id?: string | null
          membro_id?: string | null
          organizacao_id?: string
          papel_vinculo?: string | null
          pessoa_id?: string | null
          vistoria_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evento_vinculos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_membro_id_fkey"
            columns: ["membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_vinculos_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          automatico: boolean
          autor_membro_id: string | null
          autor_pessoa_id: string | null
          canal: string | null
          corpo: string | null
          criado_em: string
          criado_por: string | null
          dados: Json
          id: string
          ocorrido_em: string
          organizacao_id: string
          tipo: Database["app"]["Enums"]["tipo_evento"]
          titulo: string
          visivel_no_portal: boolean
        }
        Insert: {
          automatico?: boolean
          autor_membro_id?: string | null
          autor_pessoa_id?: string | null
          canal?: string | null
          corpo?: string | null
          criado_em?: string
          criado_por?: string | null
          dados?: Json
          id?: string
          ocorrido_em?: string
          organizacao_id: string
          tipo: Database["app"]["Enums"]["tipo_evento"]
          titulo: string
          visivel_no_portal?: boolean
        }
        Update: {
          automatico?: boolean
          autor_membro_id?: string | null
          autor_pessoa_id?: string | null
          canal?: string | null
          corpo?: string | null
          criado_em?: string
          criado_por?: string | null
          dados?: Json
          id?: string
          ocorrido_em?: string
          organizacao_id?: string
          tipo?: Database["app"]["Enums"]["tipo_evento"]
          titulo?: string
          visivel_no_portal?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "eventos_autor_membro_id_fkey"
            columns: ["autor_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_autor_pessoa_id_fkey"
            columns: ["autor_pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gateways_pagamento: {
        Row: {
          ambiente: string
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          configuracao: Json
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          organizacao_id: string | null
          padrao: boolean
          provedor: string
          referencia_segredo: string | null
        }
        Insert: {
          ambiente?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          configuracao?: Json
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id?: string | null
          padrao?: boolean
          provedor: string
          referencia_segredo?: string | null
        }
        Update: {
          ambiente?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          configuracao?: Json
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id?: string | null
          padrao?: boolean
          provedor?: string
          referencia_segredo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gateways_pagamento_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ia_consumos: {
        Row: {
          creditos_debitados: number
          custo_estimado: number | null
          duracao_ms: number | null
          erro: string | null
          id: string
          membro_id: string | null
          modalidade: Database["app"]["Enums"]["modalidade_ia"]
          modelo_id: string | null
          ocorrido_em: string
          organizacao_id: string
          origem: string
          referencia_id: string | null
          sucesso: boolean
          tokens_entrada: number | null
          tokens_saida: number | null
        }
        Insert: {
          creditos_debitados?: number
          custo_estimado?: number | null
          duracao_ms?: number | null
          erro?: string | null
          id?: string
          membro_id?: string | null
          modalidade: Database["app"]["Enums"]["modalidade_ia"]
          modelo_id?: string | null
          ocorrido_em?: string
          organizacao_id: string
          origem: string
          referencia_id?: string | null
          sucesso?: boolean
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Update: {
          creditos_debitados?: number
          custo_estimado?: number | null
          duracao_ms?: number | null
          erro?: string | null
          id?: string
          membro_id?: string | null
          modalidade?: Database["app"]["Enums"]["modalidade_ia"]
          modelo_id?: string | null
          ocorrido_em?: string
          organizacao_id?: string
          origem?: string
          referencia_id?: string | null
          sucesso?: boolean
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ia_consumos_membro_id_fkey"
            columns: ["membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ia_consumos_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "ia_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ia_consumos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ia_modelos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          codigo: string
          creditos_por_chamada: number
          criado_em: string
          custo_entrada_1k: number | null
          custo_saida_1k: number | null
          id: string
          identificador_api: string
          limite_tokens: number | null
          modalidade: Database["app"]["Enums"]["modalidade_ia"]
          provedor_id: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          codigo: string
          creditos_por_chamada?: number
          criado_em?: string
          custo_entrada_1k?: number | null
          custo_saida_1k?: number | null
          id?: string
          identificador_api: string
          limite_tokens?: number | null
          modalidade: Database["app"]["Enums"]["modalidade_ia"]
          provedor_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          codigo?: string
          creditos_por_chamada?: number
          criado_em?: string
          custo_entrada_1k?: number | null
          custo_saida_1k?: number | null
          id?: string
          identificador_api?: string
          limite_tokens?: number | null
          modalidade?: Database["app"]["Enums"]["modalidade_ia"]
          provedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ia_modelos_provedor_id_fkey"
            columns: ["provedor_id"]
            isOneToOne: false
            referencedRelation: "ia_provedores"
            referencedColumns: ["id"]
          },
        ]
      }
      ia_provedores: {
        Row: {
          ativo: boolean
          atualizado_em: string
          codigo: string
          configuracao: Json
          criado_em: string
          id: string
          nome: string
          prioridade_fallback: number
          referencia_segredo: string | null
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          codigo: string
          configuracao?: Json
          criado_em?: string
          id?: string
          nome: string
          prioridade_fallback?: number
          referencia_segredo?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          codigo?: string
          configuracao?: Json
          criado_em?: string
          id?: string
          nome?: string
          prioridade_fallback?: number
          referencia_segredo?: string | null
        }
        Relationships: []
      }
      ia_saldos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bloqueado: boolean
          competencia: string
          creditos_avulsos: number
          creditos_consumidos: number
          creditos_plano: number
          criado_em: string
          criado_por: string | null
          id: string
          organizacao_id: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueado?: boolean
          competencia: string
          creditos_avulsos?: number
          creditos_consumidos?: number
          creditos_plano?: number
          criado_em?: string
          criado_por?: string | null
          id?: string
          organizacao_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueado?: boolean
          competencia?: string
          creditos_avulsos?: number
          creditos_consumidos?: number
          creditos_plano?: number
          criado_em?: string
          criado_por?: string | null
          id?: string
          organizacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ia_saldos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      imoveis: {
        Row: {
          aceita_permuta: boolean
          andar: number | null
          ano_construcao: number | null
          area_construida: number | null
          area_privativa: number | null
          area_terreno: number | null
          area_total: number | null
          atualizado_em: string
          atualizado_por: string | null
          banheiros: number | null
          bloco: string | null
          captador_membro_id: string | null
          caracteristicas: Json
          cartorio: string | null
          codigo_interno: string
          condominio_nome: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          destaque_no_site: boolean
          endereco_id: string
          estado_conservacao: string | null
          etiquetas: string[]
          excluido_em: string | null
          exclusividade_ate: string | null
          finalidade: Database["app"]["Enums"]["finalidade_imovel"]
          id: string
          inscricao_iptu: string | null
          matricula: string | null
          mobiliado: boolean | null
          organizacao_id: string
          origem: Database["app"]["Enums"]["origem_imovel"]
          padrao_construtivo: string | null
          proprietario_id: string | null
          publicar_no_site: boolean
          quartos: number | null
          referencia_externa: string | null
          responsavel_membro_id: string
          situacao: Database["app"]["Enums"]["situacao_imovel"]
          slug_site: string | null
          subtipo: string | null
          suites: number | null
          tipo: Database["app"]["Enums"]["tipo_imovel"]
          titulo: string | null
          unidade: string | null
          vagas: number | null
          valor_condominio: number | null
          valor_iptu: number | null
          valor_locacao: number | null
          valor_venal: number | null
          valor_venda: number | null
        }
        Insert: {
          aceita_permuta?: boolean
          andar?: number | null
          ano_construcao?: number | null
          area_construida?: number | null
          area_privativa?: number | null
          area_terreno?: number | null
          area_total?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          banheiros?: number | null
          bloco?: string | null
          captador_membro_id?: string | null
          caracteristicas?: Json
          cartorio?: string | null
          codigo_interno: string
          condominio_nome?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          destaque_no_site?: boolean
          endereco_id: string
          estado_conservacao?: string | null
          etiquetas?: string[]
          excluido_em?: string | null
          exclusividade_ate?: string | null
          finalidade?: Database["app"]["Enums"]["finalidade_imovel"]
          id?: string
          inscricao_iptu?: string | null
          matricula?: string | null
          mobiliado?: boolean | null
          organizacao_id: string
          origem?: Database["app"]["Enums"]["origem_imovel"]
          padrao_construtivo?: string | null
          proprietario_id?: string | null
          publicar_no_site?: boolean
          quartos?: number | null
          referencia_externa?: string | null
          responsavel_membro_id: string
          situacao?: Database["app"]["Enums"]["situacao_imovel"]
          slug_site?: string | null
          subtipo?: string | null
          suites?: number | null
          tipo: Database["app"]["Enums"]["tipo_imovel"]
          titulo?: string | null
          unidade?: string | null
          vagas?: number | null
          valor_condominio?: number | null
          valor_iptu?: number | null
          valor_locacao?: number | null
          valor_venal?: number | null
          valor_venda?: number | null
        }
        Update: {
          aceita_permuta?: boolean
          andar?: number | null
          ano_construcao?: number | null
          area_construida?: number | null
          area_privativa?: number | null
          area_terreno?: number | null
          area_total?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          banheiros?: number | null
          bloco?: string | null
          captador_membro_id?: string | null
          caracteristicas?: Json
          cartorio?: string | null
          codigo_interno?: string
          condominio_nome?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          destaque_no_site?: boolean
          endereco_id?: string
          estado_conservacao?: string | null
          etiquetas?: string[]
          excluido_em?: string | null
          exclusividade_ate?: string | null
          finalidade?: Database["app"]["Enums"]["finalidade_imovel"]
          id?: string
          inscricao_iptu?: string | null
          matricula?: string | null
          mobiliado?: boolean | null
          organizacao_id?: string
          origem?: Database["app"]["Enums"]["origem_imovel"]
          padrao_construtivo?: string | null
          proprietario_id?: string | null
          publicar_no_site?: boolean
          quartos?: number | null
          referencia_externa?: string | null
          responsavel_membro_id?: string
          situacao?: Database["app"]["Enums"]["situacao_imovel"]
          slug_site?: string | null
          subtipo?: string | null
          suites?: number | null
          tipo?: Database["app"]["Enums"]["tipo_imovel"]
          titulo?: string | null
          unidade?: string | null
          vagas?: number | null
          valor_condominio?: number | null
          valor_iptu?: number | null
          valor_locacao?: number | null
          valor_venal?: number | null
          valor_venda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "imoveis_captador_membro_id_fkey"
            columns: ["captador_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imoveis_endereco_id_fkey"
            columns: ["endereco_id"]
            isOneToOne: false
            referencedRelation: "enderecos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imoveis_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imoveis_proprietario_id_fkey"
            columns: ["proprietario_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imoveis_responsavel_membro_id_fkey"
            columns: ["responsavel_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
        ]
      }
      imovel_midias: {
        Row: {
          altura: number | null
          ambiente: string | null
          atualizado_em: string
          atualizado_por: string | null
          caminho_storage: string
          capa: boolean
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          imovel_id: string
          largura: number | null
          legenda: string | null
          metadados: Json
          nome_original: string | null
          ordem: number
          organizacao_id: string
          publica: boolean
          tamanho_bytes: number | null
          tipo: string
        }
        Insert: {
          altura?: number | null
          ambiente?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          caminho_storage: string
          capa?: boolean
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          imovel_id: string
          largura?: number | null
          legenda?: string | null
          metadados?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id: string
          publica?: boolean
          tamanho_bytes?: number | null
          tipo?: string
        }
        Update: {
          altura?: number | null
          ambiente?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          caminho_storage?: string
          capa?: boolean
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          imovel_id?: string
          largura?: number | null
          legenda?: string | null
          metadados?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id?: string
          publica?: boolean
          tamanho_bytes?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "imovel_midias_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imovel_midias_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      imovel_proprietarios: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          encerrado_em: string | null
          excluido_em: string | null
          id: string
          imovel_id: string
          iniciado_em: string
          organizacao_id: string
          participacao_pct: number
          pessoa_id: string
          principal: boolean
          recebe_repasse: boolean
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          excluido_em?: string | null
          id?: string
          imovel_id: string
          iniciado_em?: string
          organizacao_id: string
          participacao_pct?: number
          pessoa_id: string
          principal?: boolean
          recebe_repasse?: boolean
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          excluido_em?: string | null
          id?: string
          imovel_id?: string
          iniciado_em?: string
          organizacao_id?: string
          participacao_pct?: number
          pessoa_id?: string
          principal?: boolean
          recebe_repasse?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "imovel_proprietarios_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imovel_proprietarios_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imovel_proprietarios_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      membro_papeis: {
        Row: {
          criado_em: string
          criado_por: string | null
          membro_id: string
          papel_id: string
        }
        Insert: {
          criado_em?: string
          criado_por?: string | null
          membro_id: string
          papel_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          membro_id?: string
          papel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membro_papeis_membro_id_fkey"
            columns: ["membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membro_papeis_papel_id_fkey"
            columns: ["papel_id"]
            isOneToOne: false
            referencedRelation: "papeis"
            referencedColumns: ["id"]
          },
        ]
      }
      membros: {
        Row: {
          aceito_em: string | null
          apelido: string | null
          atualizado_em: string
          atualizado_por: string | null
          consome_assento: boolean
          convidado_em: string | null
          criado_em: string
          criado_por: string | null
          email_corporativo: string | null
          excluido_em: string | null
          id: string
          organizacao_id: string
          perfil_id: string
          pessoa_id: string | null
          removido_em: string | null
          situacao: Database["app"]["Enums"]["situacao_membro"]
          telefone_ramal: string | null
        }
        Insert: {
          aceito_em?: string | null
          apelido?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          consome_assento?: boolean
          convidado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          email_corporativo?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id: string
          perfil_id: string
          pessoa_id?: string | null
          removido_em?: string | null
          situacao?: Database["app"]["Enums"]["situacao_membro"]
          telefone_ramal?: string | null
        }
        Update: {
          aceito_em?: string | null
          apelido?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          consome_assento?: boolean
          convidado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          email_corporativo?: string | null
          excluido_em?: string | null
          id?: string
          organizacao_id?: string
          perfil_id?: string
          pessoa_id?: string | null
          removido_em?: string | null
          situacao?: Database["app"]["Enums"]["situacao_membro"]
          telefone_ramal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "membros_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_pessoa_fk"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          corpo: string | null
          criado_em: string
          criado_por: string | null
          dados: Json
          destinatario_perfil_id: string
          id: string
          lida_em: string | null
          organizacao_id: string
          prioridade: number
          tipo: string
          titulo: string
          url_destino: string | null
        }
        Insert: {
          corpo?: string | null
          criado_em?: string
          criado_por?: string | null
          dados?: Json
          destinatario_perfil_id: string
          id?: string
          lida_em?: string | null
          organizacao_id: string
          prioridade?: number
          tipo: string
          titulo: string
          url_destino?: string | null
        }
        Update: {
          corpo?: string | null
          criado_em?: string
          criado_por?: string | null
          dados?: Json
          destinatario_perfil_id?: string
          id?: string
          lida_em?: string | null
          organizacao_id?: string
          prioridade?: number
          tipo?: string
          titulo?: string
          url_destino?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_destinatario_perfil_id_fkey"
            columns: ["destinatario_perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      organizacoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          configuracoes: Json
          cor_primaria: string | null
          cor_secundaria: string | null
          creci: string | null
          criado_em: string
          criado_por: string | null
          documento: string
          dominio_proprio: string | null
          email_contato: string | null
          excluido_em: string | null
          id: string
          inscricao_municipal: string | null
          logo_url: string | null
          nome_fantasia: string | null
          organizacao_pai_id: string | null
          razao_social: string
          situacao: Database["app"]["Enums"]["situacao_organizacao"]
          slug: string
          telefone_contato: string | null
          tipo: Database["app"]["Enums"]["tipo_organizacao"]
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          configuracoes?: Json
          cor_primaria?: string | null
          cor_secundaria?: string | null
          creci?: string | null
          criado_em?: string
          criado_por?: string | null
          documento: string
          dominio_proprio?: string | null
          email_contato?: string | null
          excluido_em?: string | null
          id?: string
          inscricao_municipal?: string | null
          logo_url?: string | null
          nome_fantasia?: string | null
          organizacao_pai_id?: string | null
          razao_social: string
          situacao?: Database["app"]["Enums"]["situacao_organizacao"]
          slug: string
          telefone_contato?: string | null
          tipo?: Database["app"]["Enums"]["tipo_organizacao"]
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          configuracoes?: Json
          cor_primaria?: string | null
          cor_secundaria?: string | null
          creci?: string | null
          criado_em?: string
          criado_por?: string | null
          documento?: string
          dominio_proprio?: string | null
          email_contato?: string | null
          excluido_em?: string | null
          id?: string
          inscricao_municipal?: string | null
          logo_url?: string | null
          nome_fantasia?: string | null
          organizacao_pai_id?: string | null
          razao_social?: string
          situacao?: Database["app"]["Enums"]["situacao_organizacao"]
          slug?: string
          telefone_contato?: string | null
          tipo?: Database["app"]["Enums"]["tipo_organizacao"]
        }
        Relationships: [
          {
            foreignKeyName: "organizacoes_organizacao_pai_id_fkey"
            columns: ["organizacao_pai_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      papeis: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          criado_em: string
          criado_por: string | null
          de_sistema: boolean
          descricao: string | null
          editavel: boolean
          excluido_em: string | null
          id: string
          nome: string
          ordem: number
          organizacao_id: string | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          criado_em?: string
          criado_por?: string | null
          de_sistema?: boolean
          descricao?: string | null
          editavel?: boolean
          excluido_em?: string | null
          id?: string
          nome: string
          ordem?: number
          organizacao_id?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          criado_em?: string
          criado_por?: string | null
          de_sistema?: boolean
          descricao?: string | null
          editavel?: boolean
          excluido_em?: string | null
          id?: string
          nome?: string
          ordem?: number
          organizacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "papeis_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      papel_permissoes: {
        Row: {
          concedida: boolean
          criado_em: string
          criado_por: string | null
          papel_id: string
          permissao_codigo: string
        }
        Insert: {
          concedida?: boolean
          criado_em?: string
          criado_por?: string | null
          papel_id: string
          permissao_codigo: string
        }
        Update: {
          concedida?: boolean
          criado_em?: string
          criado_por?: string | null
          papel_id?: string
          permissao_codigo?: string
        }
        Relationships: [
          {
            foreignKeyName: "papel_permissoes_papel_id_fkey"
            columns: ["papel_id"]
            isOneToOne: false
            referencedRelation: "papeis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "papel_permissoes_permissao_codigo_fkey"
            columns: ["permissao_codigo"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      perfis: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          avatar_url: string | null
          cau_crea: string | null
          creci: string | null
          criado_em: string
          criado_por: string | null
          documento: string
          email: string
          excluido_em: string | null
          id: string
          nome_completo: string
          organizacao_ativa_id: string | null
          preferencias: Json
          telefone: string | null
          tipo_documento: string
          ultimo_acesso_em: string | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          avatar_url?: string | null
          cau_crea?: string | null
          creci?: string | null
          criado_em?: string
          criado_por?: string | null
          documento: string
          email: string
          excluido_em?: string | null
          id: string
          nome_completo: string
          organizacao_ativa_id?: string | null
          preferencias?: Json
          telefone?: string | null
          tipo_documento?: string
          ultimo_acesso_em?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          avatar_url?: string | null
          cau_crea?: string | null
          creci?: string | null
          criado_em?: string
          criado_por?: string | null
          documento?: string
          email?: string
          excluido_em?: string | null
          id?: string
          nome_completo?: string
          organizacao_ativa_id?: string | null
          preferencias?: Json
          telefone?: string | null
          tipo_documento?: string
          ultimo_acesso_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfis_organizacao_ativa_id_fkey"
            columns: ["organizacao_ativa_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes: {
        Row: {
          codigo: string
          criado_em: string
          descricao: string | null
          modulo: string
          rotulo: string
        }
        Insert: {
          codigo: string
          criado_em?: string
          descricao?: string | null
          modulo: string
          rotulo: string
        }
        Update: {
          codigo?: string
          criado_em?: string
          descricao?: string | null
          modulo?: string
          rotulo?: string
        }
        Relationships: []
      }
      pessoa_vinculos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          encerrado_em: string | null
          excluido_em: string | null
          id: string
          iniciado_em: string
          observacao: string | null
          organizacao_id: string
          pessoa_id: string
          vinculo: Database["app"]["Enums"]["vinculo_pessoa"]
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          excluido_em?: string | null
          id?: string
          iniciado_em?: string
          observacao?: string | null
          organizacao_id: string
          pessoa_id: string
          vinculo: Database["app"]["Enums"]["vinculo_pessoa"]
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          encerrado_em?: string | null
          excluido_em?: string | null
          id?: string
          iniciado_em?: string
          observacao?: string | null
          organizacao_id?: string
          pessoa_id?: string
          vinculo?: Database["app"]["Enums"]["vinculo_pessoa"]
        }
        Relationships: [
          {
            foreignKeyName: "pessoa_vinculos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pessoa_vinculos_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      pessoas: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          dados_extras: Json
          data_nascimento: string | null
          documento: string | null
          documento_secundario: string | null
          email: string | null
          endereco_id: string | null
          estado_civil: string | null
          etiquetas: string[]
          excluido_em: string | null
          id: string
          nacionalidade: string | null
          nome: string
          nome_social: string | null
          observacoes: string | null
          organizacao_id: string
          orgao_expedidor: string | null
          perfil_id: string | null
          profissao: string | null
          regime_bens: string | null
          renda_declarada: number | null
          telefone: string | null
          telefone_alternativo: string | null
          tipo: Database["app"]["Enums"]["tipo_pessoa"]
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extras?: Json
          data_nascimento?: string | null
          documento?: string | null
          documento_secundario?: string | null
          email?: string | null
          endereco_id?: string | null
          estado_civil?: string | null
          etiquetas?: string[]
          excluido_em?: string | null
          id?: string
          nacionalidade?: string | null
          nome: string
          nome_social?: string | null
          observacoes?: string | null
          organizacao_id: string
          orgao_expedidor?: string | null
          perfil_id?: string | null
          profissao?: string | null
          regime_bens?: string | null
          renda_declarada?: number | null
          telefone?: string | null
          telefone_alternativo?: string | null
          tipo?: Database["app"]["Enums"]["tipo_pessoa"]
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extras?: Json
          data_nascimento?: string | null
          documento?: string | null
          documento_secundario?: string | null
          email?: string | null
          endereco_id?: string | null
          estado_civil?: string | null
          etiquetas?: string[]
          excluido_em?: string | null
          id?: string
          nacionalidade?: string | null
          nome?: string
          nome_social?: string | null
          observacoes?: string | null
          organizacao_id?: string
          orgao_expedidor?: string | null
          perfil_id?: string | null
          profissao?: string | null
          regime_bens?: string | null
          renda_declarada?: number | null
          telefone?: string | null
          telefone_alternativo?: string | null
          tipo?: Database["app"]["Enums"]["tipo_pessoa"]
        }
        Relationships: [
          {
            foreignKeyName: "pessoas_endereco_id_fkey"
            columns: ["endereco_id"]
            isOneToOne: false
            referencedRelation: "enderecos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pessoas_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pessoas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_modulos: {
        Row: {
          criado_em: string
          incluso: boolean
          modulo: string
          plano_id: string
          preco_adicional: number | null
        }
        Insert: {
          criado_em?: string
          incluso?: boolean
          modulo: string
          plano_id: string
          preco_adicional?: number | null
        }
        Update: {
          criado_em?: string
          incluso?: boolean
          modulo?: string
          plano_id?: string
          preco_adicional?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "plano_modulos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      planos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          creditos_ia_mes: number
          criado_em: string
          criado_por: string | null
          descricao: string | null
          excluido_em: string | null
          id: string
          limite_assentos: number | null
          limite_avaliacoes_mes: number | null
          limite_imoveis: number | null
          limite_vistorias_mes: number | null
          moeda: string
          nome: string
          ordem: number
          preco_anual: number | null
          preco_assento_extra: number | null
          preco_mensal: number
          publico: boolean
          recursos: Json
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          creditos_ia_mes?: number
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          excluido_em?: string | null
          id?: string
          limite_assentos?: number | null
          limite_avaliacoes_mes?: number | null
          limite_imoveis?: number | null
          limite_vistorias_mes?: number | null
          moeda?: string
          nome: string
          ordem?: number
          preco_anual?: number | null
          preco_assento_extra?: number | null
          preco_mensal?: number
          publico?: boolean
          recursos?: Json
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          creditos_ia_mes?: number
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          excluido_em?: string | null
          id?: string
          limite_assentos?: number | null
          limite_avaliacoes_mes?: number | null
          limite_imoveis?: number | null
          limite_vistorias_mes?: number | null
          moeda?: string
          nome?: string
          ordem?: number
          preco_anual?: number | null
          preco_assento_extra?: number | null
          preco_mensal?: number
          publico?: boolean
          recursos?: Json
        }
        Relationships: []
      }
      staff_plataforma: {
        Row: {
          ativo: boolean
          criado_em: string
          criado_por: string | null
          nivel: string
          perfil_id: string
        }
        Insert: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          nivel?: string
          perfil_id: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          nivel?: string
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_plataforma_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      vistoria_ambientes: {
        Row: {
          ambiente_referencia_id: string | null
          atualizado_em: string
          atualizado_por: string | null
          concluido: boolean
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          id: string
          nome: string
          observacoes: string | null
          ordem: number
          organizacao_id: string
          tipo_ambiente: string | null
          vistoria_id: string
        }
        Insert: {
          ambiente_referencia_id?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          concluido?: boolean
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          ordem?: number
          organizacao_id: string
          tipo_ambiente?: string | null
          vistoria_id: string
        }
        Update: {
          ambiente_referencia_id?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          concluido?: boolean
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          ordem?: number
          organizacao_id?: string
          tipo_ambiente?: string | null
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistoria_ambientes_ambiente_referencia_id_fkey"
            columns: ["ambiente_referencia_id"]
            isOneToOne: false
            referencedRelation: "vistoria_ambientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_ambientes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_ambientes_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      vistoria_assinaturas: {
        Row: {
          assinado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          documento_signatario: string | null
          email_signatario: string | null
          enviado_em: string | null
          excluido_em: string | null
          hash_assinatura: string | null
          id: string
          ip_assinatura: unknown
          membro_id: string | null
          motivo_recusa: string | null
          nome_signatario: string
          ordem: number
          organizacao_id: string
          papel: string
          pessoa_id: string | null
          provedor_externo: string | null
          recusado_em: string | null
          referencia_externa: string | null
          token: string | null
          user_agent: string | null
          vistoria_id: string
        }
        Insert: {
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          documento_signatario?: string | null
          email_signatario?: string | null
          enviado_em?: string | null
          excluido_em?: string | null
          hash_assinatura?: string | null
          id?: string
          ip_assinatura?: unknown
          membro_id?: string | null
          motivo_recusa?: string | null
          nome_signatario: string
          ordem?: number
          organizacao_id: string
          papel: string
          pessoa_id?: string | null
          provedor_externo?: string | null
          recusado_em?: string | null
          referencia_externa?: string | null
          token?: string | null
          user_agent?: string | null
          vistoria_id: string
        }
        Update: {
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          documento_signatario?: string | null
          email_signatario?: string | null
          enviado_em?: string | null
          excluido_em?: string | null
          hash_assinatura?: string | null
          id?: string
          ip_assinatura?: unknown
          membro_id?: string | null
          motivo_recusa?: string | null
          nome_signatario?: string
          ordem?: number
          organizacao_id?: string
          papel?: string
          pessoa_id?: string | null
          provedor_externo?: string | null
          recusado_em?: string | null
          referencia_externa?: string | null
          token?: string | null
          user_agent?: string | null
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistoria_assinaturas_membro_id_fkey"
            columns: ["membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_assinaturas_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_assinaturas_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_assinaturas_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      vistoria_contestacoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          criado_por: string | null
          descricao: string
          excluido_em: string | null
          id: string
          item_id: string | null
          organizacao_id: string
          pessoa_id: string
          respondido_em: string | null
          respondido_por: string | null
          resposta: string | null
          situacao: string
          valor_ajustado: number | null
          valor_original: number | null
          vistoria_id: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao: string
          excluido_em?: string | null
          id?: string
          item_id?: string | null
          organizacao_id: string
          pessoa_id: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          situacao?: string
          valor_ajustado?: number | null
          valor_original?: number | null
          vistoria_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string
          excluido_em?: string | null
          id?: string
          item_id?: string | null
          organizacao_id?: string
          pessoa_id?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          situacao?: string
          valor_ajustado?: number | null
          valor_original?: number | null
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistoria_contestacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vistoria_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_contestacoes_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_contestacoes_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_contestacoes_respondido_por_fkey"
            columns: ["respondido_por"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_contestacoes_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      vistoria_fotos: {
        Row: {
          ambiente_id: string | null
          angulo: string | null
          atualizado_em: string
          atualizado_por: string | null
          caminho_storage: string
          capturada_em: string | null
          criado_em: string
          criado_por: string | null
          excluido_em: string | null
          foto_referencia_id: string | null
          hash_arquivo: string | null
          id: string
          item_id: string | null
          latitude: number | null
          legenda: string | null
          longitude: number | null
          marcacoes_ia: Json
          nome_original: string | null
          ordem: number
          organizacao_id: string
          orientacao: string
          sincronizada_em: string | null
          vistoria_id: string
        }
        Insert: {
          ambiente_id?: string | null
          angulo?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          caminho_storage: string
          capturada_em?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          foto_referencia_id?: string | null
          hash_arquivo?: string | null
          id?: string
          item_id?: string | null
          latitude?: number | null
          legenda?: string | null
          longitude?: number | null
          marcacoes_ia?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id: string
          orientacao?: string
          sincronizada_em?: string | null
          vistoria_id: string
        }
        Update: {
          ambiente_id?: string | null
          angulo?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          caminho_storage?: string
          capturada_em?: string | null
          criado_em?: string
          criado_por?: string | null
          excluido_em?: string | null
          foto_referencia_id?: string | null
          hash_arquivo?: string | null
          id?: string
          item_id?: string | null
          latitude?: number | null
          legenda?: string | null
          longitude?: number | null
          marcacoes_ia?: Json
          nome_original?: string | null
          ordem?: number
          organizacao_id?: string
          orientacao?: string
          sincronizada_em?: string | null
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistoria_fotos_ambiente_id_fkey"
            columns: ["ambiente_id"]
            isOneToOne: false
            referencedRelation: "vistoria_ambientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_fotos_foto_referencia_id_fkey"
            columns: ["foto_referencia_id"]
            isOneToOne: false
            referencedRelation: "vistoria_fotos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_fotos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vistoria_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_fotos_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_fotos_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      vistoria_itens: {
        Row: {
          ambiente_id: string
          atualizado_em: string
          atualizado_por: string | null
          avaria_descricao: string | null
          categoria: string | null
          criado_em: string
          criado_por: string | null
          descricao_gerada_ia: boolean
          descricao_tecnica: string | null
          excluido_em: string | null
          foto_obrigatoria: boolean
          houve_alteracao: boolean | null
          id: string
          item_referencia_id: string | null
          nome: string
          observacao_manual: string | null
          ordem: number
          organizacao_id: string
          responsavel_avaria: string | null
          situacao: Database["app"]["Enums"]["situacao_item_vistoria"]
          total_fotos: number
          transcricao_voz: string | null
          valor_ressarcimento: number | null
          vistoria_id: string
        }
        Insert: {
          ambiente_id: string
          atualizado_em?: string
          atualizado_por?: string | null
          avaria_descricao?: string | null
          categoria?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao_gerada_ia?: boolean
          descricao_tecnica?: string | null
          excluido_em?: string | null
          foto_obrigatoria?: boolean
          houve_alteracao?: boolean | null
          id?: string
          item_referencia_id?: string | null
          nome: string
          observacao_manual?: string | null
          ordem?: number
          organizacao_id: string
          responsavel_avaria?: string | null
          situacao?: Database["app"]["Enums"]["situacao_item_vistoria"]
          total_fotos?: number
          transcricao_voz?: string | null
          valor_ressarcimento?: number | null
          vistoria_id: string
        }
        Update: {
          ambiente_id?: string
          atualizado_em?: string
          atualizado_por?: string | null
          avaria_descricao?: string | null
          categoria?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao_gerada_ia?: boolean
          descricao_tecnica?: string | null
          excluido_em?: string | null
          foto_obrigatoria?: boolean
          houve_alteracao?: boolean | null
          id?: string
          item_referencia_id?: string | null
          nome?: string
          observacao_manual?: string | null
          ordem?: number
          organizacao_id?: string
          responsavel_avaria?: string | null
          situacao?: Database["app"]["Enums"]["situacao_item_vistoria"]
          total_fotos?: number
          transcricao_voz?: string | null
          valor_ressarcimento?: number | null
          vistoria_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistoria_itens_ambiente_id_fkey"
            columns: ["ambiente_id"]
            isOneToOne: false
            referencedRelation: "vistoria_ambientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_itens_item_referencia_id_fkey"
            columns: ["item_referencia_id"]
            isOneToOne: false
            referencedRelation: "vistoria_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_itens_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistoria_itens_vistoria_id_fkey"
            columns: ["vistoria_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
      vistorias: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bloqueada_em: string | null
          chave_dispositivo: string | null
          contestacao_ate: string | null
          contrato_id: string | null
          criado_em: string
          criado_por: string | null
          data_agendada: string | null
          data_conclusao: string | null
          data_inicio: string | null
          excluido_em: string | null
          hash_documento: string | null
          id: string
          imovel_id: string
          numero: string
          observacoes_gerais: string | null
          organizacao_id: string
          prazo_contestacao_dias: number
          responsavel_membro_id: string
          sincronizado_em: string | null
          situacao: Database["app"]["Enums"]["situacao_vistoria"]
          tipo: Database["app"]["Enums"]["tipo_vistoria"]
          total_itens: number
          total_nao_conforme: number
          valor_ressarcimento: number | null
          versao_local: number
          vistoria_referencia_id: string | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueada_em?: string | null
          chave_dispositivo?: string | null
          contestacao_ate?: string | null
          contrato_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_agendada?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          excluido_em?: string | null
          hash_documento?: string | null
          id?: string
          imovel_id: string
          numero: string
          observacoes_gerais?: string | null
          organizacao_id: string
          prazo_contestacao_dias?: number
          responsavel_membro_id: string
          sincronizado_em?: string | null
          situacao?: Database["app"]["Enums"]["situacao_vistoria"]
          tipo: Database["app"]["Enums"]["tipo_vistoria"]
          total_itens?: number
          total_nao_conforme?: number
          valor_ressarcimento?: number | null
          versao_local?: number
          vistoria_referencia_id?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloqueada_em?: string | null
          chave_dispositivo?: string | null
          contestacao_ate?: string | null
          contrato_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_agendada?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          excluido_em?: string | null
          hash_documento?: string | null
          id?: string
          imovel_id?: string
          numero?: string
          observacoes_gerais?: string | null
          organizacao_id?: string
          prazo_contestacao_dias?: number
          responsavel_membro_id?: string
          sincronizado_em?: string | null
          situacao?: Database["app"]["Enums"]["situacao_vistoria"]
          tipo?: Database["app"]["Enums"]["tipo_vistoria"]
          total_itens?: number
          total_nao_conforme?: number
          valor_ressarcimento?: number | null
          versao_local?: number
          vistoria_referencia_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vistorias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistorias_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistorias_organizacao_id_fkey"
            columns: ["organizacao_id"]
            isOneToOne: false
            referencedRelation: "organizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistorias_responsavel_membro_id_fkey"
            columns: ["responsavel_membro_id"]
            isOneToOne: false
            referencedRelation: "membros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vistorias_vistoria_referencia_id_fkey"
            columns: ["vistoria_referencia_id"]
            isOneToOne: false
            referencedRelation: "vistorias"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      concluir_avaliacao: {
        Args: { p_avaliacao_id: string }
        Returns: undefined
      }
      criar_avaliacao: { Args: { p_imovel_id: string }; Returns: string }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      definir_org_ativa: {
        Args: { p_organizacao_id: string }
        Returns: undefined
      }
      reabrir_avaliacao: {
        Args: { p_avaliacao_id: string }
        Returns: undefined
      }
      remover_anexo_avaliacao: {
        Args: { p_anexo_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  app: {
    Enums: {
      finalidade_imovel: ["venda", "locacao", "venda_e_locacao", "nenhuma"],
      modalidade_ia: ["texto", "visao", "voz", "embedding"],
      origem_imovel: [
        "avaliacao",
        "vistoria",
        "captacao",
        "carteira",
        "importacao",
      ],
      situacao_assinatura: [
        "trial",
        "ativa",
        "inadimplente",
        "suspensa",
        "cancelada",
      ],
      situacao_avaliacao: ["rascunho", "em_revisao", "concluida", "cancelada"],
      situacao_contrato: [
        "rascunho",
        "aguardando_assinatura",
        "vigente",
        "encerrado",
        "rescindido",
        "cancelado",
      ],
      situacao_imovel: [
        "rascunho",
        "disponivel",
        "reservado",
        "em_negociacao",
        "alugado",
        "vendido",
        "inativo",
      ],
      situacao_item_vistoria: [
        "conforme",
        "nao_conforme",
        "pendente",
        "nao_aplicavel",
      ],
      situacao_membro: ["convidado", "ativo", "suspenso", "removido"],
      situacao_organizacao: ["ativa", "suspensa", "cancelada", "trial"],
      situacao_vistoria: [
        "rascunho",
        "em_execucao",
        "aguardando_sincronizacao",
        "concluida",
        "em_contestacao",
        "encerrada",
        "cancelada",
      ],
      tipo_contrato: [
        "locacao_residencial",
        "locacao_comercial",
        "locacao_temporada",
        "venda",
        "administracao",
      ],
      tipo_evento: [
        "criacao",
        "alteracao_situacao",
        "nota",
        "ligacao",
        "mensagem",
        "email",
        "visita",
        "proposta",
        "documento",
        "avaliacao",
        "vistoria",
        "financeiro",
        "sistema",
      ],
      tipo_imovel: [
        "apartamento",
        "casa",
        "terreno",
        "sala_comercial",
        "loja",
        "galpao",
        "sitio",
        "fazenda",
        "chacara",
        "predio",
        "garagem",
        "outro",
      ],
      tipo_organizacao: [
        "imobiliaria",
        "corretor_autonomo",
        "avaliador",
        "construtora",
        "filial",
      ],
      tipo_pessoa: ["fisica", "juridica"],
      tipo_vistoria: ["entrada", "saida", "rotina", "avulsa"],
      vinculo_pessoa: [
        "cliente",
        "proprietario",
        "inquilino",
        "fiador",
        "corretor_externo",
        "solicitante",
        "fornecedor",
        "testemunha",
      ],
    },
  },
  public: {
    Enums: {},
  },
} as const

