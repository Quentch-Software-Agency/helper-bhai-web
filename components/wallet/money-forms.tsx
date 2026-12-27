"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useMe, useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Button, Field, Icon, Input, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum } from "@/lib/api/types";
import { amount, taka } from "@/lib/format";
import { isValidPhone, payoutLabel, payoutMethods, topUpPresets } from "@/lib/rules";

export function TopUpModal({ open, onClose, suggested }: { open: boolean; onClose: () => void; suggested?: number }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const settings = useSettings().data;
  const [value, setValue] = useState("");
  const min = settings?.top_up_min ?? 10;
  const max = settings?.top_up_max ?? 5000;
  const shown = value || (suggested ? String(Math.min(Math.max(suggested, min), max)) : "");
  const number = Number(shown);
  const valid = Number.isInteger(number) && number >= min && number <= max;
  const topUp = useMutation({
    mutationFn: () => api.topUp(number),
    onSuccess: () => {
      toast(t("topUpDone", { amount: amount(number) }));
      setValue("");
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open={open} onClose={onClose} title={t("topUpTitle")}>
      {settings && !settings.allow_dev_top_up ? (
        <p className="text-muted">{t("topUpOff")}</p>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) topUp.mutate(); }}>
          <div className="flex flex-wrap gap-2">
            {topUpPresets.filter((p) => p >= min && p <= max).map((p) => (
              <button key={p} type="button" onClick={() => setValue(String(p))} className={`chip ${number === p ? "chip-on" : ""}`}>{taka(p)}</button>
            ))}
          </div>
          <Field label={t("amountLabel")} error={shown && !valid ? t("topUpRange", { min: amount(min), max: amount(max) }) : undefined}>
            <Input inputMode="numeric" value={shown} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <p className="flex items-center gap-1 text-[12.5px] text-muted md:hidden"><Icon name="shield_check" className="text-success" />{t("footerPayments")}</p>
          <Button type="submit" className="w-full" busy={topUp.isPending} disabled={!valid}><Icon name="card" />{t("payWithShurjoPay")}</Button>
        </form>
      )}
    </Modal>
  );
}

export function WithdrawModal({ open, onClose, balance }: { open: boolean; onClose: () => void; balance: number }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const me = useMe().data;
  const min = useSettings().data?.withdraw_min ?? 100;
  const saved = useQuery({ queryKey: ["wallet", "methods", me?.id], queryFn: () => api.paymentMethods(), enabled: open }).data ?? [];
  const [method, setMethod] = useState<Enum<"payout_method">>("bkash");
  const [account, setAccount] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const options = saved.filter((m) => m.kind === method);
  const chosen = account ?? options[0]?.account ?? "";
  const mobile = method === "bkash" || method === "nagad" || method === "rocket";
  const number = Number(value);
  const amountError = !value ? undefined : number < min ? t("errorWithdrawMin", { amount: amount(min) }) : number > balance ? t("errorNotEnoughBalance") : undefined;
  // Card numbers are never typed here: only a saved card can be chosen.
  const card = method === "card";
  const accountOk = card ? options.some((m) => m.account === chosen) : mobile ? isValidPhone(chosen) : chosen.trim().length >= 8 && chosen.trim().length <= 40;

  const withdraw = useMutation({
    mutationFn: () => api.withdraw(number, method, chosen),
    onSuccess: () => {
      toast(t("withdrawRequested"));
      setValue("");
      setAccount(null);
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open={open} onClose={onClose} title={t("withdrawTitle")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!amountError && value && accountOk) withdraw.mutate(); }}>
        <p className="text-muted">{t("availableBalance", { amount: amount(balance) })}</p>
        <Field label={t("amountLabel")} error={amountError}>
          <Input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("payoutMethodLabel")}</span>
          <div className="flex flex-wrap gap-2">
            {payoutMethods.map((m) => (
              <button key={m} type="button" aria-pressed={method === m} onClick={() => { setMethod(m); setAccount(null); }} className={`chip ${method === m ? "chip-on" : ""}`}>{payoutLabel[m]}</button>
            ))}
          </div>
        </div>
        {options.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {options.map((m) => (
              <button key={m.id} type="button" onClick={() => setAccount(m.account)} className={`chip ${chosen === m.account ? "chip-on" : ""}`}>
                {m.bank_name ? `${m.bank_name} · ` : ""}{m.account}
              </button>
            ))}
          </div>
        )}
        {card ? (
          !options.length && <p className="text-[13px] text-muted">{t("noSavedCard")}</p>
        ) : (
        <Field label={mobile ? t("payoutNumberLabel", { method: payoutLabel[method] }) : t("payoutAccountLabel")} error={chosen && !accountOk ? t(mobile ? "errorPhoneInvalid" : "errorAccountInvalid") : undefined}>
          <Input inputMode="numeric" value={chosen} onChange={(e) => setAccount(e.target.value)} />
        </Field>
        )}
        <p className="text-[12.5px] text-muted">{t("withdrawNote")} <Link href="/payment-methods" className="link">{t("walletAndPayments")}</Link></p>
        <Button type="submit" className="w-full" busy={withdraw.isPending} disabled={!value || !!amountError || !accountOk}>{t("withdrawButton")}</Button>
      </form>
    </Modal>
  );
}
