export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<{
        id: string; full_name: string; username: string | null; phone: string | null;
        role: "seeker" | "helper" | "both"; avatar_url: string | null; locale: "bn" | "en";
        district: string | null; rating: number; jobs_done: number; is_suspended: boolean; created_at: string;
      }>;
      categories: Table<{
        id: string; name_en: string; name_bn: string; icon: string; color: string;
        is_active: boolean; sort_order: number; created_at: string;
      }>;
      tasks: Table<{
        id: string; title: string; title_bn: string; description: string; description_bn: string;
        category_id: string; budget: number; payment_type: "wallet" | "cash"; district: string;
        area: string | null; show_area: boolean; status: "open" | "assigned" | "in_progress" | "completed" | "cancelled";
        poster_id: string; poster_name: string; helper_id: string | null; accepted_bid_id: string | null;
        agreed_amount: number | null; bids_count: number; work_done: boolean; is_active: boolean; photos: Json; created_at: string;
      }>;
      bids: Table<{
        id: string; task_id: string; helper_id: string; helper_name: string; amount: number;
        delivery_hours: number; message: string; status: "pending" | "accepted" | "rejected" | "withdrawn";
        helper_rating: number; helper_jobs: number; created_at: string;
      }>;
      wallet_transactions: Table<{
        id: string; user_id: string; task_id: string | null;
        type: "top_up" | "withdrawal" | "escrow_hold" | "escrow_release" | "payment"; amount: number;
        status: "completed" | "pending" | "held"; description: string; created_at: string;
      }>;
      payment_methods: Table<{
        id: string; user_id: string; provider: "bkash" | "nagad" | "bank"; account_name: string; masked_account: string;
        is_default: boolean; is_verified: boolean; created_at: string;
      }>;
      notifications: Table<{
        id: string; user_id: string; title: string; body: string; type: "bid" | "task" | "payment" | "system"; is_read: boolean;
        data: Json; created_at: string;
      }>;
      app_settings: Table<{ key: string; value: Json; updated_at: string }>;
    };
    Views: Record<string, never>;
    Functions: {
      cancel_task: { Args: { p_task_id: string }; Returns: undefined };
      accept_task_bid: { Args: { p_bid_id: string }; Returns: string };
      mark_task_work_done: { Args: { p_task_id: string }; Returns: undefined };
      release_task_escrow: { Args: { p_task_id: string }; Returns: undefined };
      start_task_work: { Args: { p_task_id: string }; Returns: undefined };
      review_task: { Args: { p_task_id: string; p_rating: number; p_comment?: string }; Returns: undefined };
      set_default_payment_method: { Args: { p_payment_method_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

