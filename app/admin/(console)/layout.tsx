import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { ClientOnly, Splash } from "@/components/providers";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin · HelperBhai", robots: { index: false } };

/**
 * The gate in Supabase mode: visitors who are not staff never get the console.
 * The database enforces the same on every call. Demo mode has no server
 * session, so AdminShell does the check there.
 */
async function Guard({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) redirect("/login?next=/admin");
    const { data: me } = await supabase.from("profile_private").select("is_admin, is_staff").eq("id", data.claims.sub).maybeSingle();
    if (!me?.is_admin && !me?.is_staff) redirect("/");
  }
  return children;
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Splash />}>
      <Guard>
        <ClientOnly>
          <AdminShell>{children}</AdminShell>
        </ClientOnly>
      </Guard>
    </Suspense>
  );
}
