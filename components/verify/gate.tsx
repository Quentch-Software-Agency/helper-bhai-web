"use client";

import { useQuery } from "@tanstack/react-query";
import { useT } from "@/components/providers";
import { Empty, LinkButton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";

/** Shows `children` to verified people, and the way to get verified to the rest. */
export function VerifiedOnly({ me, children }: { me: Me; children: React.ReactNode }) {
  const { t } = useT();
  // Staff decide elsewhere, so look again now and then while waiting.
  const fresh = useQuery({ queryKey: ["me"], queryFn: () => api.me(), refetchInterval: me.profile.verified ? false : 30_000 }).data;
  if ((fresh ?? me).profile.verified) return children;
  return (
    <Empty title={t("verifyNeeded")}>
      <p className="mb-4 text-muted">{t("verifyNeededBody")}</p>
      <LinkButton href="/verify">{t("verifyNow")}</LinkButton>
    </Empty>
  );
}
