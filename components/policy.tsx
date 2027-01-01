"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useMe, useSessionReset, useShowError, useT } from "@/components/providers";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";

/** The pages that stay readable while someone has not accepted yet. */
const readable = ["/terms", "/privacy", "/refund", "/delivery"];

export function PolicyCheckbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const { t } = useT();
  return (
    <div className="flex items-start gap-3">
      <input id="agree" type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-brand" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <p className="text-[13px]">
        <label htmlFor="agree">{t("agreeCheck")}</label>{" "}
        <Link href="/terms" target="_blank" className="link">{t("termsOfService")}</Link> · <Link href="/privacy" target="_blank" className="link">{t("privacyPolicy")}</Link>
      </p>
    </div>
  );
}

/** Blocks the site for a signed-in person until they accept the latest policies. */
export function PolicyGate({ children }: { children: ReactNode }) {
  const me = useMe().data;
  const path = usePathname();
  const state = useQuery({ queryKey: ["other", "policy", me?.id], queryFn: () => api.policyState(), enabled: !!me }).data;
  if (!me || !state || (state.accepted ?? 0) >= state.required || readable.includes(path)) return children;
  return <Ask version={state.latest} />;
}

function Ask({ version }: { version: number }) {
  const { t, lang } = useT();
  const showError = useShowError();
  const reset = useSessionReset();
  const [agreed, setAgreed] = useState(false);
  const accept = useMutation({ mutationFn: () => api.acceptPolicies(version, lang, "update"), onError: showError });
  const leave = useMutation({ mutationFn: () => api.signOut(), onSuccess: reset, onError: showError });
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md space-y-4 p-6">
        <h1 className="text-xl font-extrabold">{t("policyGateTitle")}</h1>
        <p className="text-muted">{t("policyGateBody")}</p>
        <PolicyCheckbox checked={agreed} onChange={setAgreed} />
        <Button className="w-full" busy={accept.isPending} disabled={!agreed} onClick={() => accept.mutate()}>{t("policyAccept")}</Button>
        <Button variant="secondary" className="w-full" busy={leave.isPending} onClick={() => leave.mutate()}>{t("signOut")}</Button>
      </div>
    </main>
  );
}
