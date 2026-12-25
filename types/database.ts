// Generated with `supabase gen types typescript` (matches the hosted project). Regenerate after schema changes.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      activity_events: {
        Row: {
          area_id: number | null;
          category_id: number;
          happened_at: string;
          id: number;
          mode: Database["public"]["Enums"]["post_mode"];
          people_count: number;
          verb: string;
        };
        ComputedFields: never;
        Insert: {
          area_id?: number | null;
          category_id: number;
          happened_at?: string;
          id?: never;
          mode: Database["public"]["Enums"]["post_mode"];
          people_count: number;
          verb: string;
        };
        Update: {
          area_id?: number | null;
          category_id?: number;
          happened_at?: string;
          id?: never;
          mode?: Database["public"]["Enums"]["post_mode"];
          people_count?: number;
          verb?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_events_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_events_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      areas: {
        Row: {
          id: number;
          is_active: boolean;
          lat: number;
          lng: number;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          is_active?: boolean;
          lat: number;
          lng: number;
          name: string;
          slug: string;
        };
        Update: {
          id?: never;
          is_active?: boolean;
          lat?: number;
          lng?: number;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_by: string | null;
          emoji: string | null;
          id: number;
          is_system: boolean;
          name: string;
          quiet_phrase: string;
          slug: string;
          sort_order: number;
          supports_offline: boolean;
          supports_online: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          emoji?: string | null;
          id?: never;
          is_system?: boolean;
          name: string;
          quiet_phrase: string;
          slug: string;
          sort_order?: number;
          supports_offline?: boolean;
          supports_online?: boolean;
        };
        Update: {
          created_by?: string | null;
          emoji?: string | null;
          id?: never;
          is_system?: boolean;
          name?: string;
          quiet_phrase?: string;
          slug?: string;
          sort_order?: number;
          supports_offline?: boolean;
          supports_online?: boolean;
        };
        Relationships: [];
      };
      conversation_members: {
        Row: {
          conversation_id: string;
          last_read_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          last_read_at?: string | null;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          last_read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          created_at: string;
          id: string;
          join_user_id: string | null;
          kind: Database["public"]["Enums"]["conversation_kind"];
          match_id: string | null;
          post_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          join_user_id?: string | null;
          kind: Database["public"]["Enums"]["conversation_kind"];
          match_id?: string | null;
          post_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          join_user_id?: string | null;
          kind?: Database["public"]["Enums"]["conversation_kind"];
          match_id?: string | null;
          post_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_join_user_id_fkey";
            columns: ["join_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "quiet_matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      join_requests: {
        Row: { answered_at: string | null; created_at: string; post_id: string; status: string; user_id: string };
        ComputedFields: never;
        Insert: { answered_at?: string | null; created_at?: string; post_id: string; status?: string; user_id: string };
        Update: { answered_at?: string | null; created_at?: string; post_id?: string; status?: string; user_id?: string };
        Relationships: [];
      };
      activity_follows: {
        Row: { category_id: number; created_at: string; user_id: string };
        ComputedFields: never;
        Insert: { category_id: number; created_at?: string; user_id: string };
        Update: { category_id?: number; created_at?: string; user_id?: string };
        Relationships: [];
      };
      meet_again: {
        Row: { created_at: string; from_user: string; post_id: string; to_user: string };
        ComputedFields: never;
        Insert: { created_at?: string; from_user: string; post_id: string; to_user: string };
        Update: { created_at?: string; from_user?: string; post_id?: string; to_user?: string };
        Relationships: [];
      };
      meetup_confirmations: {
        Row: { created_at: string; from_user: string; post_id: string; to_user: string };
        ComputedFields: never;
        Insert: { created_at?: string; from_user: string; post_id: string; to_user: string };
        Update: { created_at?: string; from_user?: string; post_id?: string; to_user?: string };
        Relationships: [];
      };
      waitlist: {
        Row: { created_at: string; post_id: string; user_id: string };
        ComputedFields: never;
        Insert: { created_at?: string; post_id: string; user_id: string };
        Update: { created_at?: string; post_id?: string; user_id?: string };
        Relationships: [];
      };
      feedback: {
        Row: {
          body: string;
          created_at: string;
          id: number;
          page: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: never;
          page?: string | null;
          user_id?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: never;
          page?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: number;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: never;
          sender_id: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: never;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: number;
          kind: string;
          link: string | null;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: never;
          kind: string;
          link?: string | null;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: never;
          kind?: string;
          link?: string | null;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      post_joins: {
        Row: {
          created_at: string;
          removed_at: string | null;
          post_id: string;
          status: Database["public"]["Enums"]["join_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          removed_at?: string | null;
          post_id: string;
          status?: Database["public"]["Enums"]["join_status"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          removed_at?: string | null;
          post_id?: string;
          status?: Database["public"]["Enums"]["join_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_joins_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_joins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          game_name: string | null;
          needs_approval: boolean;
          area_id: number | null;
          category_id: number;
          created_at: string;
          ends_at: string;
          group_id: string | null;
          host_id: string;
          id: string;
          max_people: number | null;
          meetup_happened: boolean | null;
          mode: Database["public"]["Enums"]["post_mode"];
          starts_at: string;
          time_kind: string;
          status: Database["public"]["Enums"]["post_status"];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          game_name?: string | null;
          needs_approval?: boolean;
          area_id?: number | null;
          category_id: number;
          created_at?: string;
          ends_at: string;
          group_id?: string | null;
          host_id: string;
          id?: string;
          max_people?: number | null;
          meetup_happened?: boolean | null;
          mode: Database["public"]["Enums"]["post_mode"];
          starts_at: string;
          time_kind?: string;
          status?: Database["public"]["Enums"]["post_status"];
          title: string;
        };
        Update: {
          game_name?: string | null;
          needs_approval?: boolean;
          area_id?: number | null;
          category_id?: number;
          created_at?: string;
          ends_at?: string;
          group_id?: string | null;
          host_id?: string;
          id?: string;
          max_people?: number | null;
          meetup_happened?: boolean | null;
          mode?: Database["public"]["Enums"]["post_mode"];
          starts_at?: string;
          time_kind?: string;
          status?: Database["public"]["Enums"]["post_status"];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_host_id_fkey";
            columns: ["host_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_interests: {
        Row: {
          category_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: number;
          profile_id: string;
        };
        Update: {
          category_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_interests_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_interests_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          area_id: number | null;
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          first_name: string | null;
          hobbies: string[];
          languages: string[];
          looking_for: string[];
          prompts: Json;
          work: string | null;
          id: string;
          is_banned: boolean;
          is_verified: boolean;
          onboarded_at: string | null;
          terms_accepted_at: string | null;
          terms_version: string | null;
          time_zone: string | null;
        };
        ComputedFields: never;
        Insert: {
          area_id?: number | null;
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          first_name?: string | null;
          hobbies?: string[];
          languages?: string[];
          looking_for?: string[];
          prompts?: Json;
          work?: string | null;
          id: string;
          is_banned?: boolean;
          is_verified?: boolean;
          onboarded_at?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          time_zone?: string | null;
        };
        Update: {
          area_id?: number | null;
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          first_name?: string | null;
          hobbies?: string[];
          languages?: string[];
          looking_for?: string[];
          prompts?: Json;
          work?: string | null;
          id?: string;
          is_banned?: boolean;
          is_verified?: boolean;
          onboarded_at?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          time_zone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
        ];
      };
      quiet_match_members: {
        Row: {
          answer: Database["public"]["Enums"]["match_answer"];
          answered_at: string | null;
          match_id: string;
          tap_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer?: Database["public"]["Enums"]["match_answer"];
          answered_at?: string | null;
          match_id: string;
          tap_id?: string | null;
          user_id: string;
        };
        Update: {
          answer?: Database["public"]["Enums"]["match_answer"];
          answered_at?: string | null;
          match_id?: string;
          tap_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiet_match_members_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "quiet_matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_match_members_tap_id_fkey";
            columns: ["tap_id"];
            isOneToOne: false;
            referencedRelation: "quiet_taps";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_match_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      quiet_matches: {
        Row: {
          area_id: number | null;
          category_id: number;
          conversation_id: string | null;
          created_at: string;
          expires_at: string;
          for_date: string;
          id: string;
          status: Database["public"]["Enums"]["match_status"];
        };
        ComputedFields: never;
        Insert: {
          area_id: number;
          category_id: number;
          conversation_id?: string | null;
          created_at?: string;
          expires_at: string;
          for_date: string;
          id?: string;
          status?: Database["public"]["Enums"]["match_status"];
        };
        Update: {
          area_id?: number;
          category_id?: number;
          conversation_id?: string | null;
          created_at?: string;
          expires_at?: string;
          for_date?: string;
          id?: string;
          status?: Database["public"]["Enums"]["match_status"];
        };
        Relationships: [
          {
            foreignKeyName: "quiet_matches_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_matches_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      quiet_taps: {
        Row: {
          area_id: number | null;
          free_for: string;
          mode: Database["public"]["Enums"]["post_mode"];
          slot_key: string | null;
          ended_notice_at: string | null;
          category_id: number;
          created_at: string;
          expires_at: string;
          for_date: string;
          id: string;
          match_id: string | null;
          user_id: string;
          withdrawn_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          area_id?: number | null;
          free_for?: string;
          category_id: number;
          created_at?: string;
          expires_at: string;
          for_date: string;
          id?: string;
          match_id?: string | null;
          user_id: string;
          withdrawn_at?: string | null;
        };
        Update: {
          area_id?: number | null;
          free_for?: string;
          category_id?: number;
          created_at?: string;
          expires_at?: string;
          for_date?: string;
          id?: string;
          match_id?: string | null;
          user_id?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "quiet_taps_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_taps_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_taps_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "quiet_matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiet_taps_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          conversation_id: string | null;
          created_at: string;
          details: string | null;
          id: number;
          message_id: number | null;
          post_id: string | null;
          reason: string;
          reported_user_id: string | null;
          reporter_id: string;
          status: Database["public"]["Enums"]["report_status"];
        };
        ComputedFields: never;
        Insert: {
          conversation_id?: string | null;
          created_at?: string;
          details?: string | null;
          id?: never;
          message_id?: number | null;
          post_id?: string | null;
          reason: string;
          reported_user_id?: string | null;
          reporter_id: string;
          status?: Database["public"]["Enums"]["report_status"];
        };
        Update: {
          conversation_id?: string | null;
          created_at?: string;
          details?: string | null;
          id?: never;
          message_id?: number | null;
          post_id?: string | null;
          reason?: string;
          reported_user_id?: string | null;
          reporter_id?: string;
          status?: Database["public"]["Enums"]["report_status"];
        };
        Relationships: [
          {
            foreignKeyName: "reports_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey";
            columns: ["reported_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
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
      can_message: { Args: { c: string }; Returns: boolean };
      cancel_post: { Args: { p_note?: string; p_post_id: string }; Returns: undefined };
      confirm_join: { Args: { p_post_id: string; p_user_id: string }; Returns: undefined };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      get_chat: { Args: { p_id: string }; Returns: Json };
      get_feed: {
        Args: {
          p_area_id: number | null;
          p_category_id?: number;
          p_mode?: Database["public"]["Enums"]["post_mode"];
        };
        Returns: {
          area_name: string;
          category_name: string;
          category_slug: string;
          distance_km: number;
          emoji: string;
          ends_at: string;
          host_avatar_url: string;
          host_first_name: string;
          host_id: string;
          host_is_verified: boolean;
          i_joined: boolean;
          id: string;
          joined_count: number;
          mode: Database["public"]["Enums"]["post_mode"];
          starts_at: string;
          time_kind: string;
          title: string;
          game_name: string | null;
        }[];
      };
      get_hosted_count: { Args: { p_user_id: string }; Returns: number };
      get_joined_count: { Args: { p_user_id: string }; Returns: number };
      get_met_count: { Args: { p_user_id: string }; Returns: number };
      get_free_overview: { Args: Record<PropertyKey, never>; Returns: { category_id: number; free_now: number; open_plans: number }[] };
      say_meet_again: { Args: { p_post_id: string; p_user_id: string }; Returns: boolean };
      confirm_meetup: { Args: { p_post_id: string; p_user_id: string }; Returns: undefined };
      get_meetup_history: {
        Args: { p_user_id: string };
        Returns: {
          area_name: string;
          category_name: string;
          emoji: string;
          joined_count: number;
          post_id: string;
          starts_at: string;
          title: string;
        }[];
      };
      get_my_blocks: {
        Args: Record<PropertyKey, never>;
        Returns: {
          blocked_at: string;
          first_name: string;
          user_id: string;
        }[];
      };
      get_my_chats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          emoji: string;
          id: string;
          kind: Database["public"]["Enums"]["conversation_kind"];
          last_at: string;
          last_body: string;
          names: string;
          title: string;
          unread: boolean;
        }[];
      };
      get_post: {
        Args: { p_id: string };
        Returns: {
          area_name: string | null;
          category_name: string;
          category_slug: string;
          emoji: string | null;
          ends_at: string;
          host_avatar_url: string | null;
          host_first_name: string | null;
          host_id: string | null;
          host_is_verified: boolean | null;
          i_joined: boolean | null;
          id: string;
          is_over: boolean;
          joined_count: number;
          max_people: number | null;
          mode: Database["public"]["Enums"]["post_mode"];
          starts_at: string;
          time_kind: string;
          title: string;
          game_name: string | null;
        }[];
      };
      get_public_feed: {
        Args: {
          p_area_id?: number;
          p_category_id?: number;
          p_mode?: Database["public"]["Enums"]["post_mode"];
        };
        Returns: {
          area_name: string;
          category_name: string;
          category_slug: string;
          distance_km: number;
          emoji: string;
          id: string;
          joined_count: number;
          mode: Database["public"]["Enums"]["post_mode"];
          starts_at: string;
          time_kind: string;
          title: string;
          game_name: string | null;
          needs_approval: boolean;
          is_full: boolean;
        }[];
      };
      get_quiet_match: { Args: { p_match_id: string }; Returns: Json };
      is_blocked_between: { Args: { a: string; b: string }; Returns: boolean };
      is_conversation_member: { Args: { c: string }; Returns: boolean };
      join_post: { Args: { p_post_id: string }; Returns: string | null };
      answer_join_request: { Args: { p_accept: boolean; p_post_id: string; p_user_id: string }; Returns: string | null };
      cancel_join_request: { Args: { p_post_id: string }; Returns: undefined };
      join_waitlist: { Args: { p_post_id: string }; Returns: undefined };
      set_post_approval: { Args: { p_on: boolean; p_post_id: string }; Returns: undefined };
      set_post_size: { Args: { p_max: number | null; p_post_id: string }; Returns: undefined };
      remove_joiner: { Args: { p_post_id: string; p_user_id: string }; Returns: undefined };
      post_needs_approval: { Args: { p_id: string }; Returns: boolean | null };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      admin_reports: { Args: Record<string, never>; Returns: Json };
      admin_feedback: { Args: Record<string, never>; Returns: Json };
      admin_set_report_status: { Args: { p_id: number; p_status: "open" | "reviewed" | "actioned" }; Returns: undefined };
      admin_set_ban: { Args: { p_ban: boolean; p_user_id: string }; Returns: undefined };
      admin_banned: { Args: Record<string, never>; Returns: Json };
      admin_stats: { Args: Record<string, never>; Returns: Json };
      leave_waitlist: { Args: { p_post_id: string }; Returns: undefined };
      leave_post: { Args: { p_post_id: string }; Returns: undefined };
      mark_meetup: { Args: { p_happened: boolean; p_post_id: string }; Returns: undefined };
      quiet_tap: { Args: { p_category_id: number; p_free_for: string; p_time_zone?: string }; Returns: Json };
      say_free: {
        Args: { p_category_id: number; p_when: string; p_mode: string; p_area_id?: number | null; p_time_zone?: string };
        Returns: Json;
      };
      get_quiet_match_hints: { Args: { p_match_id: string }; Returns: Json };
      update_post: {
        Args: {
          p_area_id: number | null;
          p_ends_at: string;
          p_post_id: string;
          p_starts_at: string;
          p_time_kind: string;
          p_title: string;
        };
        Returns: undefined;
      };
      respond_quiet_match: { Args: { p_match_id: string; p_yes: boolean }; Returns: Json };
      withdraw_quiet_tap: { Args: { p_tap_id: string }; Returns: undefined };
    };
    Enums: {
      conversation_kind: "join" | "quiet_match";
      join_status: "joined" | "confirmed" | "left";
      match_answer: "pending" | "yes" | "no";
      match_status: "pending" | "confirmed" | "cancelled";
      post_mode: "online" | "offline";
      post_status: "active" | "cancelled";
      report_status: "open" | "reviewed" | "actioned";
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      conversation_kind: ["join", "quiet_match"],
      join_status: ["joined", "confirmed", "left"],
      match_answer: ["pending", "yes", "no"],
      match_status: ["pending", "confirmed", "cancelled"],
      post_mode: ["online", "offline"],
      post_status: ["active", "cancelled"],
      report_status: ["open", "reviewed", "actioned"],
    },
  },
} as const;
