"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Animation, Button, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { otpLength, otpResendSeconds } from "@/lib/rules";

/** Six-digit code entry with resend, plus the on-screen code in test mode. */
export function OtpForm({ phone, onSubmit, busy, resend, children, ready = true }: { phone: string; onSubmit: (code: string) => void; busy?: boolean; resend: () => Promise<void>; children?: React.ReactNode; ready?: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(otpResendSeconds);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const testMode = useSettings().data?.show_test_otp;
  const test = useQuery({ queryKey: ["public", "otp", phone], queryFn: () => api.testCode(phone), enabled: !!testMode, refetchInterval: 4000 }).data;

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (code.length === otpLength && ready) onSubmit(code); }}>
      <Animation name="otp" className="h-28 w-28" />
      <p className="text-center text-muted">{t("otpSubtitle", { length: otpLength, phone })}</p>
      <Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={otpLength} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-label={t("otpTitle")} className="text-center !text-2xl font-bold tracking-[0.5em]" />
      {testMode && test && <p className="rounded-xl bg-warning/12 p-2.5 text-center text-[13px] font-semibold text-accent-ink">{t("otpDemoHint", { code: test })}</p>}
      {children}
      <Button type="submit" className="w-full" busy={busy} disabled={code.length !== otpLength || !ready}>{t("verifyButton")}</Button>
      <button
        type="button"
        disabled={wait > 0}
        className="link w-full text-center disabled:text-muted disabled:no-underline"
        onClick={() => {
          setWait(otpResendSeconds);
          resend().then(() => toast(t("otpResent")), showError);
        }}
      >
        {wait > 0 ? t("otpResendIn", { seconds: wait }) : t("otpResend")}
      </button>
    </form>
  );
}
