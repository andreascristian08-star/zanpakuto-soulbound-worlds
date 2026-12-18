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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      char_rolls: {
        Row: {
          created_at: string
          dice: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dice: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          dice?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      mp_characters: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
          version: number
          world_id: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          updated_at?: string
          user_id: string
          version?: number
          world_id: string
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          version?: number
          world_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mp_characters_world_id_fkey"
            columns: ["world_id"]
            isOneToOne: false
            referencedRelation: "mp_worlds"
            referencedColumns: ["id"]
          },
        ]
      }
      mp_join_attempts: {
        Row: {
          at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          user_id: string
        }
        Update: {
          at?: string
          user_id?: string
        }
        Relationships: []
      }
      mp_members: {
        Row: {
          display_name: string
          joined_at: string
          last_seen: string
          role: string
          user_id: string
          world_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          joined_at?: string
          last_seen?: string
          role: string
          user_id: string
          world_id: string
        }
        Update: {
          display_name?: string
          joined_at?: string
          last_seen?: string
          role?: string
          user_id?: string
          world_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mp_members_world_id_fkey"
            columns: ["world_id"]
            isOneToOne: false
            referencedRelation: "mp_worlds"
            referencedColumns: ["id"]
          },
        ]
      }
      mp_worlds: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          day: number
          host_seen: string | null
          host_session: string | null
          id: string
          join_code: string
          max_players: number
          name: string
          owner_id: string
          updated_at: string
          version: number
          wielder: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          day?: number
          host_seen?: string | null
          host_session?: string | null
          id?: string
          join_code: string
          max_players?: number
          name: string
          owner_id: string
          updated_at?: string
          version?: number
          wielder: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          day?: number
          host_seen?: string | null
          host_session?: string | null
          id?: string
          join_code?: string
          max_players?: number
          name?: string
          owner_id?: string
          updated_at?: string
          version?: number
          wielder?: string
        }
        Relationships: []
      }
      worlds: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          day: number
          id: string
          updated_at: string
          user_id: string
          wielder: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          day?: number
          id?: string
          updated_at?: string
          user_id?: string
          wielder: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          day?: number
          id?: string
          updated_at?: string
          user_id?: string
          wielder?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      char_roll_peek: { Args: Record<PropertyKey, never>; Returns: Json }
      char_roll_use: { Args: Record<PropertyKey, never>; Returns: Json }
      mp_claim_host: {
        Args: { p_force?: boolean; p_session: string; p_world: string }
        Returns: number
      }
      mp_clean_name: { Args: { p_name: string }; Returns: string }
      mp_create_world: {
        Args: {
          p_data: Json
          p_day: number
          p_display_name: string
          p_max_players?: number
          p_name: string
          p_wielder: string
        }
        Returns: {
          join_code: string
          world_id: string
        }[]
      }
      mp_host_heartbeat: {
        Args: { p_session: string; p_world: string }
        Returns: boolean
      }
      mp_is_member: { Args: { p_world: string }; Returns: boolean }
      mp_join_world: {
        Args: { p_code: string; p_display_name: string }
        Returns: string
      }
      mp_leave_world: { Args: { p_world: string }; Returns: undefined }
      mp_new_code: { Args: Record<PropertyKey, never>; Returns: string }
      mp_release_host: {
        Args: { p_session: string; p_world: string }
        Returns: undefined
      }
      mp_save_character: {
        Args: { p_data: Json; p_expected: number; p_world: string }
        Returns: number
      }
      mp_save_world: {
        Args: {
          p_data: Json
          p_day: number
          p_expected: number
          p_session: string
          p_world: string
        }
        Returns: number
      }
      mp_topic_ok: { Args: { p_topic: string }; Returns: boolean }
      mp_update_settings: {
        Args: { p_max_players: number; p_new_code: boolean; p_world: string }
        Returns: string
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
    Enums: {},
  },
} as const
