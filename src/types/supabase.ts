export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id: string;
          user_id: string | null;
          email: string;
          role: "owner";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email: string;
          role?: "owner";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          email?: string;
          role?: "owner";
          created_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          description: string;
          icon: string;
          color: string;
          is_visible: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          description?: string;
          icon?: string;
          color?: string;
          is_visible?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          description?: string;
          icon?: string;
          color?: string;
          is_visible?: boolean;
          created_at?: string;
        };
      };
      tags: {
        Row: {
          id: string;
          name: string;
          slug: string;
          color: string;
          is_visible: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          color?: string;
          is_visible?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          color?: string;
          is_visible?: boolean;
          sort_order?: number;
          created_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          slug: string;
          name: string;
          short_description: string;
          description: string;
          price: number;
          pricing_type: "fixed" | "per_kg";
          price_per_kg: number | null;
          variants: Json;
          category_id: string | null;
          tags: string[];
          ingredients: string;
          allergens: string;
          shelf_life: string;
          serving_size: string;
          how_its_made: string | null;
          customisation_notes: string | null;
          rating_avg: number;
          is_featured: boolean;
          is_available: boolean;
          is_published: boolean;
          is_archived: boolean;
          sort_order: number;
          seo_title: string;
          seo_description: string;
          is_placeholder_image: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["products"]["Row"]> & {
          slug: string;
          name: string;
          short_description: string;
          description: string;
          price: number;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Row"]>;
      };
      product_categories: {
        Row: {
          product_id: string;
          category_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          product_id: string;
          category_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          product_id?: string;
          category_id?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          product_id: string;
          url: string;
          alt?: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          product_id?: string;
          url?: string;
          alt?: string;
          sort_order?: number;
        };
      };
      orders: {
        Row: {
          id: string;
          order_code: string;
          customer_name: string;
          phone: string;
          email: string;
          address: Json;
          delivery_type: "delivery" | "pickup";
          preferred_date: string;
          preferred_slot: string;
          notes: string | null;
          admin_notes: string | null;
          items: Json;
          total: number;
          status: "new" | "contacted" | "confirmed" | "delivered" | "cancelled";
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["orders"]["Row"]> & {
          order_code: string;
          customer_name: string;
          phone: string;
          email: string;
          address: Json;
          delivery_type: "delivery" | "pickup";
          preferred_date: string;
          preferred_slot: string;
          items: Json;
          total: number;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Row"]>;
      };
      reviews: {
        Row: {
          id: string;
          name: string;
          rating: number;
          comment: string;
          product_id: string | null;
          status: "pending" | "approved" | "rejected";
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          rating: number;
          comment: string;
          product_id?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Row"]>;
      };
      site_stats: {
        Row: {
          key: string;
          value: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: string;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: string;
          updated_at?: string;
        };
      };
    };
  };
}
