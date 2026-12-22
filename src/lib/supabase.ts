import { createClient } from '@supabase/supabase-js';

export interface ModelRow {
  id: string;
  first_name: string;
  last_name: string;
  nickname: string | null;
  birth_date: string;
  age: number;
  city: string;
  phone: string;
  email: string | null;
  education_level: string | null;
  category: string;
  height: number;
  weight: number | null;
  eye_color: string | null;
  hair_color: string | null;
  skin_color: string | null;
  clothing_size: string | null;
  shoe_size: string | null;
  bust: number | null;
  waist: number | null;
  hips: number | null;
  skills: string | null;
  status: 'active' | 'inactive';
  headshot_path: string;
  full_body_path: string;
  created_at: string;
}

type RequiredModelInsert = Pick<
  ModelRow,
  'first_name' | 'last_name' | 'birth_date' | 'age' | 'city' | 'phone' |
  'category' | 'height' | 'headshot_path' | 'full_body_path'
>;
type ModelInsert = RequiredModelInsert & Partial<Omit<ModelRow, keyof RequiredModelInsert | 'created_at'>>;
type ModelUpdate = Partial<Omit<ModelRow, 'id' | 'created_at'>>;
type PublicModelRow = Pick<
  ModelRow,
  'id' | 'first_name' | 'last_name' | 'category' | 'city' | 'height' |
  'bust' | 'waist' | 'hips' | 'headshot_path' | 'created_at'
>;

export interface GalleryPhotoRow {
  id: string;
  title: string;
  category: string;
  image_path: string;
  likes: number;
  featured: boolean;
  first_name: string | null;
  last_name: string | null;
  display_order: number;
  created_at: string;
}

interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: { user_id?: string; created_at?: string };
        Relationships: [];
      };
      models: {
        Row: ModelRow;
        Insert: ModelInsert;
        Update: ModelUpdate;
        Relationships: [];
      };
      gallery_photos: {
        Row: GalleryPhotoRow;
        Insert: Omit<GalleryPhotoRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<GalleryPhotoRow, 'id' | 'created_at'>>;
        Relationships: [];
      };
    };
    Views: {
      public_models: {
        Row: PublicModelRow;
        Relationships: [];
      };
    };
    Functions: {
      is_current_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null;
