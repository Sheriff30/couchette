export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  couchette: {
    Tables: {
      berths: {
        Row: {
          trip_id: string;
          line_id: string;
          on_date: string;
          berth: string;
        };
        Insert: {
          trip_id: string;
          line_id: string;
          on_date: string;
          berth: string;
        };
        Update: {
          trip_id?: string;
          line_id?: string;
          on_date?: string;
          berth?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'berths_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
        ];
      };
      lines: {
        Row: {
          id: string;
          slug: string;
          name_en: string;
          name_ar: string;
          number: number;
          stops: Json;
          crowd: number;
          place: number;
        };
        Insert: {
          id?: string;
          slug: string;
          name_en: string;
          name_ar: string;
          number: number;
          stops: Json;
          crowd: number;
          place: number;
        };
        Update: {
          id?: string;
          slug?: string;
          name_en?: string;
          name_ar?: string;
          number?: number;
          stops?: Json;
          crowd?: number;
          place?: number;
        };
        Relationships: [];
      };
      trips: {
        Row: {
          id: string;
          code: string;
          user_id: string;
          line_id: string;
          on_date: string;
          from_city: string;
          to_city: string;
          kind: 'six' | 'four' | 'cabin';
          name: string;
          breakfast: 'warm' | 'cold' | 'none';
          has_wake_up: boolean;
          total: number;
          booked_at: string;
        };
        Insert: {
          id?: string;
          code?: string;
          user_id: string;
          line_id: string;
          on_date: string;
          from_city: string;
          to_city: string;
          kind: 'six' | 'four' | 'cabin';
          name: string;
          breakfast: 'warm' | 'cold' | 'none';
          has_wake_up: boolean;
          total: number;
          booked_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          user_id?: string;
          line_id?: string;
          on_date?: string;
          from_city?: string;
          to_city?: string;
          kind?: 'six' | 'four' | 'cabin';
          name?: string;
          breakfast?: 'warm' | 'cold' | 'none';
          has_wake_up?: boolean;
          total?: number;
          booked_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trips_line_id_fkey';
            columns: ['line_id'];
            isOneToOne: false;
            referencedRelation: 'lines';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book: {
        Args: { line: string; day: string; from_city: string; to_city: string; kind: string; beds: string[]; name: string; breakfast: string; wake_up: boolean };
        Returns: string;
      };
      cancel: {
        Args: { trip: string };
        Returns: boolean;
      };
      taken_berths: {
        Args: { line: string; day: string; kind: string };
        Returns: string[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
