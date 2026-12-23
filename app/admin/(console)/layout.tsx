import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-console";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    if (!supabase) redirect("/admin/login");
    const { data, error } = await supabase.auth.getClaims();
    const metadata = data?.claims.app_metadata as { role?: string } | undefined;
    if (error || metadata?.role !== "admin") redirect("/admin/login");
  }
  return <AdminShell>{children}</AdminShell>;
}

