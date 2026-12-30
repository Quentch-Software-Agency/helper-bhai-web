"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { usePhone, useSettings, useT } from "@/components/providers";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Animation, Badge, Button, Empty, Icon, LinkButton, Loaded, Tabs, type Tone } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, Transaction, Withdrawal } from "@/lib/api/types";
import { amount, dateTime, maskAccount, taka } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { payoutLabel } from "@/lib/rules";
import { TopUpModal, WithdrawModal } from "./money-forms";

export const txKinds: Record<Enum<"transaction_kind">, { label: Key; icon: string; sign: "+" | "−" }> = {
  top_up: { label: "txTopUp", icon: "download", sign: "+" },
  escrow_hold: { label: "txEscrowHold", icon: "lock", sign: "−" },
  escrow_release: { label: "txEscrowRelease", icon: "shield_check", sign: "−" },
  earning: { label: "txEarning", icon: "hand_coins", sign: "+" },
  withdrawal: { label: "txWithdrawal", icon: "upload", sign: "−" },
  refund: { label: "txRefund", icon: "refresh", sign: "+" },
};
export const withdrawStatus: Record<Enum<"withdrawal_status">, [Key, Tone]> = {
  pending: ["withdrawPending", "warning"], approved: ["withdrawApproved", "info"],
  rejected: ["withdrawRejected", "error"], completed: ["withdrawCompleted", "success"],
};

export function WalletPage() {
  return <RequireAuth>{(me) => <WalletView me={me} />}</RequireAuth>;
}

function WalletView({ me }: { me: Me }) {
  const { t } = useT();
  const [modal, setModal] = useState<"top-up" | "withdraw" | null>(null);
  const [tab, setTab] = useState<"tx" | "withdrawals">("tx");
  const wallet = useQuery({ queryKey: ["wallet", "balance", me.id], queryFn: () => api.wallet() });
  const transactions = useQuery({ queryKey: ["wallet", "transactions", me.id], queryFn: () => api.transactions() });
  // Withdrawals are not in the live feed, so check on a timer too.
  const withdrawals = useQuery({ queryKey: ["wallet", "withdrawals", me.id], queryFn: () => api.withdrawals(), refetchInterval: 30_000 });
  const settings = useSettings().data;
  const phone = usePhone();
  const topUpOff = settings && !settings.allow_dev_top_up;
  const labels = {
    tx: t("transactionsTab", { count: transactions.data?.length ?? 0 }),
    withdrawals: t("withdrawalsTab", { count: withdrawals.data?.length ?? 0 }),
  };

  return (
    <Screen title={t("navWallet")} subtitle={t("walletSubtitle")}>
      <div className="grid grid-cols-1 items-start gap-6 max-md:gap-6 max-md:pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="min-w-0 space-y-4">
          <Loaded query={wallet}>
            {(data) =>
              phone ? (
                <section className="rise relative overflow-hidden rounded-3xl bg-linear-to-br from-brand to-brand-deep p-6 text-white shadow-[0_16px_28px_color-mix(in_srgb,var(--brand)_32%,transparent)]">
                  <span className="absolute -top-15 -right-15 h-45 w-45 rounded-full bg-white/10" />
                  <span className="absolute right-11 -bottom-22 h-36 w-36 rounded-full bg-white/10" />
                  <div className="relative">
                    <p className="flex items-center gap-2 text-[12.5px] font-semibold"><Icon name="wallet" className="text-[19px]" />{t("totalBalance")}</p>
                    <p className="mt-2 text-[30px] leading-tight font-extrabold">{taka(data.balance)}</p>
                    <p className="mt-2 flex items-center gap-1 text-[12.5px] text-white/70"><Icon name="lock" />{t("lockedInEscrow", { amount: amount(data.locked) })}</p>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <button type="button" disabled={topUpOff} onClick={() => setModal("top-up")} className="press flex h-10 items-center justify-center gap-2 rounded-xl bg-white text-[12.5px] font-semibold text-[#c2540a] disabled:opacity-60"><Icon name="plus" />{t("topUpButton")}</button>
                      <button type="button" onClick={() => setModal("withdraw")} className="press flex h-10 items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/15 text-[12.5px] font-semibold"><Icon name="upload" />{t("withdrawButton")}</button>
                    </div>
                    {topUpOff && <p className="mt-3 text-[12.5px] text-white/80">{t("topUpOff")}</p>}
                  </div>
                </section>
              ) : (
                <section className="hero enter rounded-3xl p-6 text-white shadow-[0_28px_56px_-28px_var(--brand)]">
                  <p className="text-white/70">{t("totalBalance")}</p>
                  <p className="text-4xl font-extrabold">{taka(data.balance)}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-accent"><Icon name="lock" />{t("lockedInEscrow", { amount: amount(data.locked) })}</p>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <Button onClick={() => setModal("top-up")} disabled={topUpOff}><Icon name="plus" />{t("topUpButton")}</Button>
                    <Button variant="secondary" className="!border-line !bg-surface" onClick={() => setModal("withdraw")}><Icon name="upload" />{t("withdrawButton")}</Button>
                  </div>
                  {topUpOff && <p className="mt-3 text-[12.5px] text-white/70">{t("topUpOff")}</p>}
                </section>
              )
            }
          </Loaded>
          {phone ? (
            <Link href="/payment-methods" className="press flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-info/12 text-[13px] text-info"><Icon name="card" /></span>
              <span className="flex-1 text-[12.5px]"><span className="block font-semibold">{t("walletAndPayments")}</span><span className="block text-muted">{t("walletAndPaymentsHint")}</span></span>
              <Icon name="chevron_right" className="text-muted" />
            </Link>
          ) : (
            <LinkButton href="/payment-methods" variant="secondary" className="w-full"><Icon name="card" />{t("walletAndPayments")}</LinkButton>
          )}
        </div>

        <section className="min-w-0">
          {phone ? (
            <div role="tablist" className="no-scrollbar flex gap-2 overflow-x-auto">
              {(["tx", "withdrawals"] as const).map((key) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`chip ${tab === key ? "chip-on" : ""}`}>
                  <Icon name={key === "tx" ? "receipt" : "upload"} />{labels[key]}
                </button>
              ))}
            </div>
          ) : (
            <Tabs value={tab} onChange={setTab} tabs={[["tx", labels.tx], ["withdrawals", labels.withdrawals]]} />
          )}
          <div className="mt-4">
            {tab === "tx" ? (
              <Loaded query={transactions}>
                {(rows) => rows.length ? <ul className="card rows divide-y divide-line">{rows.map((row) => <TransactionRow key={row.id} row={row} />)}</ul> : <Empty animation="wallet" title={t("noTransactionsTitle")} body={t("noTransactionsBody")} />}
              </Loaded>
            ) : (
              <Loaded query={withdrawals}>
                {(rows) => rows.length ? <ul className="card rows divide-y divide-line">{rows.map((row) => <WithdrawalRow key={row.id} row={row} />)}</ul> : (
                  <div className="card p-8 text-center max-md:border-0 max-md:bg-transparent max-md:shadow-none"><Animation name="wallet" /><h2 className="font-semibold">{t("noWithdrawalsTitle")}</h2><p className="text-muted">{t("noWithdrawalsBody")}</p></div>
                )}
              </Loaded>
            )}
          </div>
        </section>
      </div>
      <TopUpModal open={modal === "top-up"} onClose={() => setModal(null)} />
      <WithdrawModal open={modal === "withdraw"} onClose={() => setModal(null)} balance={wallet.data?.balance ?? 0} />
    </Screen>
  );
}

