/**
 * Hand-maintained types matching supabase/migrations/20260408120000_init_schema.sql
 * Regenerate later with: npx supabase gen types typescript --project-id <ref>
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          avatar_url: string | null;
          city: string | null;
          lat: number | null;
          lng: number | null;
          plan: 'basic' | 'pro';
          streak_days: number;
          onboarding_step: string;
          timezone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email?: string;
          avatar_url?: string | null;
          city?: string | null;
          lat?: number | null;
          lng?: number | null;
          plan?: 'basic' | 'pro';
          streak_days?: number;
          onboarding_step?: string;
          timezone?: string | null;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
  Relationships: [];
};
      style_profile: {
        Row: {
          user_id: string;
          skin_tone: string | null;
          undertone: string | null;
          season_palette: string | null;
          best_colors: Json;
          avoid_colors: Json;
          best_metal: string | null;
          body_shape: string | null;
          dress_code: string | null;
          style_vibes: string[];
          stone_matches: string[];
          skin_hex: string | null;
          hair_hex: string | null;
          eye_hex: string | null;
          lab_l: number | null;
          lab_a: number | null;
          lab_b: number | null;
          ita: number | null;
          hue: number | null;
          chroma: number | null;
          confidence: number | null;
          season_key: string | null;
          undertone_answer_metal: string | null;
          undertone_answer_veins: string | null;
          scan_version: number | null;
          scanned_at: string | null;
          analysis: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          skin_tone?: string | null;
          undertone?: string | null;
          season_palette?: string | null;
          best_colors?: Json;
          avoid_colors?: Json;
          best_metal?: string | null;
          body_shape?: string | null;
          dress_code?: string | null;
          style_vibes?: string[];
          stone_matches?: string[];
          skin_hex?: string | null;
          hair_hex?: string | null;
          eye_hex?: string | null;
          lab_l?: number | null;
          lab_a?: number | null;
          lab_b?: number | null;
          ita?: number | null;
          hue?: number | null;
          chroma?: number | null;
          confidence?: number | null;
          season_key?: string | null;
          undertone_answer_metal?: string | null;
          undertone_answer_veins?: string | null;
          scan_version?: number | null;
          scanned_at?: string | null;
          analysis?: Json | null;
        };
        Update: Partial<Database['public']['Tables']['style_profile']['Insert']>;
  Relationships: [];
};
      outfit_uploads: {
        Row: {
          id: string;
          user_id: string;
          local_id: string;
          image_url: string | null;
          occasion: string | null;
          style: string | null;
          analysis: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          local_id: string;
          image_url?: string | null;
          occasion?: string | null;
          style?: string | null;
          analysis?: Json | null;
        };
        Update: Partial<Database['public']['Tables']['outfit_uploads']['Insert']>;
        Relationships: [];
      };
      wardrobe_items: {
        Row: {
          id: string;
          user_id: string;
          image_url: string | null;
          cutout_url: string | null;
          category: string;
          subcategory: string | null;
          label: string | null;
          colors: string[];
          material: string | null;
          pattern: string | null;
          occasion: string[];
          season: string[];
          source: 'upload' | 'manual' | 'purchase';
          worn_count: number;
          last_worn_at: string | null;
          added_at: string;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          image_url?: string | null;
          cutout_url?: string | null;
          category: string;
          subcategory?: string | null;
          label?: string | null;
          colors?: string[];
          material?: string | null;
          pattern?: string | null;
          occasion?: string[];
          season?: string[];
          source?: 'upload' | 'manual' | 'purchase';
          worn_count?: number;
          last_worn_at?: string | null;
          added_at?: string;
          deleted_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['wardrobe_items']['Insert']>;
  Relationships: [];
};
      looks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          occasion: string | null;
          item_ids: string[];
          cover_url: string | null;
          reason: string | null;
          weather_snapshot: Json | null;
          source: string;
          status: string;
          local_id: string | null;
          generation_status: string;
          match_version: number | null;
          piece_snapshot: Json | null;
          short_items_line: string | null;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          occasion?: string | null;
          item_ids?: string[];
          cover_url?: string | null;
          reason?: string | null;
          weather_snapshot?: Json | null;
          source?: string;
          status?: string;
          local_id?: string | null;
          generation_status?: string;
          match_version?: number | null;
          piece_snapshot?: Json | null;
          short_items_line?: string | null;
          description?: string | null;
        };
        Update: Partial<Database['public']['Tables']['looks']['Insert']>;
  Relationships: [];
};
      outfit_logs: {
        Row: {
          id: string;
          user_id: string;
          log_date: string;
          photo_url: string | null;
          detected_item_ids: string[];
          ai_summary: string | null;
          suggested_look_id: string | null;
          matched: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          log_date: string;
          photo_url?: string | null;
          detected_item_ids?: string[];
          ai_summary?: string | null;
          suggested_look_id?: string | null;
          matched?: boolean;
        };
        Update: Partial<Database['public']['Tables']['outfit_logs']['Insert']>;
  Relationships: [];
};
      notification_prefs: {
        Row: {
          user_id: string;
          daily_look_time: string;
          daily_look: boolean;
          weather: boolean;
          new_item: boolean;
          gaps: boolean;
          streak: boolean;
          price_drop: boolean;
          wishlist: boolean;
          smart_buy: boolean;
          features: boolean;
          weekly_recap: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          daily_look_time?: string;
          daily_look?: boolean;
          weather?: boolean;
          new_item?: boolean;
          gaps?: boolean;
          streak?: boolean;
          price_drop?: boolean;
          wishlist?: boolean;
          smart_buy?: boolean;
          features?: boolean;
          weekly_recap?: boolean;
        };
        Update: Partial<Database['public']['Tables']['notification_prefs']['Insert']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: 'look' | 'shopping' | 'insight' | 'streak' | 'recap';
          title: string;
          body: string;
          route: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'look' | 'shopping' | 'insight' | 'streak' | 'recap';
          title: string;
          body?: string;
          route?: string | null;
          read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: 'ios' | 'android' | 'web' | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform?: 'ios' | 'android' | 'web' | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['push_tokens']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
