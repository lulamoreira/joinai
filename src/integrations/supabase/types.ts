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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      apps: {
        Row: {
          category: string
          created_at: string
          description: string
          icon_base64: string | null
          icon_emoji: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string
          icon_base64?: string | null
          icon_emoji?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          icon_base64?: string | null
          icon_emoji?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      chat_group_members: {
        Row: {
          group_id: string
          joined_at: string
          role: string
          user_email: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          role?: string
          user_email: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          role?: string
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_groups: {
        Row: {
          created_at: string
          created_by: string
          description: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          channel: string | null
          content: string | null
          created_at: string
          criado_por: string
          dm_from: string | null
          dm_to: string | null
          edited: boolean
          edited_at: string | null
          empresa_id: string | null
          gif_preview: string | null
          gif_url: string | null
          group_id: string | null
          id: string
          reactions: NonNullable<Json>
          reply_preview: string | null
          reply_to: string | null
          setor_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          content?: string | null
          created_at?: string
          criado_por: string
          dm_from?: string | null
          dm_to?: string | null
          edited?: boolean
          edited_at?: string | null
          empresa_id?: string | null
          gif_preview?: string | null
          gif_url?: string | null
          group_id?: string | null
          id?: string
          reactions?: NonNullable<Json>
          reply_preview?: string | null
          reply_to?: string | null
          setor_id?: string | null
        }
        Update: {
          channel?: string | null
          content?: string | null
          created_at?: string
          criado_por?: string
          dm_from?: string | null
          dm_to?: string | null
          edited?: boolean
          edited_at?: string | null
          empresa_id?: string | null
          gif_preview?: string | null
          gif_url?: string | null
          group_id?: string | null
          id?: string
          reactions?: NonNullable<Json>
          reply_preview?: string | null
          reply_to?: string | null
          setor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      compromisso_presencas: {
        Row: {
          compromisso_id: string
          confirmado: boolean
          confirmed_at: string | null
          created_at: string
          id: string
          respondido_em: string | null
          resposta: string | null
          updated_at: string
          user_email: string
        }
        ComputedFields: never
        Insert: {
          compromisso_id: string
          confirmado?: boolean
          confirmed_at?: string | null
          created_at?: string
          id?: string
          respondido_em?: string | null
          resposta?: string | null
          updated_at?: string
          user_email: string
        }
        Update: {
          compromisso_id?: string
          confirmado?: boolean
          confirmed_at?: string | null
          created_at?: string
          id?: string
          respondido_em?: string | null
          resposta?: string | null
          updated_at?: string
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "compromisso_presencas_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "compromissos"
            referencedColumns: ["id"]
          },
        ]
      }
      compromissos: {
        Row: {
          created_at: string
          criado_por: string
          data_hora: string
          data_hora_fim: string | null
          descricao: string | null
          dia_inteiro: boolean
          empresa_id: string | null
          id: string
          lembrete_minutos: number | null
          link_reuniao: string | null
          local: string | null
          participantes: string[]
          recorrencia: Json | null
          recorrencia_grupo: string | null
          setor_id: string | null
          titulo: string
          todos: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por: string
          data_hora: string
          data_hora_fim?: string | null
          descricao?: string | null
          dia_inteiro?: boolean
          empresa_id?: string | null
          id?: string
          lembrete_minutos?: number | null
          link_reuniao?: string | null
          local?: string | null
          participantes?: string[]
          recorrencia?: Json | null
          recorrencia_grupo?: string | null
          setor_id?: string | null
          titulo: string
          todos?: boolean
        }
        Update: {
          created_at?: string
          criado_por?: string
          data_hora?: string
          data_hora_fim?: string | null
          descricao?: string | null
          dia_inteiro?: boolean
          empresa_id?: string | null
          id?: string
          lembrete_minutos?: number | null
          link_reuniao?: string | null
          local?: string | null
          participantes?: string[]
          recorrencia?: Json | null
          recorrencia_grupo?: string | null
          setor_id?: string | null
          titulo?: string
          todos?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "compromissos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicado_respostas: {
        Row: {
          autor_email: string
          comunicado_id: string
          conteudo: string
          created_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_email: string
          comunicado_id: string
          conteudo: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Update: {
          autor_email?: string
          comunicado_id?: string
          conteudo?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunicado_respostas_comunicado_id_fkey"
            columns: ["comunicado_id"]
            isOneToOne: false
            referencedRelation: "comunicados"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicados: {
        Row: {
          conteudo: string
          created_at: string
          criado_por: string
          empresa_id: string | null
          fixado: boolean
          id: string
          setor_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string
          criado_por: string
          empresa_id?: string | null
          fixado?: boolean
          id?: string
          setor_id?: string | null
          titulo: string
        }
        Update: {
          conteudo?: string
          created_at?: string
          criado_por?: string
          empresa_id?: string | null
          fixado?: boolean
          id?: string
          setor_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunicados_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunicados_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_apps: {
        Row: {
          app_id: string
          empresa_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          empresa_id: string
        }
        Update: {
          app_id?: string
          empresa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_apps_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_apps_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_emoji: string | null
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_emoji?: string | null
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_emoji?: string | null
          nome?: string
        }
        Relationships: []
      }
      invite_redemptions: {
        Row: {
          email: string
          id: string
          invite_id: string
          redeemed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          invite_id: string
          redeemed_at?: string
          user_id: string
        }
        Update: {
          email?: string
          id?: string
          invite_id?: string
          redeemed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invite_redemptions_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invites"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          reason: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          reason?: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          reason?: string
          status?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          access_mode: Database["public"]["Enums"]["access_mode"]
          app_ids: string[]
          calendar_mode: string
          code: string
          created_at: string
          created_by: string
          email: string | null
          empresa_id: string | null
          expires_at: string
          id: string
          max_uses: number
          mostrar_agenda: boolean
          mostrar_links: boolean
          mostrar_mural: boolean
          revoked_at: string | null
          setor_id: string | null
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          app_ids?: string[]
          calendar_mode?: string
          code: string
          created_at?: string
          created_by: string
          email?: string | null
          empresa_id?: string | null
          expires_at: string
          id?: string
          max_uses?: number
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          revoked_at?: string | null
          setor_id?: string | null
          uses_count?: number
        }
        Update: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          app_ids?: string[]
          calendar_mode?: string
          code?: string
          created_at?: string
          created_by?: string
          email?: string | null
          empresa_id?: string | null
          expires_at?: string
          id?: string
          max_uses?: number
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          revoked_at?: string | null
          setor_id?: string | null
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invites_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      links_rapidos: {
        Row: {
          categoria: string
          created_at: string
          empresa_id: string | null
          icone_emoji: string
          id: string
          nome: string
          setor_id: string | null
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          empresa_id?: string | null
          icone_emoji?: string
          id?: string
          nome: string
          setor_id?: string | null
          sort_order?: number
          url: string
        }
        Update: {
          categoria?: string
          created_at?: string
          empresa_id?: string | null
          icone_emoji?: string
          id?: string
          nome?: string
          setor_id?: string | null
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "links_rapidos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_rapidos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_config: {
        Row: {
          dias_antecedencia: number
          user_email: string
        }
        ComputedFields: never
        Insert: {
          dias_antecedencia?: number
          user_email: string
        }
        Update: {
          dias_antecedencia?: number
          user_email?: string
        }
        Relationships: []
      }
      personal_links: {
        Row: {
          categoria: string
          created_at: string
          descricao: string
          icon_base64: string | null
          icone_emoji: string
          id: string
          nome: string
          sort_order: number
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          descricao?: string
          icon_base64?: string | null
          icone_emoji?: string
          id?: string
          nome: string
          sort_order?: number
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          categoria?: string
          created_at?: string
          descricao?: string
          icon_base64?: string | null
          icone_emoji?: string
          id?: string
          nome?: string
          sort_order?: number
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_mode: Database["public"]["Enums"]["access_mode"]
          calendar_mode: string
          company: string | null
          created_at: string
          data_nascimento: string | null
          email: string
          empresa_id: string | null
          exibir_aniversario: boolean
          full_name: string | null
          id: string
          mostrar_agenda: boolean
          mostrar_links: boolean
          mostrar_mural: boolean
          permitir_agenda: boolean
          permitir_links: boolean
          permitir_mural: boolean
          phone: string | null
          setor_id: string | null
          status: Database["public"]["Enums"]["profile_status"]
          status_updated_at: string
          updated_at: string
          user_id: string
          user_status: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          calendar_mode?: string
          company?: string | null
          created_at?: string
          data_nascimento?: string | null
          email: string
          empresa_id?: string | null
          exibir_aniversario?: boolean
          full_name?: string | null
          id?: string
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          permitir_agenda?: boolean
          permitir_links?: boolean
          permitir_mural?: boolean
          phone?: string | null
          setor_id?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          status_updated_at?: string
          updated_at?: string
          user_id: string
          user_status?: string
        }
        Update: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          calendar_mode?: string
          company?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string
          empresa_id?: string | null
          exibir_aniversario?: boolean
          full_name?: string | null
          id?: string
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          permitir_agenda?: boolean
          permitir_links?: boolean
          permitir_mural?: boolean
          phone?: string | null
          setor_id?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          status_updated_at?: string
          updated_at?: string
          user_id?: string
          user_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      recados: {
        Row: {
          conteudo: string
          created_at: string
          de_email: string
          de_nome: string | null
          id: string
          lido_em: string | null
          para_email: string
          para_user_id: string
          resposta_de: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string
          de_email: string
          de_nome?: string | null
          id?: string
          lido_em?: string | null
          para_email: string
          para_user_id: string
          resposta_de?: string | null
        }
        Update: {
          conteudo?: string
          created_at?: string
          de_email?: string
          de_nome?: string | null
          id?: string
          lido_em?: string | null
          para_email?: string
          para_user_id?: string
          resposta_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recados_resposta_de_fkey"
            columns: ["resposta_de"]
            isOneToOne: false
            referencedRelation: "recados"
            referencedColumns: ["id"]
          },
        ]
      }
      setores: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          is_active: boolean
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          is_active?: boolean
          nome: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          is_active?: boolean
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "setores_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      superadmin_context: {
        Row: {
          ativo: boolean
          empresa_id: string | null
          setor_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          empresa_id?: string | null
          setor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          empresa_id?: string | null
          setor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "superadmin_context_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "superadmin_context_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas: {
        Row: {
          concluida: boolean
          concluida_em: string | null
          created_at: string
          criado_por: string
          descricao: string | null
          id: string
          prazo: string | null
          prioridade: string
          responsavel_email: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluida?: boolean
          concluida_em?: string | null
          created_at?: string
          criado_por: string
          descricao?: string | null
          id?: string
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          concluida?: boolean
          concluida_em?: string | null
          created_at?: string
          criado_por?: string
          descricao?: string | null
          id?: string
          prazo?: string | null
          prioridade?: string
          responsavel_email?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_app_access: {
        Row: {
          app_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          app_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_app_access_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      editar_serie_compromissos: {
        Args: {
          p_a_partir: string
          p_descricao: string
          p_dia_inteiro: boolean
          p_fuso: string
          p_grupo: string
          p_hora_fim: string
          p_hora_inicio: string
          p_lembrete_minutos: number
          p_link_reuniao: string
          p_local: string
          p_participantes: string[]
          p_titulo: string
          p_todos: boolean
        }
        Returns: number
      }
      get_effective_empresa_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_effective_setor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_empresa_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_setor_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_company_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_group_admin: {
        Args: { _email: string; _group_id: string }
        Returns: boolean
      }
      is_group_member: {
        Args: { _email: string; _group_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      redeem_invite: { Args: { _code: string }; Returns: Json }
      set_user_role: {
        Args: {
          new_role: Database["public"]["Enums"]["app_role"]
          target_user_id: string
        }
        Returns: Json
      }
      validate_invite_code: {
        Args: { _code: string; _email: string }
        Returns: Json
      }
    }
    Enums: {
      access_mode: "all" | "specific"
      app_role: "admin" | "user" | "company_admin"
      profile_status: "pending" | "approved" | "denied"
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
      access_mode: ["all", "specific"],
      app_role: ["admin", "user", "company_admin"],
      profile_status: ["pending", "approved", "denied"],
    },
  },
} as const
