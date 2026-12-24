"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useShowError, useT, useToast } from "@/components/providers";
import { OtpForm } from "@/components/auth/otp";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Button, Confirm, Empty, Field, Icon, Input, Loaded, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me, PaymentMethod } from "@/lib/api/types";
import { isValidPhone } from "@/lib/rules";

export function PaymentMethodsPage() {
  return <RequireAuth>{(me) => <Methods me={me} />}</RequireAuth>;
}

function Methods({ me }: { me: Me }) {
  const { t } = useT();
  const [adding, setAdding] = useState<"bkash" | "bank" | null>(null);
  const methods = useQuery({ queryKey: ["wallet", "methods", me.id], queryFn: () => api.paymentMethods() });
  return (
    <Screen title={t("walletAndPayments")} subtitle={t("walletAndPaymentsHint")} back="/wallet" wideBack="/wallet" className="max-w-3xl">
      <h2 className="eyebrow mb-3 font-semibold max-md:mt-4 max-md:mb-2">{t("savedMethods")}</h2>
      <Loaded query={methods}>
        {(rows) => rows.length ? <ul className="space-y-3">{rows.map((m) => <MethodRow key={m.id} method={m} />)}</ul> : <Empty animation="wallet" title={t("noSavedMethods")} />}
      </Loaded>
      <h2 className="eyebrow mt-8 mb-3 font-semibold max-md:mt-6 max-md:mb-2">{t("addMethod")}</h2>
      <div className="grid gap-3 max-md:gap-2 sm:grid-cols-2">
        {([["bkash", "smartphone", "addBkash", "addBkashBody"], ["bank", "bank", "addBank", "addBankBody"]] as const).map(([kind, icon, title, body]) => (
          <button key={kind} type="button" onClick={() => setAdding(kind)} className="card press p-5 text-left transition hover:border-brand/40 max-md:flex max-md:items-center max-md:gap-3 max-md:border-brand/30 max-md:bg-brand-soft max-md:p-3 max-md:shadow-none">
            <span className="mb-3 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl text-brand-ink max-md:mb-0 max-md:h-6 max-md:w-6 max-md:text-[19px]"><Icon name={icon} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold max-md:text-[12.5px] max-md:text-brand-ink">{t(title)}</span>
              <span className="block text-[13px] text-muted max-md:text-[12.5px]">{t(body)}</span>
            </span>
            <Icon name="plus" className="text-brand-ink md:!hidden" />
          </button>
        ))}
      </div>
      {adding === "bkash" && <AddBkash onClose={() => setAdding(null)} />}
      {adding === "bank" && <AddBank onClose={() => setAdding(null)} />}
    </Screen>
  );
}

function MethodRow({ method }: { method: PaymentMethod }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [removing, setRemoving] = useState(false);
  const makeDefault = useMutation({ mutationFn: () => api.setDefaultMethod(method.id), onSuccess: () => toast(t("defaultMethodSet")), onError: showError });
  const remove = useMutation({ mutationFn: () => api.removeMethod(method.id), onSuccess: () => toast(t("methodRemoved")), onError: showError });
  const title = method.kind === "bkash" ? "bKash" : method.bank_name || t("bankAccount");
  return (
    <li className={`card flex flex-wrap items-center gap-3 p-4 max-md:p-3 max-md:text-[12.5px] max-md:shadow-none ${method.is_default ? "max-md:border-brand" : ""}`}>
      <span className={`grid h-11 w-11 place-items-center rounded-xl bg-surface-alt text-xl max-md:h-10 max-md:w-10 max-md:rounded-full max-md:text-[13px] ${method.kind === "bkash" ? "max-md:bg-accent/12 max-md:text-accent-ink" : "max-md:bg-info/12 max-md:text-info"}`}><Icon name={method.kind === "bkash" ? "smartphone" : "bank"} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          {title}
          {method.is_default && <Badge tone="premium">{t("defaultMethod")}</Badge>}
          <Badge tone={method.verified ? "success" : "warning"}>{t(method.verified ? "methodVerified" : "methodPending")}</Badge>
        </span>
        <span className="block truncate text-muted">{[method.account, method.holder_name, method.branch].filter(Boolean).join(" · ")}</span>
      </span>
      <span className="flex gap-2 max-md:w-full max-md:justify-end">
        {!method.is_default && <Button small variant="secondary" busy={makeDefault.isPending} onClick={() => makeDefault.mutate()}>{t("makeDefault")}</Button>}
        <Button small variant="danger" onClick={() => setRemoving(true)}>{t("removeMethod")}</Button>
      </span>
      <Confirm open={removing} onClose={() => setRemoving(false)} title={`${t("removeMethod")} · ${title} ${method.account}`} danger busy={remove.isPending} onConfirm={() => remove.mutate()} />
    </li>
  );
}

function AddBkash({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const request = useMutation({ mutationFn: () => api.requestBkashCode(phone), onSuccess: () => setSent(true), onError: showError });
  const add = useMutation({
    mutationFn: (code: string) => api.addBkash(phone, code),
    onSuccess: () => {
      toast(t("methodAdded"));
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open onClose={onClose} title={t("addBkash")}>
      {sent ? (
        <OtpForm phone={phone} busy={add.isPending} onSubmit={(code) => add.mutate(code)} resend={() => api.requestBkashCode(phone)} />
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (isValidPhone(phone)) request.mutate(); }}>
          <p className="text-muted">{t("addBkashBody")}</p>
          <Field label={t("bkashNumber")} error={phone.length >= 11 && !isValidPhone(phone) ? t("errorPhoneInvalid") : undefined}>
            <Input inputMode="numeric" maxLength={11} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder={t("phoneHint")} />
          </Field>
          <Button type="submit" className="w-full" busy={request.isPending} disabled={!isValidPhone(phone)}>{t("sendCodeButton")}</Button>
        </form>
      )}
    </Modal>
  );
}

function AddBank({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [bank, setBank] = useState({ bankName: "", holderName: "", account: "", branch: "" });
  const valid = bank.bankName.trim() && bank.holderName.trim() && bank.account.trim().length >= 8;
  const add = useMutation({
    mutationFn: () => api.addBank(bank),
    onSuccess: () => {
      toast(t("bankAdded"));
      onClose();
    },
    onError: showError,
  });
  const fields = [["bankName", "bankName"], ["holderName", "accountHolder"], ["account", "accountNumber"], ["branch", "branchOptional"]] as const;
  return (
    <Modal open onClose={onClose} title={t("addBank")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) add.mutate(); }}>
        {fields.map(([key, label]) => (
          <Field key={key} label={t(label)}>
            <Input maxLength={key === "account" ? 40 : 80} value={bank[key]} onChange={(e) => setBank({ ...bank, [key]: e.target.value })} />
          </Field>
        ))}
        <Button type="submit" className="w-full" busy={add.isPending} disabled={!valid}>{t("save")}</Button>
      </form>
    </Modal>
  );
}
