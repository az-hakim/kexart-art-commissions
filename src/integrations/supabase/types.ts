
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "artwork_images": {
                  Row: {
                    "artwork_id": string,"created_at": string,"id": string,"image_url": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "artwork_id": string,"created_at"?: string,"id"?: string,"image_url": string,"sort_order"?: number
                  }
                  Update: {
                    "artwork_id"?: string,"created_at"?: string,"id"?: string,"image_url"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "artwork_images_artwork_id_fkey"
      columns: ["artwork_id"]
isOneToOne: false
      referencedRelation: "artworks"
      referencedColumns: ["id"]
    }
                  ]
                },"artworks": {
                  Row: {
                    "category": string,"created_at": string,"deleted_at": string | null,"description": string,"dimensions": string,"featured": boolean,"for_sale": boolean,"id": string,"image_url": string,"medium": string,"price": string,"sold": boolean,"sort_order": number,"title": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"dimensions"?: string,"featured"?: boolean,"for_sale"?: boolean,"id"?: string,"image_url"?: string,"medium"?: string,"price"?: string,"sold"?: boolean,"sort_order"?: number,"title": string,"year"?: number
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"dimensions"?: string,"featured"?: boolean,"for_sale"?: boolean,"id"?: string,"image_url"?: string,"medium"?: string,"price"?: string,"sold"?: boolean,"sort_order"?: number,"title"?: string,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                },"commission_messages": {
                  Row: {
                    "body": string,"commission_id": string,"created_at": string,"id": string,"sender": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"commission_id": string,"created_at"?: string,"id"?: string,"sender": string
                  }
                  Update: {
                    "body"?: string,"commission_id"?: string,"created_at"?: string,"id"?: string,"sender"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commission_messages_commission_id_fkey"
      columns: ["commission_id"]
isOneToOne: false
      referencedRelation: "commissions"
      referencedColumns: ["id"]
    }
                  ]
                },"commissions": {
                  Row: {
                    "access_token": string,"artwork_id": string | null,"created_at": string,"deposit_amount": string,"email": string,"eta": string,"id": string,"inquiry_type": string,"message": string,"name": string,"notes": string,"public_note": string,"quoted_total": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token": string,"artwork_id"?: string | null,"created_at"?: string,"deposit_amount"?: string,"email": string,"eta"?: string,"id"?: string,"inquiry_type"?: string,"message": string,"name": string,"notes"?: string,"public_note"?: string,"quoted_total"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "access_token"?: string,"artwork_id"?: string | null,"created_at"?: string,"deposit_amount"?: string,"email"?: string,"eta"?: string,"id"?: string,"inquiry_type"?: string,"message"?: string,"name"?: string,"notes"?: string,"public_note"?: string,"quoted_total"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commissions_artwork_id_fkey"
      columns: ["artwork_id"]
isOneToOne: false
      referencedRelation: "artworks"
      referencedColumns: ["id"]
    }
                  ]
                },"error_logs": {
                  Row: {
                    "created_at": string,"id": number,"message": string,"path": string | null,"stack": string | null,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: number,"message": string,"path"?: string | null,"stack"?: string | null,"user_agent"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: number,"message"?: string,"path"?: string | null,"stack"?: string | null,"user_agent"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "created_at": string,"email": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "about_bio": string,"about_image_url": string,"about_quote": string,"about_quote_author": string,"about_title": string,"availability": string,"behance_url": string,"commission_intro": string,"commissions_open": boolean,"contact_email": string,"hero_eyebrow": string,"hero_first_name": string,"hero_image_url": string,"hero_intro": string,"hero_last_name": string,"id": number,"instagram_url": string,"max_active_commissions": number,"newsletter_text": string,"process_intro": string,"process_steps": NonNullable<Json>,"starting_price": string,"stats": NonNullable<Json>,"turnaround": string,"updated_at": string,"waitlist_text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about_bio"?: string,"about_image_url"?: string,"about_quote"?: string,"about_quote_author"?: string,"about_title"?: string,"availability"?: string,"behance_url"?: string,"commission_intro"?: string,"commissions_open"?: boolean,"contact_email"?: string,"hero_eyebrow"?: string,"hero_first_name"?: string,"hero_image_url"?: string,"hero_intro"?: string,"hero_last_name"?: string,"id"?: number,"instagram_url"?: string,"max_active_commissions"?: number,"newsletter_text"?: string,"process_intro"?: string,"process_steps"?: NonNullable<Json>,"starting_price"?: string,"stats"?: NonNullable<Json>,"turnaround"?: string,"updated_at"?: string,"waitlist_text"?: string
                  }
                  Update: {
                    "about_bio"?: string,"about_image_url"?: string,"about_quote"?: string,"about_quote_author"?: string,"about_title"?: string,"availability"?: string,"behance_url"?: string,"commission_intro"?: string,"commissions_open"?: boolean,"contact_email"?: string,"hero_eyebrow"?: string,"hero_first_name"?: string,"hero_image_url"?: string,"hero_intro"?: string,"hero_last_name"?: string,"id"?: number,"instagram_url"?: string,"max_active_commissions"?: number,"newsletter_text"?: string,"process_intro"?: string,"process_steps"?: NonNullable<Json>,"starting_price"?: string,"stats"?: NonNullable<Json>,"turnaround"?: string,"updated_at"?: string,"waitlist_text"?: string
                  }
                  Relationships: [
                    
                  ]
                },"submission_throttle": {
                  Row: {
                    "bucket": string,"created_at": string,"id": number,"identifier": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"created_at"?: string,"id"?: number,"identifier": string
                  }
                  Update: {
                    "bucket"?: string,"created_at"?: string,"id"?: number,"identifier"?: string
                  }
                  Relationships: [
                    
                  ]
                },"testimonials": {
                  Row: {
                    "author": string,"created_at": string,"id": string,"quote": string,"role": string,"sort_order": number,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "author": string,"created_at"?: string,"id"?: string,"quote": string,"role"?: string,"sort_order"?: number,"visible"?: boolean
                  }
                  Update: {
                    "author"?: string,"created_at"?: string,"id"?: string,"quote"?: string,"role"?: string,"sort_order"?: number,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "id": string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "id"?: string,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "claim_first_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"get_commission_by_token":
{ Args: { "_token": string }; Returns: Json
                           },
"grant_admin_by_email":
{ Args: { "_email": string }; Returns: boolean
                           },
"has_role":
{ Args: { "_role": Database["public"]['Enums']["app_role"],"_user_id": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_admins":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"user_id": string
            }[]
                           },
"post_commission_message":
{ Args: { "_body": string,"_token": string }; Returns: undefined
                           },
"request_ip":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"revoke_admin":
{ Args: { "_user_id": string }; Returns: undefined
                           },
"throttle_hit":
{ Args: { "_bucket": string,"_identifier": string,"_max": number,"_window": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_role": "admin"|"user"|"super_admin"|"customer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["admin", "user", "super_admin", "customer"]
          }
        }
} as const
