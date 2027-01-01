export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          allow_dev_top_up: boolean;
          cash_enabled: boolean;
          commission_percent: number;
          enforce_policy_acceptance: boolean;
          id: boolean;
          show_test_otp: boolean;
          support_whatsapp: string | null;
          top_up_max: number;
          top_up_min: number;
          updated_at: string;
          withdraw_min: number;
        };
        ComputedFields: never;
        Insert: {
          allow_dev_top_up?: boolean;
          cash_enabled?: boolean;
          commission_percent?: number;
          enforce_policy_acceptance?: boolean;
          id?: boolean;
          show_test_otp?: boolean;
          support_whatsapp?: string | null;
          top_up_max?: number;
          top_up_min?: number;
          updated_at?: string;
          withdraw_min?: number;
        };
        Update: {
          allow_dev_top_up?: boolean;
          cash_enabled?: boolean;
          commission_percent?: number;
          enforce_policy_acceptance?: boolean;
          id?: boolean;
          show_test_otp?: boolean;
          support_whatsapp?: string | null;
          top_up_max?: number;
          top_up_min?: number;
          updated_at?: string;
          withdraw_min?: number;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_name: string | null;
          created_at: string;
          details: NonNullable<Json>;
          id: number;
          label: string | null;
          subject_id: string | null;
          subject_name: string | null;
          target: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_name?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          label?: string | null;
          subject_id?: string | null;
          subject_name?: string | null;
          target: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_name?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          label?: string | null;
          subject_id?: string | null;
          subject_name?: string | null;
          target?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bids: {
        Row: {
          amount: number;
          created_at: string;
          delivery_hours: number;
          helper_id: string;
          id: string;
          message: string;
          status: Database["public"]["Enums"]["bid_status"];
          task_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          delivery_hours: number;
          helper_id: string;
          id?: string;
          message?: string;
          status?: Database["public"]["Enums"]["bid_status"];
          task_id: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          delivery_hours?: number;
          helper_id?: string;
          id?: string;
          message?: string;
          status?: Database["public"]["Enums"]["bid_status"];
          task_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bids_helper_id_fkey";
            columns: ["helper_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bids_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          active: boolean;
          color: string;
          icon: string;
          icon_png: string | null;
          id: string;
          name_bn: string;
          name_en: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          color: string;
          icon?: string;
          icon_png?: string | null;
          id: string;
          name_bn: string;
          name_en: string;
          sort_order?: number;
        };
        Update: {
          active?: boolean;
          color?: string;
          icon?: string;
          icon_png?: string | null;
          id?: string;
          name_bn?: string;
          name_en?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          media_path: string | null;
          media_type: string | null;
          sender_id: string;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          id?: string;
          media_path?: string | null;
          media_type?: string | null;
          sender_id: string;
          task_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          media_path?: string | null;
          media_type?: string | null;
          sender_id?: string;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chat_messages_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "task_chats";
            referencedColumns: ["task_id"];
          },
        ];
      };
      device_tokens: {
        Row: {
          created_at: string;
          last_seen_at: string;
          platform: string;
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          last_seen_at?: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          last_seen_at?: string;
          platform?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "device_tokens_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      disputes: {
        Row: {
          admin_note: string | null;
          created_at: string;
          evidence: string[];
          id: string;
          opened_by: string;
          reason: string;
          resolved_at: string | null;
          resolved_by: string | null;
          response: string | null;
          response_evidence: string[];
          status: Database["public"]["Enums"]["dispute_status"];
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_note?: string | null;
          created_at?: string;
          evidence?: string[];
          id?: string;
          opened_by: string;
          reason: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          response?: string | null;
          response_evidence?: string[];
          status?: Database["public"]["Enums"]["dispute_status"];
          task_id: string;
        };
        Update: {
          admin_note?: string | null;
          created_at?: string;
          evidence?: string[];
          id?: string;
          opened_by?: string;
          reason?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          response?: string | null;
          response_evidence?: string[];
          status?: Database["public"]["Enums"]["dispute_status"];
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "disputes_opened_by_fkey";
            columns: ["opened_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "disputes_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "disputes_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      geocode_cache: {
        Row: {
          created_at: string;
          key: string;
          result: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          key: string;
          result: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          key?: string;
          result?: NonNullable<Json>;
        };
        Relationships: [];
      };
      geocode_throttle: {
        Row: {
          id: boolean;
          next_at: string;
        };
        ComputedFields: never;
        Insert: {
          id?: boolean;
          next_at?: string;
        };
        Update: {
          id?: boolean;
          next_at?: string;
        };
        Relationships: [];
      };
      identity_verifications: {
        Row: {
          created_at: string;
          id: string;
          id_back_path: string | null;
          id_front_path: string;
          reject_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_path: string;
          status: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          id_back_path?: string | null;
          id_front_path: string;
          reject_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_path: string;
          status?: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          id_back_path?: string | null;
          id_front_path?: string;
          reject_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_path?: string;
          status?: Database["public"]["Enums"]["verification_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "identity_verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "identity_verifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      live_locations: {
        Row: {
          accuracy: number | null;
          lat: number;
          lng: number;
          task_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          accuracy?: number | null;
          lat: number;
          lng: number;
          task_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          accuracy?: number | null;
          lat?: number;
          lng?: number;
          task_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "live_locations_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "live_locations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          push_sent_at: string | null;
          read: boolean;
          task_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          push_sent_at?: string | null;
          read?: boolean;
          task_id?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind?: Database["public"]["Enums"]["notification_kind"];
          push_sent_at?: string | null;
          read?: boolean;
          task_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_methods: {
        Row: {
          account: string;
          bank_name: string | null;
          branch: string | null;
          created_at: string;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified: boolean;
        };
        ComputedFields: never;
        Insert: {
          account: string;
          bank_name?: string | null;
          branch?: string | null;
          created_at?: string;
          holder_name?: string | null;
          id?: string;
          is_default?: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified?: boolean;
        };
        Update: {
          account?: string;
          bank_name?: string | null;
          branch?: string | null;
          created_at?: string;
          holder_name?: string | null;
          id?: string;
          is_default?: boolean;
          kind?: Database["public"]["Enums"]["payment_method_kind"];
          user_id?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "payment_methods_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      places: {
        Row: {
          area: string | null;
          district: string;
          id: number;
          lat: number;
          lng: number;
        };
        ComputedFields: never;
        Insert: {
          area?: string | null;
          district: string;
          id?: never;
          lat: number;
          lng: number;
        };
        Update: {
          area?: string | null;
          district?: string;
          id?: never;
          lat?: number;
          lng?: number;
        };
        Relationships: [];
      };
      platform_earnings: {
        Row: {
          commission: number;
          created_at: string;
          gross: number;
          id: number;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          commission: number;
          created_at?: string;
          gross: number;
          id?: never;
          task_id: string;
        };
        Update: {
          commission?: number;
          created_at?: string;
          gross?: number;
          id?: never;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "platform_earnings_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      policy_acceptances: {
        Row: {
          accepted_at: string;
          context: string;
          id: string;
          language: string;
          user_agent: string | null;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          context: string;
          id?: string;
          language: string;
          user_agent?: string | null;
          user_id: string;
          version: number;
        };
        Update: {
          accepted_at?: string;
          context?: string;
          id?: string;
          language?: string;
          user_agent?: string | null;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "policy_acceptances_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "policy_acceptances_version_fkey";
            columns: ["version"];
            isOneToOne: false;
            referencedRelation: "policy_versions";
            referencedColumns: ["version"];
          },
        ];
      };
      policy_versions: {
        Row: {
          documents: Json;
          note: string | null;
          published_at: string;
          published_by: string | null;
          requires_acceptance: boolean;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          documents: Json;
          note?: string | null;
          published_at?: string;
          published_by?: string | null;
          requires_acceptance?: boolean;
          version: number;
        };
        Update: {
          documents?: Json;
          note?: string | null;
          published_at?: string;
          published_by?: string | null;
          requires_acceptance?: boolean;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "policy_versions_published_by_fkey";
            columns: ["published_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_private: {
        Row: {
          address: string | null;
          deleted_at: string | null;
          email: string | null;
          id: string;
          is_admin: boolean;
          is_staff: boolean;
          permissions: string[];
          phone: string | null;
          service_area: string | null;
          signed_up_at: string | null;
          suspended_at: string | null;
          suspended_reason: string | null;
          updated_at: string;
          withdraw_blocked: boolean;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          deleted_at?: string | null;
          email?: string | null;
          id: string;
          is_admin?: boolean;
          is_staff?: boolean;
          permissions?: string[];
          phone?: string | null;
          service_area?: string | null;
          signed_up_at?: string | null;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          updated_at?: string;
          withdraw_blocked?: boolean;
        };
        Update: {
          address?: string | null;
          deleted_at?: string | null;
          email?: string | null;
          id?: string;
          is_admin?: boolean;
          is_staff?: boolean;
          permissions?: string[];
          phone?: string | null;
          service_area?: string | null;
          signed_up_at?: string | null;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          updated_at?: string;
          withdraw_blocked?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "profile_private_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          about_me: string | null;
          active_mode: Database["public"]["Enums"]["active_profile_mode"];
          completed_jobs: number;
          created_at: string;
          deleted: boolean;
          full_name: string;
          helper_rating: number | null;
          helper_reviews_count: number;
          id: string;
          photo_path: string | null;
          rating: number | null;
          reviews_count: number;
          role: Database["public"]["Enums"]["user_role"];
          seeker_rating: number | null;
          seeker_reviews_count: number;
          service_area: string | null;
          service_categories: string[];
          skills: string[];
          updated_at: string;
          username: string | null;
          verified: boolean;
          verified_at: string | null;
          work_experience: string | null;
        };
        ComputedFields: never;
        Insert: {
          about_me?: string | null;
          active_mode?: Database["public"]["Enums"]["active_profile_mode"];
          completed_jobs?: number;
          created_at?: string;
          deleted?: boolean;
          full_name: string;
          helper_rating?: number | null;
          helper_reviews_count?: number;
          id: string;
          photo_path?: string | null;
          rating?: number | null;
          reviews_count?: number;
          role?: Database["public"]["Enums"]["user_role"];
          seeker_rating?: number | null;
          seeker_reviews_count?: number;
          service_area?: string | null;
          service_categories?: string[];
          skills?: string[];
          updated_at?: string;
          username?: string | null;
          verified?: boolean;
          verified_at?: string | null;
          work_experience?: string | null;
        };
        Update: {
          about_me?: string | null;
          active_mode?: Database["public"]["Enums"]["active_profile_mode"];
          completed_jobs?: number;
          created_at?: string;
          deleted?: boolean;
          full_name?: string;
          helper_rating?: number | null;
          helper_reviews_count?: number;
          id?: string;
          photo_path?: string | null;
          rating?: number | null;
          reviews_count?: number;
          role?: Database["public"]["Enums"]["user_role"];
          seeker_rating?: number | null;
          seeker_reviews_count?: number;
          service_area?: string | null;
          service_categories?: string[];
          skills?: string[];
          updated_at?: string;
          username?: string | null;
          verified?: boolean;
          verified_at?: string | null;
          work_experience?: string | null;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          comment: string;
          created_at: string;
          id: string;
          rating: number;
          reviewee_id: string;
          reviewee_role: Database["public"]["Enums"]["active_profile_mode"];
          reviewer_id: string;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string;
          created_at?: string;
          id?: string;
          rating: number;
          reviewee_id: string;
          reviewee_role: Database["public"]["Enums"]["active_profile_mode"];
          reviewer_id: string;
          task_id: string;
        };
        Update: {
          comment?: string;
          created_at?: string;
          id?: string;
          rating?: number;
          reviewee_id?: string;
          reviewee_role?: Database["public"]["Enums"]["active_profile_mode"];
          reviewer_id?: string;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_reviewee_id_fkey";
            columns: ["reviewee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      support_conversations: {
        Row: {
          assigned_to: string | null;
          created_at: string;
          id: string;
          last_message: string | null;
          last_message_at: string;
          staff_unread: number;
          status: Database["public"]["Enums"]["support_status"];
          user_id: string;
          user_unread: number;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          created_at?: string;
          id?: string;
          last_message?: string | null;
          last_message_at?: string;
          staff_unread?: number;
          status?: Database["public"]["Enums"]["support_status"];
          user_id: string;
          user_unread?: number;
        };
        Update: {
          assigned_to?: string | null;
          created_at?: string;
          id?: string;
          last_message?: string | null;
          last_message_at?: string;
          staff_unread?: number;
          status?: Database["public"]["Enums"]["support_status"];
          user_id?: string;
          user_unread?: number;
        };
        Relationships: [
          {
            foreignKeyName: "support_conversations_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "support_conversations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      support_messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          from_staff: boolean;
          id: number;
          sender_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          from_staff: boolean;
          id?: never;
          sender_id?: string | null;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          from_staff?: boolean;
          id?: never;
          sender_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "support_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "support_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "support_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      task_chats: {
        Row: {
          created_at: string;
          helper_id: string;
          helper_unread: number;
          last_message: string | null;
          last_message_at: string | null;
          poster_id: string;
          poster_unread: number;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          helper_id: string;
          helper_unread?: number;
          last_message?: string | null;
          last_message_at?: string | null;
          poster_id: string;
          poster_unread?: number;
          task_id: string;
        };
        Update: {
          created_at?: string;
          helper_id?: string;
          helper_unread?: number;
          last_message?: string | null;
          last_message_at?: string | null;
          poster_id?: string;
          poster_unread?: number;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_chats_helper_id_fkey";
            columns: ["helper_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "task_chats_poster_id_fkey";
            columns: ["poster_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "task_chats_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      task_locations: {
        Row: {
          address: string | null;
          lat: number | null;
          lng: number | null;
          task_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          lat?: number | null;
          lng?: number | null;
          task_id: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          lat?: number | null;
          lng?: number | null;
          task_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_locations_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
          distance_km: number | null;
        };
        ComputedFields: "distance_km";
        Insert: {
          accepted_bid_id?: string | null;
          agreed_amount?: number | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          area?: string | null;
          bids_count?: number;
          budget: number;
          category_id: string;
          created_at?: string;
          description: string;
          disputed?: boolean;
          district: string;
          helper_id?: string | null;
          helper_reviewed?: boolean;
          id?: string;
          payment_type?: Database["public"]["Enums"]["payment_type"];
          photos?: string[];
          poster_id: string;
          poster_reviewed?: boolean;
          show_area?: boolean;
          status?: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at?: string;
          work_done?: boolean;
        };
        Update: {
          accepted_bid_id?: string | null;
          agreed_amount?: number | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          area?: string | null;
          bids_count?: number;
          budget?: number;
          category_id?: string;
          created_at?: string;
          description?: string;
          disputed?: boolean;
          district?: string;
          helper_id?: string | null;
          helper_reviewed?: boolean;
          id?: string;
          payment_type?: Database["public"]["Enums"]["payment_type"];
          photos?: string[];
          poster_id?: string;
          poster_reviewed?: boolean;
          show_area?: boolean;
          status?: Database["public"]["Enums"]["task_status"];
          title?: string;
          updated_at?: string;
          work_done?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_accepted_bid_fk";
            columns: ["accepted_bid_id"];
            isOneToOne: false;
            referencedRelation: "bids";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_helper_id_fkey";
            columns: ["helper_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_poster_id_fkey";
            columns: ["poster_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_locations: {
        Row: {
          accuracy: number | null;
          lat: number | null;
          lng: number | null;
          paused: boolean;
          sharing: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          accuracy?: number | null;
          lat?: number | null;
          lng?: number | null;
          paused?: boolean;
          sharing?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          accuracy?: number | null;
          lat?: number | null;
          lng?: number | null;
          paused?: boolean;
          sharing?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_locations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      wallet_transactions: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["transaction_kind"];
          note: string | null;
          task_id: string | null;
          task_title: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["transaction_kind"];
          note?: string | null;
          task_id?: string | null;
          task_title?: string | null;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["transaction_kind"];
          note?: string | null;
          task_id?: string | null;
          task_title?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wallet_transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      wallets: {
        Row: {
          balance: number;
          locked: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          balance?: number;
          locked?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          balance?: number;
          locked?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      withdrawals: {
        Row: {
          account: string;
          admin_note: string | null;
          amount: number;
          created_at: string;
          id: string;
          method: Database["public"]["Enums"]["payout_method"];
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["withdrawal_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account: string;
          admin_note?: string | null;
          amount: number;
          created_at?: string;
          id?: string;
          method: Database["public"]["Enums"]["payout_method"];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["withdrawal_status"];
          user_id: string;
        };
        Update: {
          account?: string;
          admin_note?: string | null;
          amount?: number;
          created_at?: string;
          id?: string;
          method?: Database["public"]["Enums"]["payout_method"];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["withdrawal_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "withdrawals_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "withdrawals_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      _all_permissions: { Args: Record<PropertyKey, never>; Returns: string[] };
      _can_bid: { Args: { p_user_id: string }; Returns: boolean };
      _can_post_tasks: { Args: { p_user_id: string }; Returns: boolean };
      _can_view_evidence: { Args: { p_path: string }; Returns: boolean };
      _delete_account: { Args: { p_user: string }; Returns: undefined };
      _fail: { Args: { code: string }; Returns: undefined };
      _geocode_slot: { Args: Record<PropertyKey, never>; Returns: boolean };
      _has_bid_on: { Args: { p_task_id: string }; Returns: boolean };
      _has_contact_info: { Args: { t: string }; Returns: boolean };
      _km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number };
        Returns: number;
      };
      _me: { Args: Record<PropertyKey, never>; Returns: string };
      _notify: {
        Args: {
          p_data: Json;
          p_kind: Database["public"]["Enums"]["notification_kind"];
          p_task?: string;
          p_user: string;
        };
        Returns: undefined;
      };
      _record: {
        Args: {
          p_amount: number;
          p_kind: Database["public"]["Enums"]["transaction_kind"];
          p_note?: string;
          p_task?: string;
          p_title?: string;
          p_user: string;
        };
        Returns: undefined;
      };
      _require: { Args: { p_permission: string }; Returns: string };
      _require_admin: { Args: Record<PropertyKey, never>; Returns: string };
      _require_policy: { Args: { p_user_id: string }; Returns: undefined };
      _require_profile_location: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      _search_text: { Args: { p: string }; Returns: string };
      _sync_role_ratings: { Args: { p_user: string }; Returns: undefined };
      accept_bid: {
        Args: { p_bid_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      accept_policies: {
        Args: { p_context?: string; p_language: string; p_version: number };
        Returns: {
          accepted_at: string;
          context: string;
          id: string;
          language: string;
          user_agent: string | null;
          user_id: string;
          version: number;
        };
        SetofOptions: {
          from: "*";
          to: "policy_acceptances";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      add_bkash: {
        Args: { p_code: string; p_phone: string };
        Returns: {
          account: string;
          bank_name: string | null;
          branch: string | null;
          created_at: string;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "payment_methods";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      add_card: {
        Args: {
          p_bank_name: string;
          p_brand: string;
          p_holder_name: string;
          p_last4: string;
        };
        Returns: {
          account: string;
          bank_name: string | null;
          branch: string | null;
          created_at: string;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "payment_methods";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      add_payment_method: {
        Args: {
          p_account: string;
          p_bank_name?: string;
          p_branch?: string;
          p_holder_name?: string;
          p_kind: Database["public"]["Enums"]["payment_method_kind"];
        };
        Returns: {
          account: string;
          bank_name: string | null;
          branch: string | null;
          created_at: string;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "payment_methods";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      add_wallet: {
        Args: {
          p_code: string;
          p_kind: Database["public"]["Enums"]["payment_method_kind"];
          p_phone: string;
        };
        Returns: {
          account: string;
          bank_name: string | null;
          branch: string | null;
          created_at: string;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          kind: Database["public"]["Enums"]["payment_method_kind"];
          user_id: string;
          verified: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "payment_methods";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_block_withdrawals: {
        Args: { p_blocked: boolean; p_user_id: string };
        Returns: undefined;
      };
      admin_cancel_task: {
        Args: { p_reason?: string; p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_complete_withdrawal: {
        Args: { p_id: string; p_reference?: string };
        Returns: {
          account: string;
          admin_note: string | null;
          amount: number;
          created_at: string;
          id: string;
          method: Database["public"]["Enums"]["payout_method"];
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["withdrawal_status"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "withdrawals";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_decide_withdrawal: {
        Args: { p_approve: boolean; p_id: string; p_note?: string };
        Returns: {
          account: string;
          admin_note: string | null;
          amount: number;
          created_at: string;
          id: string;
          method: Database["public"]["Enums"]["payout_method"];
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["withdrawal_status"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "withdrawals";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_delete_category: {
        Args: { p_id: string; p_move_to?: string };
        Returns: undefined;
      };
      admin_delete_user: { Args: { p_user_id: string }; Returns: undefined };
      admin_set_roles: {
        Args: {
          p_is_admin: boolean;
          p_is_staff: boolean;
          p_permissions?: string[];
          p_user_id: string;
        };
        Returns: undefined;
      };
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_suspend_user: {
        Args: { p_reason?: string; p_suspend: boolean; p_user_id: string };
        Returns: undefined;
      };
      admin_verify_payment_method: {
        Args: { p_id: string; p_verified: boolean };
        Returns: undefined;
      };
      bid_locations: {
        Args: { p_task_id: string };
        Returns: {
          area: string;
          bid_id: string;
          distance_km: number;
          district: string;
        }[];
      };
      can: { Args: { p_permission: string }; Returns: boolean };
      cancel_task: {
        Args: { p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      category_task_count: { Args: { p_id: string }; Returns: number };
      check_sign_up: {
        Args: { p_phone: string; p_username?: string };
        Returns: Json;
      };
      claim_sms: {
        Args: { p_id: number };
        Returns: {
          otp: string;
          phone: string;
        }[];
      };
      complete_sign_up: {
        Args: {
          p_full_name: string;
          p_role: Database["public"]["Enums"]["user_role"];
          p_username?: string;
        };
        Returns: {
          about_me: string | null;
          active_mode: Database["public"]["Enums"]["active_profile_mode"];
          completed_jobs: number;
          created_at: string;
          deleted: boolean;
          full_name: string;
          helper_rating: number | null;
          helper_reviews_count: number;
          id: string;
          photo_path: string | null;
          rating: number | null;
          reviews_count: number;
          role: Database["public"]["Enums"]["user_role"];
          seeker_rating: number | null;
          seeker_reviews_count: number;
          service_area: string | null;
          service_categories: string[];
          skills: string[];
          updated_at: string;
          username: string | null;
          verified: boolean;
          verified_at: string | null;
          work_experience: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      delete_my_location: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      dev_top_up: {
        Args: { p_amount: number };
        Returns: {
          balance: number;
          locked: number;
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "wallets";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      distance_km: {
        Args: {
          t: Omit<
            Database["public"]["Tables"]["tasks"]["Row"],
            Database["public"]["Tables"]["tasks"]["ComputedFields"]
          >;
        };
        Returns: number;
      };
      finish_sms: {
        Args: { p_error?: string; p_id: number; p_ok: boolean };
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_suspended: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      mark_chat_read: { Args: { p_task_id: string }; Returns: undefined };
      mark_done: {
        Args: { p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mark_support_read: {
        Args: { p_conversation_id?: string };
        Returns: undefined;
      };
      open_dispute: {
        Args: { p_evidence?: string[]; p_reason: string; p_task_id: string };
        Returns: {
          admin_note: string | null;
          created_at: string;
          evidence: string[];
          id: string;
          opened_by: string;
          reason: string;
          resolved_at: string | null;
          resolved_by: string | null;
          response: string | null;
          response_evidence: string[];
          status: Database["public"]["Enums"]["dispute_status"];
          task_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "disputes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      phone_for_username: { Args: { p_username: string }; Returns: Json };
      place_bid: {
        Args: {
          p_amount: number;
          p_delivery_hours: number;
          p_message?: string;
          p_task_id: string;
        };
        Returns: {
          amount: number;
          created_at: string;
          delivery_hours: number;
          helper_id: string;
          id: string;
          message: string;
          status: Database["public"]["Enums"]["bid_status"];
          task_id: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "bids";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      publish_policy: {
        Args: {
          p_base_version: number;
          p_changes: Json;
          p_note?: string;
          p_requires_acceptance: boolean;
        };
        Returns: number;
      };
      record_username_failure: {
        Args: { p_username: string };
        Returns: undefined;
      };
      register_device: {
        Args: { p_platform?: string; p_token: string };
        Returns: undefined;
      };
      release_payment: {
        Args: { p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      remove_payment_method: {
        Args: { p_method_id: string };
        Returns: undefined;
      };
      reply_support: {
        Args: { p_body: string; p_conversation_id: string };
        Returns: {
          body: string;
          conversation_id: string;
          created_at: string;
          from_staff: boolean;
          id: number;
          sender_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "support_messages";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_bkash_code: { Args: { p_phone: string }; Returns: undefined };
      request_wallet_code: {
        Args: {
          p_kind: Database["public"]["Enums"]["payment_method_kind"];
          p_phone: string;
        };
        Returns: undefined;
      };
      request_withdrawal: {
        Args: {
          p_account: string;
          p_amount: number;
          p_method: Database["public"]["Enums"]["payout_method"];
        };
        Returns: {
          account: string;
          admin_note: string | null;
          amount: number;
          created_at: string;
          id: string;
          method: Database["public"]["Enums"]["payout_method"];
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["withdrawal_status"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "withdrawals";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      resolve_dispute: {
        Args: {
          p_decision: Database["public"]["Enums"]["dispute_status"];
          p_dispute_id: string;
          p_note?: string;
        };
        Returns: {
          admin_note: string | null;
          created_at: string;
          evidence: string[];
          id: string;
          opened_by: string;
          reason: string;
          resolved_at: string | null;
          resolved_by: string | null;
          response: string | null;
          response_evidence: string[];
          status: Database["public"]["Enums"]["dispute_status"];
          task_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "disputes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      respond_dispute: {
        Args: {
          p_dispute_id: string;
          p_evidence?: string[];
          p_response: string;
        };
        Returns: {
          admin_note: string | null;
          created_at: string;
          evidence: string[];
          id: string;
          opened_by: string;
          reason: string;
          resolved_at: string | null;
          resolved_by: string | null;
          response: string | null;
          response_evidence: string[];
          status: Database["public"]["Enums"]["dispute_status"];
          task_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "disputes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      review_identity_verification: {
        Args: { p_approve: boolean; p_id: string; p_reason?: string };
        Returns: {
          created_at: string;
          id: string;
          id_back_path: string | null;
          id_front_path: string;
          reject_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_path: string;
          status: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "identity_verifications";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_my_location: {
        Args: {
          p_accuracy?: number;
          p_lat: number;
          p_lng: number;
          p_resume?: boolean;
        };
        Returns: {
          accuracy: number | null;
          lat: number | null;
          lng: number | null;
          paused: boolean;
          sharing: boolean;
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "user_locations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      search_tasks: {
        Args: { p_mine?: boolean; p_query: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
          distance_km: number | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      send_chat_message: {
        Args: {
          p_body?: string;
          p_media_path?: string;
          p_media_type?: string;
          p_task_id: string;
        };
        Returns: {
          body: string;
          created_at: string;
          id: string;
          media_path: string | null;
          media_type: string | null;
          sender_id: string;
          task_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "chat_messages";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      send_support_message: {
        Args: { p_body: string };
        Returns: {
          body: string;
          conversation_id: string;
          created_at: string;
          from_staff: boolean;
          id: number;
          sender_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "support_messages";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_active_mode: {
        Args: { p_mode: Database["public"]["Enums"]["active_profile_mode"] };
        Returns: {
          about_me: string | null;
          active_mode: Database["public"]["Enums"]["active_profile_mode"];
          completed_jobs: number;
          created_at: string;
          deleted: boolean;
          full_name: string;
          helper_rating: number | null;
          helper_reviews_count: number;
          id: string;
          photo_path: string | null;
          rating: number | null;
          reviews_count: number;
          role: Database["public"]["Enums"]["user_role"];
          seeker_rating: number | null;
          seeker_reviews_count: number;
          service_area: string | null;
          service_categories: string[];
          skills: string[];
          updated_at: string;
          username: string | null;
          verified: boolean;
          verified_at: string | null;
          work_experience: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_default_payment_method: {
        Args: { p_method_id: string };
        Returns: undefined;
      };
      set_location_sharing: { Args: { p_on: boolean }; Returns: undefined };
      set_task_location: {
        Args: {
          p_address?: string;
          p_lat?: number;
          p_lng?: number;
          p_task_id: string;
        };
        Returns: undefined;
      };
      share_live_location: {
        Args: {
          p_accuracy?: number;
          p_lat: number;
          p_lng: number;
          p_task_id: string;
        };
        Returns: undefined;
      };
      start_work: {
        Args: { p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      stop_live_location: { Args: { p_task_id: string }; Returns: undefined };
      submit_identity_verification: {
        Args: {
          p_id_back_path?: string;
          p_id_front_path: string;
          p_selfie_path: string;
        };
        Returns: {
          created_at: string;
          id: string;
          id_back_path: string | null;
          id_front_path: string;
          reject_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_path: string;
          status: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "identity_verifications";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      submit_review: {
        Args: { p_comment?: string; p_rating: number; p_task_id: string };
        Returns: {
          accepted_bid_id: string | null;
          agreed_amount: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          area: string | null;
          bids_count: number;
          budget: number;
          category_id: string;
          created_at: string;
          description: string;
          disputed: boolean;
          district: string;
          helper_id: string | null;
          helper_reviewed: boolean;
          id: string;
          payment_type: Database["public"]["Enums"]["payment_type"];
          photos: string[];
          poster_id: string;
          poster_reviewed: boolean;
          show_area: boolean;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
          work_done: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      support_staff: {
        Args: Record<PropertyKey, never>;
        Returns: {
          full_name: string;
          id: string;
        }[];
      };
      test_otp: { Args: { p_phone: string }; Returns: string };
      unregister_device: { Args: { p_token: string }; Returns: undefined };
      update_bid: {
        Args: {
          p_amount: number;
          p_bid_id: string;
          p_delivery_hours: number;
          p_message?: string;
        };
        Returns: {
          amount: number;
          created_at: string;
          delivery_hours: number;
          helper_id: string;
          id: string;
          message: string;
          status: Database["public"]["Enums"]["bid_status"];
          task_id: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "bids";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_support_conversation: {
        Args: {
          p_assigned_to?: string;
          p_conversation_id: string;
          p_status: Database["public"]["Enums"]["support_status"];
        };
        Returns: {
          assigned_to: string | null;
          created_at: string;
          id: string;
          last_message: string | null;
          last_message_at: string;
          staff_unread: number;
          status: Database["public"]["Enums"]["support_status"];
          user_id: string;
          user_unread: number;
        };
        SetofOptions: {
          from: "*";
          to: "support_conversations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      user_stats: {
        Args: { p_user_id: string };
        Returns: {
          rating: number;
          reviews: number;
          tasks_done: number;
        }[];
      };
      withdraw_bid: { Args: { p_bid_id: string }; Returns: undefined };
    };
    Enums: {
      active_profile_mode: "seeker" | "helper";
      bid_status: "pending" | "accepted" | "rejected" | "withdrawn";
      dispute_status: "open" | "refund_poster" | "pay_helper" | "dismissed";
      notification_kind:
        | "new_bid"
        | "bid_accepted"
        | "payment_released"
        | "top_up"
        | "work_done"
        | "welcome"
        | "dispute_opened"
        | "dispute_resolved"
        | "support_reply"
        | "identity_reviewed"
        | "task_updated"
        | "chat_message"
        | "new_review";
      payment_method_kind: "bkash" | "bank" | "nagad" | "rocket" | "card";
      payment_type: "wallet" | "cash";
      payout_method: "bkash" | "nagad" | "rocket" | "card" | "bank";
      support_status: "open" | "closed";
      task_status: "open" | "assigned" | "in_progress" | "completed" | "cancelled";
      transaction_kind:
        | "top_up"
        | "escrow_hold"
        | "escrow_release"
        | "earning"
        | "withdrawal"
        | "refund";
      user_role: "helper" | "seeker" | "both";
      verification_status: "pending" | "approved" | "rejected";
      withdrawal_status: "pending" | "approved" | "rejected" | "completed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      active_profile_mode: ["seeker", "helper"],
      bid_status: ["pending", "accepted", "rejected", "withdrawn"],
      dispute_status: ["open", "refund_poster", "pay_helper", "dismissed"],
      notification_kind: [
        "new_bid",
        "bid_accepted",
        "payment_released",
        "top_up",
        "work_done",
        "welcome",
        "dispute_opened",
        "dispute_resolved",
        "support_reply",
        "identity_reviewed",
        "task_updated",
        "chat_message",
        "new_review",
      ],
      payment_method_kind: ["bkash", "bank", "nagad", "rocket", "card"],
      payment_type: ["wallet", "cash"],
      payout_method: ["bkash", "nagad", "rocket", "card", "bank"],
      support_status: ["open", "closed"],
      task_status: ["open", "assigned", "in_progress", "completed", "cancelled"],
      transaction_kind: [
        "top_up",
        "escrow_hold",
        "escrow_release",
        "earning",
        "withdrawal",
        "refund",
      ],
      user_role: ["helper", "seeker", "both"],
      verification_status: ["pending", "approved", "rejected"],
      withdrawal_status: ["pending", "approved", "rejected", "completed"],
    },
  },
} as const;
