"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useShowError, useT, useToast } from "@/components/providers";
import { OtpForm } from "@/components/auth/otp";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Button, Confirm, Empty, Field, Icon, Input, Loaded, Modal, Select } from "@/components/ui";
import { Reveal } from "@/components/ui/motion";
import { api } from "@/lib/api";
import type { Enum, Me, PaymentMethod, WalletKind } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { isValidPhone, payoutLabel } from "@/lib/rules";

const addable: [Enum<"payment_method_kind">, string, Key, Key][] = [
  ["bkash", "smartphone", "addBkash", "addBkashBody"],
  ["nagad", "smartphone", "addNagad", "addBkashBody"],
  ["rocket", "smartphone", "addRocket", "addBkashBody"],
  ["bank", "bank", "addBank", "addBankBody"],
  ["card", "card", "addCard", "addCardBody"],
];

export function PaymentMethodsPage() {
  return <RequireAuth>{(me) => <Methods me={me} />}</RequireAuth>;
}

function Methods({ me }: { me: Me }) {
  const { t } = useT();
  const [adding, setAdding] = useState<Enum<"payment_method_kind"> | null>(null);
  const methods = useQuery({ queryKey: ["wallet", "methods", me.id], queryFn: () => api.paymentMethods() });
  return (
    <Screen title={t("walletAndPayments")} subtitle={t("walletAndPaymentsHint")} back="/wallet" wideBack="/wallet" className="max-w-3xl">
      <h2 className="eyebrow mb-3 font-semibold max-md:mt-4 max-md:mb-2">{t("savedMethods")}</h2>
      <Loaded query={methods}>
        {(rows) => rows.length ? <ul className="space-y-3">{rows.map((m) => <MethodRow key={m.id} method={m} />)}</ul> : <Empty animation="wallet" title={t("noSavedMethods")} />}
      </Loaded>
      <h2 className="eyebrow mt-8 mb-3 font-semibold max-md:mt-6 max-md:mb-2">{t("addMethod")}</h2>
      <Reveal className="grid gap-3 max-md:gap-2 sm:grid-cols-2">
        {addable.map(([kind, icon, title, body]) => (
          <button key={kind} type="button" onClick={() => setAdding(kind)} className="card press p-5 text-left transition hover:border-brand/40 max-md:flex max-md:items-center max-md:gap-3 max-md:border-brand/30 max-md:bg-brand-soft max-md:p-3 max-md:shadow-none">
            <span className="mb-3 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl text-brand-ink max-md:mb-0 max-md:h-6 max-md:w-6 max-md:text-[19px]"><Icon name={icon} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold max-md:text-[12.5px] max-md:text-brand-ink">{t(title)}</span>
              <span className="block text-[13px] text-muted max-md:text-[12.5px]">{t(body)}</span>
            </span>
            <Icon name="plus" className="text-brand-ink md:!hidden" />
          </button>
        ))}
      </Reveal>
      {adding === "bank" && <AddBank onClose={() => setAdding(null)} />}
      {adding === "card" && <AddCard onClose={() => setAdding(null)} />}
      {adding && adding !== "bank" && adding !== "card" && <AddWallet kind={adding} onClose={() => setAdding(null)} />}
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
  const title = method.kind === "bank" ? method.bank_name || t("bankAccount") : method.kind === "card" ? method.bank_name || payoutLabel.card : payoutLabel[method.kind];
  return (
    <li className={`card flex flex-wrap items-center gap-3 p-4 max-md:p-3 max-md:text-[12.5px] max-md:shadow-none ${method.is_default ? "max-md:border-brand" : ""}`}>
      <span className={`grid h-11 w-11 place-items-center rounded-xl bg-surface-alt text-xl max-md:h-10 max-md:w-10 max-md:rounded-full max-md:text-[13px] ${method.kind === "bank" || method.kind === "card" ? "max-md:bg-info/12 max-md:text-info" : "max-md:bg-accent/12 max-md:text-accent-ink"}`}><Icon name={method.kind === "bank" ? "bank" : method.kind === "card" ? "card" : "smartphone"} /></span>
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

function AddWallet({ kind, onClose }: { kind: WalletKind; onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const request = useMutation({ mutationFn: () => api.requestWalletCode(kind, phone), onSuccess: () => setSent(true), onError: showError });
  const add = useMutation({
    mutationFn: (code: string) => api.addWallet(kind, phone, code),
    onSuccess: () => {
      toast(t("payoutSaved"));
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open onClose={onClose} title={t(kind === "bkash" ? "addBkash" : kind === "nagad" ? "addNagad" : "addRocket")}>
      {sent ? (
        <OtpForm phone={phone} busy={add.isPending} onSubmit={(code) => add.mutate(code)} resend={() => api.requestWalletCode(kind, phone)} />
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (isValidPhone(phone)) request.mutate(); }}>
          <p className="text-muted">{t("addBkashBody")}</p>
          <Field label={t("payoutNumberLabel", { method: payoutLabel[kind] })} error={phone.length >= 11 && !isValidPhone(phone) ? t("errorPhoneInvalid") : undefined}>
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

function AddCard({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [card, setCard] = useState({ brand: "Visa", last4: "", holderName: "", bankName: "" });
  const valid = /^\d{4}$/.test(card.last4) && card.holderName.trim().length >= 2 && card.bankName.trim().length >= 2;
  const add = useMutation({
    mutationFn: () => api.addCard(card),
    onSuccess: () => {
      toast(t("payoutSaved"));
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open onClose={onClose} title={t("addCard")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) add.mutate(); }}>
        <p className="rounded-xl bg-accent-soft p-3 text-[13px] text-accent-ink">{t("addCardBody")}</p>
        <Field label={t("cardType")}>
          <Select value={card.brand} onChange={(e) => setCard({ ...card, brand: e.target.value })}>
            {["Visa", "Mastercard", "Amex", "Other"].map((b) => <option key={b}>{b}</option>)}
          </Select>
        </Field>
        <Field label={t("cardLast4")}><Input inputMode="numeric" maxLength={4} value={card.last4} onChange={(e) => setCard({ ...card, last4: e.target.value.replace(/\D/g, "") })} /></Field>
        <Field label={t("accountHolder")}><Input maxLength={80} value={card.holderName} onChange={(e) => setCard({ ...card, holderName: e.target.value })} /></Field>
        <Field label={t("bankName")}><Input maxLength={80} value={card.bankName} onChange={(e) => setCard({ ...card, bankName: e.target.value })} /></Field>
        <Button type="submit" className="w-full" busy={add.isPending} disabled={!valid}>{t("save")}</Button>
      </form>
    </Modal>
  );
}
