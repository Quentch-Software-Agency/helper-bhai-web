"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Animation, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { otpLength, otpResendSeconds } from "@/lib/rules";

/** One real input lies over the boxes, so paste and SMS autofill keep working. */
function CodeBoxes({ value, onChange, label }: { value: string; onChange: (code: string) => void; label: string }) {
  const active = Math.min(value.length, otpLength - 1);
  return (
    <div className="relative flex justify-center gap-2.5">
      {Array.from({ length: otpLength }, (_, i) => (
        <span key={i} aria-hidden="true" className={`grid h-14 max-w-12 flex-1 place-items-center rounded-xl border border-line bg-surface text-2xl font-bold ${i === active ? "code-active" : ""}`}>
          {value[i]}
        </span>
      ))}
      <input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={otpLength}
        value={value}
        // Digits only, from a paste such as "123 456" too.
        onPaste={(e) => { e.preventDefault(); onChange(e.clipboardData.getData("text").replace(/\D/g, "").slice(0, otpLength)); }}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        aria-label={label}
        className="code-input absolute inset-0 h-full w-full cursor-text text-base opacity-0"
      />
    </div>
  );
}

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
      <CodeBoxes value={code} onChange={setCode} label={t("otpTitle")} />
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
