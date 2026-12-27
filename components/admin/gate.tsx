import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { hasPermission, type Permission } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { Require } from "./kit";

/** The server's check in Supabase mode, then the same check in the browser. */
export function Gate({ need, children }: { need: Permission; children: ReactNode }) {
  return (
    <Suspense>
      <ServerCheck need={need}>
        <Require need={need}>{children}</Require>
      </ServerCheck>
    </Suspense>
  );
}

async function ServerCheck({ need, children }: { need: Permission; children: ReactNode }) {
  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims) redirect("/login?next=/admin");
    const { data: me } = await supabase.from("profile_private").select("is_admin, is_staff, permissions, suspended_at").eq("id", data.claims.sub).maybeSingle();
    if (!hasPermission(me, need)) redirect("/admin");
  }
  return children;
}
