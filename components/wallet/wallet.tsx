"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { useSettings, useT } from "@/components/providers";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Button, Empty, Icon, Loaded, Tabs, type Tone } from "@/components/ui";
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
  const topUpOff = settings && !settings.allow_dev_top_up;
  const labels = {
    tx: t("transactionsTab", { count: transactions.data?.length ?? 0 }),
    withdrawals: t("withdrawalsTab", { count: withdrawals.data?.length ?? 0 }),
  };

  return (
    <Screen title={t("navWallet")} subtitle={t("walletSubtitle")} className="max-w-4xl">
      <div className="space-y-6 max-md:pt-2">
        <Loaded query={wallet}>
          {(data) => (
            <section className="on-navy rise flex flex-wrap items-end justify-between gap-x-8 gap-y-5 rounded p-6 md:p-8">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-muted"><Icon name="wallet" />{t("totalBalance")}</p>
                <p className="money mt-1 text-4xl font-bold md:text-5xl">{taka(data.balance)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-brand-ink"><Icon name="lock" />{t("lockedInEscrow", { amount: amount(data.locked) })}</p>
              </div>
              <div className="w-full md:w-auto">
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={() => setModal("top-up")} disabled={topUpOff}><Icon name="plus" />{t("topUpButton")}</Button>
                  <Button variant="secondary" onClick={() => setModal("withdraw")}><Icon name="upload" />{t("withdrawButton")}</Button>
                </div>
                {topUpOff && <p className="mt-2 text-xs text-muted">{t("topUpOff")}</p>}
              </div>
            </section>
          )}
        </Loaded>

        <Link href="/payment-methods" className="press flex items-center gap-3 border-y border-line py-4 hover:bg-surface-alt">
          <Icon name="card" className="text-2xl" />
          <span className="flex-1">
            <span className="block font-semibold">{t("walletAndPayments")}</span>
            <span className="block text-xs text-muted md:hidden">{t("walletAndPaymentsHint")}</span>
          </span>
          <Icon name="chevron_right" className="text-muted" />
        </Link>

        <section className="min-w-0">
          <Tabs value={tab} onChange={setTab} tabs={[["tx", labels.tx], ["withdrawals", labels.withdrawals]]} />
          <div className="mt-4">
            {tab === "tx" ? (
              <Loaded query={transactions}>
                {(rows) => rows.length ? <ul className="rows">{rows.map((row) => <TransactionRow key={row.id} row={row} />)}</ul> : <Empty title={t("noTransactionsTitle")} body={t("noTransactionsBody")} />}
              </Loaded>
            ) : (
              <Loaded query={withdrawals}>
                {(rows) => rows.length ? <ul className="rows">{rows.map((row) => <WithdrawalRow key={row.id} row={row} />)}</ul> : (
                  <Empty title={t("noWithdrawalsTitle")} body={t("noWithdrawalsBody")} />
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

function TransactionRow({ row }: { row: Transaction }) {
  const { t, lang } = useT();
  const kind = txKinds[row.kind];
  return (
    <li className="deal">
      <span className="flex min-w-0 items-center gap-3 py-3.5 pr-3">
        <Icon name={kind.icon} className="shrink-0 text-xl text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t(kind.label)}</span>
          <span className="block text-xs text-muted md:truncate">{[row.task_title ?? row.note, dateTime(row.created_at, lang)].filter(Boolean).join(" · ")}</span>
        </span>
      </span>
      <span className="sum">
        <span className={`money text-xl font-bold whitespace-nowrap ${kind.sign === "+" ? "text-success" : ""}`}>{kind.sign}{taka(row.amount)}</span>
      </span>
    </li>
  );
}

function WithdrawalRow({ row }: { row: Withdrawal }) {
  const { t, lang } = useT();
  const [label, tone] = withdrawStatus[row.status];
  return (
    <li className="deal">
      <div className="min-w-0 py-3.5 pr-3">
        <p className="font-semibold">{payoutLabel[row.method]} · {maskAccount(row.account)}</p>
        <p className="text-xs text-muted">{dateTime(row.created_at, lang)}</p>
        {row.admin_note && <p className="mt-1.5 text-sm text-muted">{t("adminNote")}: {row.admin_note}</p>}
      </div>
      <div className="sum">
        <span className="money text-xl font-bold whitespace-nowrap">{taka(row.amount)}</span>
        <Badge tone={tone} dot>{t(label)}</Badge>
      </div>
    </li>
  );
}
