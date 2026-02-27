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
      bids: {
        Row: {
          ai_review_notes: string | null
          ai_review_score: number | null
          bidder_id: string
          created_at: string
          duration_days: number
          id: string
          is_approved: boolean
          message: string | null
          price: number
          project_id: string
          status: Database["public"]["Enums"]["bid_status"]
        }
        Insert: {
          ai_review_notes?: string | null
          ai_review_score?: number | null
          bidder_id: string
          created_at?: string
          duration_days: number
          id?: string
          is_approved?: boolean
          message?: string | null
          price: number
          project_id: string
          status?: Database["public"]["Enums"]["bid_status"]
        }
        Update: {
          ai_review_notes?: string | null
          ai_review_score?: number | null
          bidder_id?: string
          created_at?: string
          duration_days?: number
          id?: string
          is_approved?: boolean
          message?: string | null
          price?: number
          project_id?: string
          status?: Database["public"]["Enums"]["bid_status"]
        }
        Relationships: [
          {
            foreignKeyName: "bids_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      contracts: {
        Row: {
          agreed_duration_days: number
          agreed_price: number
          bid_id: string
          completed_at: string | null
          created_at: string
          employer_id: string
          id: string
          project_id: string
          provider_id: string
          signed_at: string
          status: string
          terms: string | null
        }
        Insert: {
          agreed_duration_days: number
          agreed_price: number
          bid_id: string
          completed_at?: string | null
          created_at?: string
          employer_id: string
          id?: string
          project_id: string
          provider_id: string
          signed_at?: string
          status?: string
          terms?: string | null
        }
        Update: {
          agreed_duration_days?: number
          agreed_price?: number
          bid_id?: string
          completed_at?: string | null
          created_at?: string
          employer_id?: string
          id?: string
          project_id?: string
          provider_id?: string
          signed_at?: string
          status?: string
          terms?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      disputes: {
        Row: {
          admin_notes: string | null
          against_user: string
          contract_id: string | null
          created_at: string
          description: string | null
          filed_by: string
          id: string
          project_id: string
          reason: string
          resolution: string | null
          status: string
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          against_user: string
          contract_id?: string | null
          created_at?: string
          description?: string | null
          filed_by: string
          id?: string
          project_id: string
          reason: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          against_user?: string
          contract_id?: string | null
          created_at?: string
          description?: string | null
          filed_by?: string
          id?: string
          project_id?: string
          reason?: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applicant_id: string
          created_at: string
          id: string
          job_id: string
          message: string | null
          status: string
        }
        Insert: {
          applicant_id: string
          created_at?: string
          id?: string
          job_id: string
          message?: string | null
          status?: string
        }
        Update: {
          applicant_id?: string
          created_at?: string
          id?: string
          job_id?: string
          message?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          category: string
          created_at: string
          description: string | null
          employer_id: string
          id: string
          is_active: boolean
          job_type: string
          location: string | null
          requirements: string | null
          salary_max: number | null
          salary_min: number | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          employer_id: string
          id?: string
          is_active?: boolean
          job_type?: string
          location?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          employer_id?: string
          id?: string
          is_active?: boolean
          job_type?: string
          location?: string | null
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      message_reports: {
        Row: {
          admin_notes: string | null
          created_at: string
          details: string | null
          id: string
          message_id: string | null
          message_type: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          message_id?: string | null
          message_type?: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          message_id?: string | null
          message_type?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          status?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          project_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          project_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          project_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      portfolio_images: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          avg_rating: number | null
          bids_count: number | null
          bio: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          location: string | null
          phone: string | null
          projects_count: number | null
          reviews_count: number | null
          skills: string[] | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          avg_rating?: number | null
          bids_count?: number | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          location?: string | null
          phone?: string | null
          projects_count?: number | null
          reviews_count?: number | null
          skills?: string[] | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          avg_rating?: number | null
          bids_count?: number | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          location?: string | null
          phone?: string | null
          projects_count?: number | null
          reviews_count?: number | null
          skills?: string[] | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      project_media: {
        Row: {
          created_at: string
          id: string
          media_type: string
          project_id: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          media_type?: string
          project_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          media_type?: string
          project_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_media_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          ai_review_notes: string | null
          ai_review_score: number | null
          bids_count: number
          budget: number | null
          category: string
          created_at: string
          description: string | null
          duration_days: number | null
          id: string
          is_approved: boolean
          location: string | null
          owner_id: string
          status: Database["public"]["Enums"]["project_status"]
          title: string
          updated_at: string
        }
        Insert: {
          ai_review_notes?: string | null
          ai_review_score?: number | null
          bids_count?: number
          budget?: number | null
          category: string
          created_at?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_approved?: boolean
          location?: string | null
          owner_id: string
          status?: Database["public"]["Enums"]["project_status"]
          title: string
          updated_at?: string
        }
        Update: {
          ai_review_notes?: string | null
          ai_review_score?: number | null
          bids_count?: number
          budget?: number | null
          category?: string
          created_at?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_approved?: boolean
          location?: string | null
          owner_id?: string
          status?: Database["public"]["Enums"]["project_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          project_id: string
          rating: number
          reviewed_id: string
          reviewer_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          project_id: string
          rating: number
          reviewed_id: string
          reviewer_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          project_id?: string
          rating?: number
          reviewed_id?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          features: Json | null
          id: string
          is_active: boolean
          plan: string
          started_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          plan?: string
          started_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          plan?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_gamification: {
        Row: {
          avg_response_hours: number | null
          badges: string[] | null
          bids_submitted: number
          cancellations_count: number
          created_at: string
          id: string
          level: string
          points: number
          positive_reviews: number
          projects_completed: number
          projects_published: number
          reputation_score: number
          updated_at: string
          user_id: string
        }
        Insert: {
          avg_response_hours?: number | null
          badges?: string[] | null
          bids_submitted?: number
          cancellations_count?: number
          created_at?: string
          id?: string
          level?: string
          points?: number
          positive_reviews?: number
          projects_completed?: number
          projects_published?: number
          reputation_score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_response_hours?: number | null
          badges?: string[] | null
          bids_submitted?: number
          cancellations_count?: number
          created_at?: string
          id?: string
          level?: string
          points?: number
          positive_reviews?: number
          projects_completed?: number
          projects_published?: number
          reputation_score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      profiles_public: {
        Row: {
          avatar_url: string | null
          avg_rating: number | null
          bids_count: number | null
          bio: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          location: string | null
          projects_count: number | null
          reviews_count: number | null
          skills: string[] | null
          status: string | null
          user_id: string | null
        }
        Insert: {
          avatar_url?: string | null
          avg_rating?: number | null
          bids_count?: number | null
          bio?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          location?: string | null
          projects_count?: number | null
          reviews_count?: number | null
          skills?: string[] | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          avg_rating?: number | null
          bids_count?: number | null
          bio?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          location?: string | null
          projects_count?: number | null
          reviews_count?: number | null
          skills?: string[] | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_badges: {
        Args: {
          p_bids_submitted: number
          p_points: number
          p_positive_reviews: number
          p_projects_completed: number
          p_projects_published: number
        }
        Returns: string[]
      }
      calculate_level: { Args: { p_points: number }; Returns: string }
      calculate_reputation: {
        Args: {
          p_avg_rating: number
          p_avg_response_hours: number
          p_cancellations_count: number
          p_projects_completed: number
          p_reviews_count: number
        }
        Returns: number
      }
      get_public_gamification: {
        Args: { p_user_id: string }
        Returns: {
          badges: string[]
          level: string
          points: number
          reputation_score: number
        }[]
      }
      get_public_profile: {
        Args: { p_user_id: string }
        Returns: {
          avatar_url: string
          avg_rating: number
          bids_count: number
          bio: string
          created_at: string
          full_name: string
          id: string
          location: string
          projects_count: number
          reviews_count: number
          skills: string[]
          status: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "employer" | "provider" | "admin"
      bid_status: "pending" | "accepted" | "rejected"
      project_status: "open" | "in_progress" | "completed" | "cancelled"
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
      app_role: ["employer", "provider", "admin"],
      bid_status: ["pending", "accepted", "rejected"],
      project_status: ["open", "in_progress", "completed", "cancelled"],
    },
  },
} as const
