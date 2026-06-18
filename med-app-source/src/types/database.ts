export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      medications: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          dosage: string;
          category: string;
          notes: string;
          pills_remaining: number;
          refill_at: number;
          color: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['medications']['Row'], 'updated_at'> & { updated_at?: string };
        Update: Partial<Database['public']['Tables']['medications']['Insert']>;
      };
      dose_times: {
        Row: {
          id: string;
          medication_id: string;
          user_id: string;
          time: string;
          label: string;
          status: string;
          taken_at: string | null;
          snoozed_until: string | null;
          snooze_count: number;
          date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['dose_times']['Row'], 'updated_at'> & { updated_at?: string };
        Update: Partial<Database['public']['Tables']['dose_times']['Insert']>;
      };
      profiles: {
        Row: {
          id: string;
          patient_name: string;
          theme: string;
          total_taken: number;
          total_missed: number;
          last_reset_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'> & { created_at?: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
    };
  };
}
