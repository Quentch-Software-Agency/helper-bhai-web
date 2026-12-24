"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSettings, useT } from "@/components/providers";
import { RequireAuth } from "@/components/shell/shell";
import { Animation, Badge, Button, Empty, Icon, LinkButton, Loaded, PageHeader, Tabs, type Tone } from "@/components/ui";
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

  return (
    <div className="shell py-8">
      <PageHeader title={t("navWallet")} subtitle={t("walletSubtitle")} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="min-w-0 space-y-4">
          <Loaded query={wallet}>
            {(data) => (
              <section className="hero rounded-3xl p-6 text-white shadow-pop">
                <p className="text-white/70">{t("totalBalance")}</p>
                <p className="text-4xl font-extrabold">{taka(data.balance)}</p>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-accent"><Icon name="lock" />{t("lockedInEscrow", { amount: amount(data.locked) })}</p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Button onClick={() => setModal("top-up")} disabled={settings && !settings.allow_dev_top_up}><Icon name="plus" />{t("topUpButton")}</Button>
                  <Button variant="secondary" onClick={() => setModal("withdraw")}><Icon name="upload" />{t("withdrawButton")}</Button>
                </div>
                {settings && !settings.allow_dev_top_up && <p className="mt-3 text-[12.5px] text-white/70">{t("topUpOff")}</p>}
              </section>
            )}
          </Loaded>
          <LinkButton href="/payment-methods" variant="secondary" className="w-full"><Icon name="card" />{t("walletAndPayments")}</LinkButton>
        </div>

        <section className="min-w-0">
          <Tabs value={tab} onChange={setTab} tabs={[["tx", t("transactionsTab", { count: transactions.data?.length ?? 0 })], ["withdrawals", t("withdrawalsTab", { count: withdrawals.data?.length ?? 0 })]]} />
          <div className="mt-4">
            {tab === "tx" ? (
              <Loaded query={transactions}>
                {(rows) => rows.length ? <ul className="card divide-y divide-line">{rows.map((row) => <TransactionRow key={row.id} row={row} />)}</ul> : <Empty animation="wallet" title={t("noTransactionsTitle")} body={t("noTransactionsBody")} />}
              </Loaded>
            ) : (
              <Loaded query={withdrawals}>
                {(rows) => rows.length ? <ul className="card divide-y divide-line">{rows.map((row) => <WithdrawalRow key={row.id} row={row} />)}</ul> : (
                  <div className="card p-8 text-center"><Animation name="wallet" /><h2 className="font-semibold">{t("noWithdrawalsTitle")}</h2><p className="text-muted">{t("noWithdrawalsBody")}</p></div>
                )}
              </Loaded>
            )}
          </div>
        </section>
      </div>
      <TopUpModal open={modal === "top-up"} onClose={() => setModal(null)} />
      <WithdrawModal open={modal === "withdraw"} onClose={() => setModal(null)} balance={wallet.data?.balance ?? 0} />
    </div>
  );
}

function TransactionRow({ row }: { row: Transaction }) {
  const { t, lang } = useT();
  const kind = txKinds[row.kind];
  return (
    <li className="flex items-center gap-3 p-4">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ${kind.sign === "+" ? "bg-success/12 text-success" : "bg-surface-alt text-muted"}`}><Icon name={kind.icon} /></span>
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
    <li className="p-4">
      <div className="flex items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">{payoutLabel[row.method]} · {maskAccount(row.account)}</span>
          <span className="block text-[12.5px] text-muted">{dateTime(row.created_at, lang)}</span>
        </span>
        <span className="text-right">
          <span className="block font-bold">{taka(row.amount)}</span>
          <Badge tone={tone}>{t(label)}</Badge>
        </span>
      </div>
      {row.admin_note && <p className="mt-2 text-[13px] text-muted">{t("adminNote")}: {row.admin_note}</p>}
    </li>
  );
}
