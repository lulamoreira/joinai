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
          gif_preview: string | null
          gif_url: string | null
          group_id: string | null
          id: string
          reactions: Json
          reply_preview: string | null
          reply_to: string | null
        }
        Insert: {
          channel?: string | null
          content?: string | null
          created_at?: string
          criado_por: string
          dm_from?: string | null
          dm_to?: string | null
          edited?: boolean
          edited_at?: string | null
          gif_preview?: string | null
          gif_url?: string | null
          group_id?: string | null
          id?: string
          reactions?: Json
          reply_preview?: string | null
          reply_to?: string | null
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
          gif_preview?: string | null
          gif_url?: string | null
          group_id?: string | null
          id?: string
          reactions?: Json
          reply_preview?: string | null
          reply_to?: string | null
        }
        Relationships: [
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
        ]
      }
      compromisso_presencas: {
        Row: {
          compromisso_id: string
          confirmado: boolean
          confirmed_at: string | null
          created_at: string
          id: string
          updated_at: string
          user_email: string
        }
        Insert: {
          compromisso_id: string
          confirmado?: boolean
          confirmed_at?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_email: string
        }
        Update: {
          compromisso_id?: string
          confirmado?: boolean
          confirmed_at?: string | null
          created_at?: string
          id?: string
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
          id: string
          participantes: string[]
          recorrencia: Json | null
          recorrencia_grupo: string | null
          titulo: string
          todos: boolean
        }
        Insert: {
          created_at?: string
          criado_por: string
          data_hora: string
          data_hora_fim?: string | null
          descricao?: string | null
          dia_inteiro?: boolean
          id?: string
          participantes?: string[]
          recorrencia?: Json | null
          recorrencia_grupo?: string | null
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
          id?: string
          participantes?: string[]
          recorrencia?: Json | null
          recorrencia_grupo?: string | null
          titulo?: string
          todos?: boolean
        }
        Relationships: []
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
          fixado: boolean
          id: string
          titulo: string
        }
        Insert: {
          conteudo: string
          created_at?: string
          criado_por: string
          fixado?: boolean
          id?: string
          titulo: string
        }
        Update: {
          conteudo?: string
          created_at?: string
          criado_por?: string
          fixado?: boolean
          id?: string
          titulo?: string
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
          expires_at: string
          id: string
          max_uses: number
          mostrar_agenda: boolean
          mostrar_links: boolean
          mostrar_mural: boolean
          revoked_at: string | null
          uses_count: number
        }
        Insert: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          app_ids?: string[]
          calendar_mode?: string
          code: string
          created_at?: string
          created_by: string
          email?: string | null
          expires_at: string
          id?: string
          max_uses?: number
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          revoked_at?: string | null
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
          expires_at?: string
          id?: string
          max_uses?: number
          mostrar_agenda?: boolean
          mostrar_links?: boolean
          mostrar_mural?: boolean
          revoked_at?: string | null
          uses_count?: number
        }
        Relationships: []
      }
      links_rapidos: {
        Row: {
          categoria: string
          created_at: string
          icone_emoji: string
          id: string
          nome: string
          sort_order: number
          url: string
        }
        Insert: {
          categoria: string
          created_at?: string
          icone_emoji?: string
          id?: string
          nome: string
          sort_order?: number
          url: string
        }
        Update: {
          categoria?: string
          created_at?: string
          icone_emoji?: string
          id?: string
          nome?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      notificacao_config: {
        Row: {
          dias_antecedencia: number
          user_email: string
        }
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
          icone_emoji: string
          id: string
          nome: string
          sort_order: number
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          categoria?: string
          created_at?: string
          descricao?: string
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
          status: Database["public"]["Enums"]["profile_status"]
          status_updated_at: string
          updated_at: string
          user_id: string
          user_status: string
        }
        Insert: {
          access_mode?: Database["public"]["Enums"]["access_mode"]
          calendar_mode?: string
          company?: string | null
          created_at?: string
          data_nascimento?: string | null
          email: string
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
          status?: Database["public"]["Enums"]["profile_status"]
          status_updated_at?: string
          updated_at?: string
          user_id?: string
          user_status?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_group_admin: {
        Args: { _email: string; _group_id: string }
        Returns: boolean
      }
      is_group_member: {
        Args: { _email: string; _group_id: string }
        Returns: boolean
      }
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
  public: {
    Enums: {
      access_mode: ["all", "specific"],
      app_role: ["admin", "user", "company_admin"],
      profile_status: ["pending", "approved", "denied"],
    },
  },
} as const
