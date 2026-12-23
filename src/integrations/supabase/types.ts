export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      assistencial_imagem: {
        Row: {
          bscmp: number
          catipgui: string | null
          cdamb: number | null
          cdcrdexe: number | null
          dsamb: string | null
          dscrdexe: string | null
          ide_assist: number
          nrgui: number | null
          qtexe: number | null
          vrevt: number | null
        }
        ComputedFields: never
        Insert: {
          bscmp: number
          catipgui?: string | null
          cdamb?: number | null
          cdcrdexe?: number | null
          dsamb?: string | null
          dscrdexe?: string | null
          ide_assist: number
          nrgui?: number | null
          qtexe?: number | null
          vrevt?: number | null
        }
        Update: {
          bscmp?: number
          catipgui?: string | null
          cdamb?: number | null
          cdcrdexe?: number | null
          dsamb?: string | null
          dscrdexe?: string | null
          ide_assist?: number
          nrgui?: number | null
          qtexe?: number | null
          vrevt?: number | null
        }
        Relationships: []
      }
      assistencial_imagem_benef: {
        Row: {
          beneficiario: string | null
          bscmp: number
          dsbusca: string | null
          dscrdsol: string | null
          ide_assist: number
        }
        ComputedFields: never
        Insert: {
          beneficiario?: string | null
          bscmp: number
          dsbusca?: string | null
          dscrdsol?: string | null
          ide_assist: number
        }
        Update: {
          beneficiario?: string | null
          bscmp?: number
          dsbusca?: string | null
          dscrdsol?: string | null
          ide_assist?: number
        }
        Relationships: []
      }
      assistencial_imagem_hipo: {
        Row: {
          cdamb: number | null
          cdcrdexe: number | null
          comp: number
          dsamb: string | null
          dscrd: string | null
          id: number
          local: string | null
          qtd: number | null
          regiao: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          cdamb?: number | null
          cdcrdexe?: number | null
          comp: number
          dsamb?: string | null
          dscrd?: string | null
          id?: never
          local?: string | null
          qtd?: number | null
          regiao?: string | null
          valor?: number | null
        }
        Update: {
          cdamb?: number | null
          cdcrdexe?: number | null
          comp?: number
          dsamb?: string | null
          dscrd?: string | null
          id?: never
          local?: string | null
          qtd?: number | null
          regiao?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      axis_access_users: {
        Row: {
          activated_at: string | null
          created_at: string
          email: string
          invite_digest: string | null
          invite_expires_at: string | null
          nome: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          email: string
          invite_digest?: string | null
          invite_expires_at?: string | null
          nome?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          email?: string
          invite_digest?: string | null
          invite_expires_at?: string | null
          nome?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      axis_menu_permissions: {
        Row: {
          menu_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          menu_id: string
          user_id: string
        }
        Update: {
          menu_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "axis_menu_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "axis_access_users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      axis_recent_submenus: {
        Row: {
          destinations: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          destinations?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          destinations?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      axis_usage_events: {
        Row: {
          id: number
          menu_id: string
          opened_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          menu_id: string
          opened_at?: string
          user_id: string
        }
        Update: {
          id?: never
          menu_id?: string
          opened_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bench_quarter_cache: {
        Row: {
          payload: NonNullable<Json>
          quarter: number
          revision: number
          updated_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          payload: NonNullable<Json>
          quarter: number
          revision?: number
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          payload?: NonNullable<Json>
          quarter?: number
          revision?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      bench_vidas_envio: {
        Row: {
          atualizado_em: string
          etapa: string
          etapa_ordem: number
          etapas: number
          falhas: number
          feitos: number
          id: string
          iniciado_em: string
          mensagem: string | null
          progresso_em: string
          rotulo: string
          situacao: string
          total: number
          unidade: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          etapa: string
          etapa_ordem?: number
          etapas?: number
          falhas?: number
          feitos?: number
          id: string
          iniciado_em?: string
          mensagem?: string | null
          progresso_em?: string
          rotulo: string
          situacao?: string
          total?: number
          unidade?: string
        }
        Update: {
          atualizado_em?: string
          etapa?: string
          etapa_ordem?: number
          etapas?: number
          falhas?: number
          feitos?: number
          id?: string
          iniciado_em?: string
          mensagem?: string | null
          progresso_em?: string
          rotulo?: string
          situacao?: string
          total?: number
          unidade?: string
        }
        Relationships: []
      }
      bench_vidas_envio_chave: {
        Row: {
          hash: string
          id: string
        }
        ComputedFields: never
        Insert: {
          hash: string
          id: string
        }
        Update: {
          hash?: string
          id?: string
        }
        Relationships: []
      }
      bench_vidas_pedidos: {
        Row: {
          competencia: string
          criado_em: string
          id: string
          situacao: string
          solicitado_por: string
        }
        ComputedFields: never
        Insert: {
          competencia: string
          criado_em?: string
          id?: string
          situacao?: string
          solicitado_por?: string
        }
        Update: {
          competencia?: string
          criado_em?: string
          id?: string
          situacao?: string
          solicitado_por?: string
        }
        Relationships: []
      }
      controladoria_consideracoes: {
        Row: {
          ano: number
          capitulo: string
          referencia: number
          revisado_em: string | null
          texto: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          capitulo: string
          referencia: number
          revisado_em?: string | null
          texto?: string
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ano?: number
          capitulo?: string
          referencia?: number
          revisado_em?: string | null
          texto?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dre_gerencial_2t2026: {
        Row: {
          g1: string | null
          g2: string | null
          g3: string | null
          g4: string | null
          id: number
          nr_ano: number
          nr_mes: number
          nr_trimestre: number
          valor: number
        }
        ComputedFields: never
        Insert: {
          g1?: string | null
          g2?: string | null
          g3?: string | null
          g4?: string | null
          id?: number
          nr_ano: number
          nr_mes: number
          nr_trimestre: number
          valor?: number
        }
        Update: {
          g1?: string | null
          g2?: string | null
          g3?: string | null
          g4?: string | null
          id?: number
          nr_ano?: number
          nr_mes?: number
          nr_trimestre?: number
          valor?: number
        }
        Relationships: []
      }
      facchini_empresas: {
        Row: {
          agente_codigo: string | null
          agente_nome: string | null
          cnpj: string | null
          created_at: string
          created_by: string
          data_base: string | null
          id: string
          nome_fantasia: string | null
          numero_proposta: string | null
          observacoes: string | null
          razao_social: string
          responsavel: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agente_codigo?: string | null
          agente_nome?: string | null
          cnpj?: string | null
          created_at?: string
          created_by?: string
          data_base?: string | null
          id?: string
          nome_fantasia?: string | null
          numero_proposta?: string | null
          observacoes?: string | null
          razao_social: string
          responsavel?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agente_codigo?: string | null
          agente_nome?: string | null
          cnpj?: string | null
          created_at?: string
          created_by?: string
          data_base?: string | null
          id?: string
          nome_fantasia?: string | null
          numero_proposta?: string | null
          observacoes?: string | null
          razao_social?: string
          responsavel?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      facchini_historico: {
        Row: {
          acao: string
          created_at: string
          detalhe: Json | null
          id: string
          simulacao_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          detalhe?: Json | null
          id?: string
          simulacao_id: string
          usuario_id?: string
        }
        Update: {
          acao?: string
          created_at?: string
          detalhe?: Json | null
          id?: string
          simulacao_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "facchini_historico_simulacao_id_fkey"
            columns: ["simulacao_id"]
            isOneToOne: false
            referencedRelation: "facchini_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      facchini_simulacoes: {
        Row: {
          created_at: string
          created_by: string
          dados: NonNullable<Json>
          empresa_id: string | null
          etapa: number
          id: string
          nome: string
          resultados: NonNullable<Json>
          status: string
          tabela_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          dados?: NonNullable<Json>
          empresa_id?: string | null
          etapa?: number
          id?: string
          nome: string
          resultados?: NonNullable<Json>
          status?: string
          tabela_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          dados?: NonNullable<Json>
          empresa_id?: string | null
          etapa?: number
          id?: string
          nome?: string
          resultados?: NonNullable<Json>
          status?: string
          tabela_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facchini_simulacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "facchini_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facchini_simulacoes_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "facchini_tabelas"
            referencedColumns: ["id"]
          },
        ]
      }
      facchini_tabelas: {
        Row: {
          created_at: string
          created_by: string | null
          fonte: string | null
          id: string
          nome: string
          observacoes: string | null
          produto: string
          status: string
          updated_at: string
          valores: number[]
          versao: number
          vigencia_final: string | null
          vigencia_inicial: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fonte?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          produto?: string
          status?: string
          updated_at?: string
          valores: number[]
          versao?: number
          vigencia_final?: string | null
          vigencia_inicial?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fonte?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          produto?: string
          status?: string
          updated_at?: string
          valores?: number[]
          versao?: number
          vigencia_final?: string | null
          vigencia_inicial?: string | null
        }
        Relationships: []
      }
      financeiro_contas_receber: {
        Row: {
          arquivo: string | null
          cd_con_cor: string | null
          cd_con_rec: string | null
          cd_contrato: string | null
          cd_contrato_interno: string | null
          cd_contrato_tem: string | null
          cd_itcon_rec: string
          cd_plano: string | null
          cd_reduzido: string | null
          cd_tip_doc: string | null
          ds_con_cor: string | null
          ds_tip_doc: string | null
          dt_competencia: string
          dt_prevista_recebimento: string | null
          dt_prox_reajuste: string | null
          dt_recebimento: string | null
          dt_ultimo_reajuste: string | null
          dt_vencimento: string | null
          dt_venda: string | null
          id: number
          importado_em: string
          linha: number
          nm_responsavel_financeiro: string | null
          nr_ano: number | null
          nr_cpf_cgc: string | null
          nr_dias_cobertura: number | null
          nr_dias_fat_antecip: number | null
          nr_dias_receita: number | null
          nr_documento: string | null
          nr_mes: number | null
          nr_parcela: number | null
          nr_serie: string | null
          sn_coparticipativo: string | null
          tp_plano: string | null
          tp_quitacao: string | null
          vl_acrescimo: number
          vl_desconto: number
          vl_duplicata: number
          vl_recebido: number
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          cd_con_cor?: string | null
          cd_con_rec?: string | null
          cd_contrato?: string | null
          cd_contrato_interno?: string | null
          cd_contrato_tem?: string | null
          cd_itcon_rec: string
          cd_plano?: string | null
          cd_reduzido?: string | null
          cd_tip_doc?: string | null
          ds_con_cor?: string | null
          ds_tip_doc?: string | null
          dt_competencia: string
          dt_prevista_recebimento?: string | null
          dt_prox_reajuste?: string | null
          dt_recebimento?: string | null
          dt_ultimo_reajuste?: string | null
          dt_vencimento?: string | null
          dt_venda?: string | null
          id?: never
          importado_em?: string
          linha: number
          nm_responsavel_financeiro?: string | null
          nr_ano?: number | null
          nr_cpf_cgc?: string | null
          nr_dias_cobertura?: number | null
          nr_dias_fat_antecip?: number | null
          nr_dias_receita?: number | null
          nr_documento?: string | null
          nr_mes?: number | null
          nr_parcela?: number | null
          nr_serie?: string | null
          sn_coparticipativo?: string | null
          tp_plano?: string | null
          tp_quitacao?: string | null
          vl_acrescimo?: number
          vl_desconto?: number
          vl_duplicata?: number
          vl_recebido?: number
        }
        Update: {
          arquivo?: string | null
          cd_con_cor?: string | null
          cd_con_rec?: string | null
          cd_contrato?: string | null
          cd_contrato_interno?: string | null
          cd_contrato_tem?: string | null
          cd_itcon_rec?: string
          cd_plano?: string | null
          cd_reduzido?: string | null
          cd_tip_doc?: string | null
          ds_con_cor?: string | null
          ds_tip_doc?: string | null
          dt_competencia?: string
          dt_prevista_recebimento?: string | null
          dt_prox_reajuste?: string | null
          dt_recebimento?: string | null
          dt_ultimo_reajuste?: string | null
          dt_vencimento?: string | null
          dt_venda?: string | null
          id?: never
          importado_em?: string
          linha?: number
          nm_responsavel_financeiro?: string | null
          nr_ano?: number | null
          nr_cpf_cgc?: string | null
          nr_dias_cobertura?: number | null
          nr_dias_fat_antecip?: number | null
          nr_dias_receita?: number | null
          nr_documento?: string | null
          nr_mes?: number | null
          nr_parcela?: number | null
          nr_serie?: string | null
          sn_coparticipativo?: string | null
          tp_plano?: string | null
          tp_quitacao?: string | null
          vl_acrescimo?: number
          vl_desconto?: number
          vl_duplicata?: number
          vl_recebido?: number
        }
        Relationships: []
      }
      fundos_ans_auditoria: {
        Row: {
          criado_em: string
          detalhe: NonNullable<Json>
          evento: string
          id: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhe?: NonNullable<Json>
          evento: string
          id?: string
          usuario?: string
        }
        Update: {
          criado_em?: string
          detalhe?: NonNullable<Json>
          evento?: string
          id?: string
          usuario?: string
        }
        Relationships: []
      }
      fundos_ans_extratos: {
        Row: {
          banco: string | null
          caminho: string
          fim: string | null
          id: string
          importado_em: string
          importado_por: string
          inicio: string | null
          lido: NonNullable<Json>
          nome: string
          sha256: string
        }
        ComputedFields: never
        Insert: {
          banco?: string | null
          caminho: string
          fim?: string | null
          id?: string
          importado_em?: string
          importado_por?: string
          inicio?: string | null
          lido: NonNullable<Json>
          nome: string
          sha256: string
        }
        Update: {
          banco?: string | null
          caminho?: string
          fim?: string | null
          id?: string
          importado_em?: string
          importado_por?: string
          inicio?: string | null
          lido?: NonNullable<Json>
          nome?: string
          sha256?: string
        }
        Relationships: []
      }
      fundos_ans_fundos: {
        Row: {
          banco: string
          codigo: string
          descricao: string
          fantasia: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          banco: string
          codigo: string
          descricao: string
          fantasia: string
          ordem: number
        }
        Update: {
          banco?: string
          codigo?: string
          descricao?: string
          fantasia?: string
          ordem?: number
        }
        Relationships: []
      }
      fundos_ans_relatorios: {
        Row: {
          arquivos: NonNullable<Json>
          criterios: NonNullable<Json>
          gerado_em: string
          nome: string
          periodo_fim: string | null
          periodo_inicio: string | null
          resultados: NonNullable<Json>
          usuario: string
          usuario_email: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          arquivos: NonNullable<Json>
          criterios: NonNullable<Json>
          gerado_em?: string
          nome: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          resultados: NonNullable<Json>
          usuario?: string
          usuario_email?: string | null
          versao: number
        }
        Update: {
          arquivos?: NonNullable<Json>
          criterios?: NonNullable<Json>
          gerado_em?: string
          nome?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          resultados?: NonNullable<Json>
          usuario?: string
          usuario_email?: string | null
          versao?: number
        }
        Relationships: []
      }
      gantts: {
        Row: {
          acoes: NonNullable<Json>
          atualizado_em: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acoes?: NonNullable<Json>
          atualizado_em?: string
          id: string
          nome: string
          user_id?: string
        }
        Update: {
          acoes?: NonNullable<Json>
          atualizado_em?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      imagem_sb_importacao_solicitantes: {
        Row: {
          bscmp: number
          dscrdsol: string | null
          ide_assist: number
        }
        ComputedFields: never
        Insert: {
          bscmp: number
          dscrdsol?: string | null
          ide_assist: number
        }
        Update: {
          bscmp?: number
          dscrdsol?: string | null
          ide_assist?: number
        }
        Relationships: []
      }
      orcamento_2026: {
        Row: {
          created_at: string
          id: number
          item: string
          nr_mes: number
          previsto: number
          realizado: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          item: string
          nr_mes: number
          previsto?: number
          realizado?: number
        }
        Update: {
          created_at?: string
          id?: number
          item?: string
          nr_mes?: number
          previsto?: number
          realizado?: number
        }
        Relationships: []
      }
      outlook_kanban_cartoes: {
        Row: {
          assunto: string
          atualizado_em: string
          concluido_em: string | null
          criado_em: string
          criado_por: string
          descricao: string
          email_id: string | null
          favorito: boolean
          id: string
          importado_em: string | null
          link_email: string | null
          pasta_origem: string
          prazo: string | null
          prioridade: string
          recebido_em: string | null
          remetente: string
          responsavel: string
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string
          atualizado_em?: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string
          descricao?: string
          email_id?: string | null
          favorito?: boolean
          id?: string
          importado_em?: string | null
          link_email?: string | null
          pasta_origem?: string
          prazo?: string | null
          prioridade?: string
          recebido_em?: string | null
          remetente?: string
          responsavel?: string
          status?: string
          titulo: string
        }
        Update: {
          assunto?: string
          atualizado_em?: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string
          descricao?: string
          email_id?: string | null
          favorito?: boolean
          id?: string
          importado_em?: string | null
          link_email?: string | null
          pasta_origem?: string
          prazo?: string | null
          prioridade?: string
          recebido_em?: string | null
          remetente?: string
          responsavel?: string
          status?: string
          titulo?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nome: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nome?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      simulador_campos: {
        Row: {
          created_at: string
          field: string
          id: string
          simulation_id: string
          stage_id: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
          view_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          simulation_id: string
          stage_id: string
          updated_at?: string
          user_id: string
          value: NonNullable<Json>
          view_id: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          simulation_id?: string
          stage_id?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
          view_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulador_campos_simulation_id_fkey"
            columns: ["simulation_id"]
            isOneToOne: false
            referencedRelation: "simulador_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulador_campos_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "simulador_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulador_campos_view_id_fkey"
            columns: ["view_id"]
            isOneToOne: false
            referencedRelation: "simulador_visoes"
            referencedColumns: ["id"]
          },
        ]
      }
      simulador_etapas: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          simulation_id: string
          stage: number
          status: string
          updated_at: string
          user_id: string
          view_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          simulation_id: string
          stage: number
          status?: string
          updated_at?: string
          user_id: string
          view_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          simulation_id?: string
          stage?: number
          status?: string
          updated_at?: string
          user_id?: string
          view_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulador_etapas_simulation_id_fkey"
            columns: ["simulation_id"]
            isOneToOne: false
            referencedRelation: "simulador_simulacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulador_etapas_view_id_fkey"
            columns: ["view_id"]
            isOneToOne: false
            referencedRelation: "simulador_visoes"
            referencedColumns: ["id"]
          },
        ]
      }
      simulador_simulacoes: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      simulador_visoes: {
        Row: {
          created_at: string
          id: string
          position: number
          simulation_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position: number
          simulation_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          simulation_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulador_visoes_simulation_id_fkey"
            columns: ["simulation_id"]
            isOneToOne: false
            referencedRelation: "simulador_simulacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      axis_access_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      axis_admin_save_user: {
        Args: {
          p_nome: string
          p_permissions: string[]
          p_role: string
          p_status: string
          p_user: string
        }
        Returns: undefined
      }
      axis_can_access: {
        Args: { _menu: string; _user_id: string }
        Returns: boolean
      }
      axis_is_admin: { Args: { _user_id: string }; Returns: boolean }
      axis_record_recent_submenu: {
        Args: { p_destination: string }
        Returns: string[]
      }
      axis_record_usage: { Args: { p_menu: string }; Returns: undefined }
      axis_usage_report: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      axis_user_registered: { Args: { _user_id: string }; Returns: boolean }
      bench_vidas_envio_registrar: {
        Args: {
          p_chave: string
          p_etapa: string
          p_etapa_ordem: number
          p_etapas: number
          p_falhas: number
          p_feitos: number
          p_id: string
          p_mensagem?: string
          p_rotulo: string
          p_situacao: string
          p_total: number
        }
        Returns: undefined
      }
      controladoria_salvar_consideracao: {
        Args: {
          p_ano: number
          p_capitulo: string
          p_referencia: number
          p_revisar: boolean
          p_texto: string
          p_tipo: string
          p_versao?: string
        }
        Returns: {
          ano: number
          capitulo: string
          referencia: number
          revisado_em: string | null
          texto: string
          tipo: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "controladoria_consideracoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      imagem_agrupamento: {
        Args: { p_ate: number; p_de: number; p_fonte: string }
        Returns: Json
      }
      imagem_csv_por_prestador: {
        Args: { p_ate: number; p_de: number }
        Returns: {
          dscrdexe: string
          soma_vrevt: number
        }[]
      }
      imagem_hipo_por_prestador: {
        Args: { p_ate: number; p_de: number }
        Returns: {
          nome: string
          soma: number
        }[]
      }
      imagem_sb_por_executor: {
        Args: {
          p_ate: number
          p_de: number
          p_executor?: string
          p_visao: string
        }
        Returns: Json
      }
      imagem_sb_por_solicitante: {
        Args: { p_ate: number; p_de: number; p_solicitante?: string }
        Returns: Json
      }
      simulador_action: {
        Args: {
          p_action: string
          p_data?: Json
          p_name?: string
          p_simulation?: string
          p_stage?: number
          p_view?: number
        }
        Returns: string
      }
      simulador_action_checked: {
        Args: {
          p_action: string
          p_data?: Json
          p_expected_updated_at?: string
          p_name?: string
          p_simulation?: string
          p_stage?: number
          p_view?: number
        }
        Returns: string
      }
      simulador_autores: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          nome: string
          user_id: string
        }[]
      }
      simulador_delete: { Args: { p_simulation: string }; Returns: undefined }
      simulador_validate_stage: {
        Args: { p_data: Json; p_stage: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "master" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "master", "user"],
    },
  },
} as const