const phoneKinds: Record<Enum<"transaction_kind">, [string, string]> = {
  top_up: ["download", "bg-success/12 text-success"],
  escrow_hold: ["lock", "bg-brand/12 text-brand"],
  escrow_release: ["hand_coins", "bg-surface-alt text-muted"],
  earning: ["trending_up", "bg-success/12 text-success"],
  withdrawal: ["upload", "bg-error/12 text-error"],
  refund: ["refresh", "bg-success/12 text-success"],
};

function TransactionRow({ row }: { row: Transaction }) {
  const { t, lang } = useT();
  const kind = txKinds[row.kind];
  const phone = usePhone();
  // The app's colour for each kind of movement.
  const [icon, tint] = phone ? phoneKinds[row.kind] : [kind.icon, kind.sign === "+" ? "bg-success/12 text-success" : "bg-surface-alt text-muted"];
  return (
    <li className="flex items-center gap-3 p-4 max-md:p-3 max-md:text-[12.5px]">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg max-md:text-[13px] md:rounded-xl ${tint}`}><Icon name={icon} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t(kind.label)}</span>
        <span className="block truncate text-[12.5px] text-muted">{[row.task_title ?? row.note, dateTime(row.created_at, lang)].filter(Boolean).join(" · ")}</span>
      </span>
      <span className={`font-bold whitespace-nowrap ${kind.sign === "+" ? "text-success" : ""}`}>{kind.sign}{taka(row.amount)}</span>
    </li>
  );
}

function WithdrawalRow({ row }: { row: Withdrawal }) {
  const { t, lang } = useT();
  const [label, tone] = withdrawStatus[row.status];
  return (
    <li className="p-4 max-md:p-3 max-md:text-[12.5px]">
      <div className="flex items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">{payoutLabel[row.method]} · {maskAccount(row.account)}</span>
          <span className="block text-[12.5px] text-muted">{dateTime(row.created_at, lang)}</span>
        </span>
        <span className="text-right">
          <span className="block font-bold">{taka(row.amount)}</span>
          <Badge tone={tone} dot>{t(label)}</Badge>
        </span>
      </div>
      {row.admin_note && <p className="mt-2 text-[13px] text-muted">{t("adminNote")}: {row.admin_note}</p>}
    </li>
  );
}
