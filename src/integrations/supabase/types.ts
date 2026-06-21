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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          client_id: string | null
          client_name: string
          created_at: string
          date: string
          deposit_amount_cents: number | null
          deposit_paid: boolean
          id: string
          is_subscription_trim: boolean | null
          notes: string | null
          payment_method: string | null
          payment_status: string
          price: number
          reminder_sent: boolean | null
          service: string
          source: string
          status: Database["public"]["Enums"]["appointment_status"]
          stripe_session_id: string | null
          subscription_id: string | null
          time: string
          updated_at: string
          user_id: string
        }
        Insert: {
          client_id?: string | null
          client_name: string
          created_at?: string
          date: string
          deposit_amount_cents?: number | null
          deposit_paid?: boolean
          id?: string
          is_subscription_trim?: boolean | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          price?: number
          reminder_sent?: boolean | null
          service: string
          source?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          stripe_session_id?: string | null
          subscription_id?: string | null
          time: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string | null
          client_name?: string
          created_at?: string
          date?: string
          deposit_amount_cents?: number | null
          deposit_paid?: boolean
          id?: string
          is_subscription_trim?: boolean | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          price?: number
          reminder_sent?: boolean | null
          service?: string
          source?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          stripe_session_id?: string | null
          subscription_id?: string | null
          time?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "client_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_audit_log: {
        Row: {
          action: string
          appointment_date: string | null
          appointment_id: string | null
          appointment_time: string | null
          client_name: string | null
          created_at: string
          id: string
          notes: string | null
          service: string | null
          user_id: string
        }
        Insert: {
          action: string
          appointment_date?: string | null
          appointment_id?: string | null
          appointment_time?: string | null
          client_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          service?: string | null
          user_id: string
        }
        Update: {
          action?: string
          appointment_date?: string | null
          appointment_id?: string | null
          appointment_time?: string | null
          client_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          service?: string | null
          user_id?: string
        }
        Relationships: []
      }
      client_subscriptions: {
        Row: {
          client_id: string
          created_at: string
          current_period_end: string
          current_period_start: string
          id: string
          status: string
          tier_id: string
          trims_used: number
          updated_at: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          status?: string
          tier_id: string
          trims_used?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          status?: string
          tier_id?: string
          trims_used?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_subscriptions_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          block_reason: string | null
          created_at: string
          email: string | null
          id: string
          is_blocked: boolean
          last_visit_date: string | null
          loyalty_points: number
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
          visit_count: number
        }
        Insert: {
          block_reason?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_blocked?: boolean
          last_visit_date?: string | null
          loyalty_points?: number
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
          visit_count?: number
        }
        Update: {
          block_reason?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_blocked?: boolean
          last_visit_date?: string | null
          loyalty_points?: number
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
          visit_count?: number
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string
          service: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone: string
          service?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          service?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      driver_booking_audit_log: {
        Row: {
          action: string
          booking_id: string
          client_name: string | null
          created_at: string
          driver_name: string | null
          id: string
          new_status: string
          notes: string | null
          old_status: string | null
          service: string | null
          user_id: string
        }
        Insert: {
          action: string
          booking_id: string
          client_name?: string | null
          created_at?: string
          driver_name?: string | null
          id?: string
          new_status: string
          notes?: string | null
          old_status?: string | null
          service?: string | null
          user_id: string
        }
        Update: {
          action?: string
          booking_id?: string
          client_name?: string | null
          created_at?: string
          driver_name?: string | null
          id?: string
          new_status?: string
          notes?: string | null
          old_status?: string | null
          service?: string | null
          user_id?: string
        }
        Relationships: []
      }
      loyalty_redemptions: {
        Row: {
          client_id: string
          id: string
          points_used: number
          redeemed_at: string
          reward_id: string
          user_id: string
        }
        Insert: {
          client_id: string
          id?: string
          points_used: number
          redeemed_at?: string
          reward_id: string
          user_id: string
        }
        Update: {
          client_id?: string
          id?: string
          points_used?: number
          redeemed_at?: string
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_redemptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "loyalty_rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_rewards: {
        Row: {
          created_at: string
          description: string | null
          discount_percent: number
          id: string
          is_active: boolean
          name: string
          points_required: number
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          discount_percent?: number
          id?: string
          is_active?: boolean
          name: string
          points_required?: number
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          discount_percent?: number
          id?: string
          is_active?: boolean
          name?: string
          points_required?: number
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_cents: number
          appointment_id: string | null
          client_email: string | null
          client_name: string | null
          client_phone: string | null
          created_at: string
          currency: string
          environment: string
          id: string
          metadata: Json | null
          payment_type: string
          status: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          updated_at: string
        }
        Insert: {
          amount_cents: number
          appointment_id?: string | null
          client_email?: string | null
          client_name?: string | null
          client_phone?: string | null
          created_at?: string
          currency?: string
          environment?: string
          id?: string
          metadata?: Json | null
          payment_type?: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          appointment_id?: string | null
          client_email?: string | null
          client_name?: string | null
          client_phone?: string | null
          created_at?: string
          currency?: string
          environment?: string
          id?: string
          metadata?: Json | null
          payment_type?: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_config: {
        Row: {
          created_at: string
          id: string
          private_key: string
          public_key: string
          subject: string
        }
        Insert: {
          created_at?: string
          id?: string
          private_key: string
          public_key: string
          subject?: string
        }
        Update: {
          created_at?: string
          id?: string
          private_key?: string
          public_key?: string
          subject?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          client_name: string | null
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          phone: string | null
        }
        Insert: {
          auth: string
          client_name?: string | null
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          phone?: string | null
        }
        Update: {
          auth?: string
          client_name?: string | null
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          phone?: string | null
        }
        Relationships: []
      }
      quick_reply_templates: {
        Row: {
          created_at: string
          id: string
          label: string
          message: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          message: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          message?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recruiting_applications: {
        Row: {
          bio: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string
          experience_years: number
          id: string
          name: string
          notes: string | null
          phone: string
          portfolio: string | null
          portfolio_images: string[]
          reviewed: boolean
          role: string
          specialties: string | null
          status: string
          timezone: string | null
          travel_availability: string | null
          updated_at: string
        }
        Insert: {
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email: string
          experience_years?: number
          id?: string
          name: string
          notes?: string | null
          phone: string
          portfolio?: string | null
          portfolio_images?: string[]
          reviewed?: boolean
          role?: string
          specialties?: string | null
          status?: string
          timezone?: string | null
          travel_availability?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string
          experience_years?: number
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          portfolio?: string | null
          portfolio_images?: string[]
          reviewed?: boolean
          role?: string
          specialties?: string | null
          status?: string
          timezone?: string | null
          travel_availability?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      security_audit_log: {
        Row: {
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: Json | null
          event_type: string
          id: string
          ip_address: string | null
          severity: string
          target_id: string | null
          target_table: string | null
        }
        Insert: {
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          ip_address?: string | null
          severity?: string
          target_id?: string | null
          target_table?: string | null
        }
        Update: {
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          ip_address?: string | null
          severity?: string
          target_id?: string | null
          target_table?: string | null
        }
        Relationships: []
      }
      subscription_tiers: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          price_per_month: number
          trims_per_month: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price_per_month: number
          trims_per_month: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price_per_month?: number
          trims_per_month?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          client_id: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          customer_email: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          tier_name: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          client_id?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_email?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          tier_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancel_at_period_end?: boolean | null
          client_id?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          customer_email?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          tier_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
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
      whatsapp_messages: {
        Row: {
          created_at: string
          direction: string
          id: string
          message: string
          phone_number: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          direction: string
          id?: string
          message: string
          phone_number: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          direction?: string
          id?: string
          message?: string
          phone_number?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_old_appointments: { Args: never; Returns: undefined }
      grant_admin_role: { Args: { target_email: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_owner: { Args: { check_user_id: string }; Returns: boolean }
      list_admin_users: {
        Args: never
        Returns: {
          email: string
          granted_at: string
          user_id: string
        }[]
      }
      log_auth_diagnostic: {
        Args: { _details: Json; _event_type: string }
        Returns: undefined
      }
      revoke_admin_role: { Args: { target_user_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      appointment_status:
        | "pending"
        | "scheduled"
        | "completed"
        | "cancelled"
        | "no_show"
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
      app_role: ["admin", "moderator", "user"],
      appointment_status: [
        "pending",
        "scheduled",
        "completed",
        "cancelled",
        "no_show",
      ],
    },
  },
} as const
