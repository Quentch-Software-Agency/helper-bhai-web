"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useShowError, useT, useToast } from "@/components/providers";
import { OtpForm } from "@/components/auth/otp";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Button, Confirm, Empty, Field, Icon, Input, Loaded, Modal, Select } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, PaymentMethod, WalletKind } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { isValidPhone, payoutLabel } from "@/lib/rules";

const addable: [Enum<"payment_method_kind">, Key, Key][] = [
  ["bkash", "addBkash", "addBkashBody"],
  ["nagad", "addNagad", "addBkashBody"],
  ["rocket", "addRocket", "addBkashBody"],
  ["bank", "addBank", "addBankBody"],
  ["card", "addCard", "addCardBody"],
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
      <h2 className="section mb-3 text-xl font-bold max-md:mt-3">{t("savedMethods")}</h2>
      <Loaded query={methods}>
        {(rows) => rows.length ? <ul className="rows">{rows.map((m) => <MethodRow key={m.id} method={m} />)}</ul> : <Empty title={t("noSavedMethods")} />}
      </Loaded>
      <h2 className="section mt-10 mb-3 text-xl font-bold">{t("addMethod")}</h2>
      <div className="rows">
        {addable.map(([kind, title, body]) => (
          <button key={kind} type="button" onClick={() => setAdding(kind)} className="press group flex w-full items-center gap-4 py-4 text-left hover:bg-surface-alt">
            <span className="min-w-0 flex-1">
              <span className="block font-head text-xl font-bold">{t(title)}</span>
              <span className="block text-sm text-muted">{t(body)}</span>
            </span>
            <Icon name="plus" className="mr-2 text-xl text-brand-ink" />
          </button>
        ))}
      </div>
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
    <li className="flex flex-wrap items-center gap-3 py-4">
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-head text-xl font-bold">{title}</span>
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
        <p className="rounded bg-surface-alt p-3 text-sm">{t("addCardBody")}</p>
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
