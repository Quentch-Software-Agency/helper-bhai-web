"use client";

import { useT } from "@/components/providers";
import { Badge } from "@/components/ui";
import { txKinds, withdrawStatus } from "@/components/wallet/wallet";
import { api } from "@/lib/api";
import type { AuditFull, EarningFull, Enum, MethodFull, TransactionFull, WithdrawalFull } from "@/lib/api/types";
import { dateTime, taka } from "@/lib/format";
import { payoutLabel } from "@/lib/rules";
import { AdminAction, AdminList } from "./kit";

export function Withdrawals() {
  const { t, lang } = useT();
  return (
    <AdminList<WithdrawalFull>
      name="withdrawals"
      title={t("navWithdrawals")}
      load={(q) => api.admin.withdrawals(q)}
      initial="pending"
      filters={[["pending", t("withdrawPending")], ["approved", t("withdrawApproved")], ["completed", t("withdrawCompleted")], ["rejected", t("withdrawRejected")], ["", t("all")]]}
      columns={[
        { label: t("colUser"), render: (w) => <a className="font-semibold hover:underline" href={`/admin/users/${w.user_id}`}>{w.user?.full_name}</a> },
        { label: t("colAmount"), render: (w) => <span className="font-bold">{taka(w.amount)}</span> },
        { label: t("colAccount"), render: (w) => `${payoutLabel[w.method]} · ${w.account}` },
        { label: t("colDate"), render: (w) => dateTime(w.created_at, lang) },
        { label: t("colStatus"), render: (w) => <><Badge tone={withdrawStatus[w.status][1]}>{t(withdrawStatus[w.status][0])}</Badge>{w.admin_note && <span className="block text-[12px] text-muted">{w.admin_note}</span>}</> },
        {
          label: t("colAction"),
          wide: true,
          render: (w) => {
            const info = `${taka(w.amount)} · ${payoutLabel[w.method]} ${w.account} · ${w.user?.full_name}`;
            return w.status === "pending" ? (
              <span className="inline-flex flex-wrap justify-end gap-2">
                <AdminAction label={t("approve")} variant="primary" body={info} note={t("colNote")} run={(note) => api.admin.decideWithdrawal(w.id, true, note)} />
                <AdminAction label={t("reject")} danger body={info} note={t("colNote")} run={(note) => api.admin.decideWithdrawal(w.id, false, note)} />
              </span>
            ) : w.status === "approved" ? (
              <AdminAction label={t("markPaid")} variant="primary" body={info} note={t("paymentReference")} run={(note) => api.admin.completeWithdrawal(w.id, note)} />
            ) : "—";
          },
        },
      ]}
    />
  );
}

export function PayoutMethods() {
  const { t, lang } = useT();
  return (
    <AdminList<MethodFull>
      name="methods"
      title={t("navBanks")}
      load={(q) => api.admin.paymentMethods(q)}
      initial="unverified"
      filters={[["unverified", t("methodPending")], ["verified", t("methodVerified")], ["", t("all")]]}
      columns={[
        { label: t("colUser"), render: (m) => <a className="font-semibold hover:underline" href={`/admin/users/${m.user_id}`}>{m.user?.full_name}</a> },
        { label: t("colMethod"), render: (m) => (m.kind === "bank" ? [m.bank_name, m.branch].filter(Boolean).join(", ") : [payoutLabel[m.kind], m.bank_name].filter(Boolean).join(", ")) },
        { label: t("colAccount"), render: (m) => [m.account, m.holder_name].filter(Boolean).join(" · ") },
        { label: t("colDate"), render: (m) => dateTime(m.created_at, lang) },
        {
          label: t("colAction"),
          render: (m) => (
            <AdminAction
              label={t(m.verified ? "unverifyMethodAction" : "verifyMethodAction")}
              variant={m.verified ? "secondary" : "primary"}
              body={`${m.account} · ${m.holder_name ?? ""}`}
              run={() => api.admin.verifyMethod(m.id, !m.verified)}
            />
          ),
        },
      ]}
    />
  );
}

export function Transactions() {
  const { t, lang } = useT();
  return (
    <AdminList<TransactionFull>
      name="transactions"
      title={t("navTransactions")}
      load={(q) => api.admin.transactions(q)}
      filters={[["", t("all")], ...(Object.keys(txKinds) as Enum<"transaction_kind">[]).map((k): [string, string] => [k, t(txKinds[k].label)])]}
      columns={[
        { label: t("colUser"), render: (x) => <a className="font-semibold hover:underline" href={`/admin/users/${x.user_id}`}>{x.user?.full_name}</a> },
        { label: t("colType"), render: (x) => t(txKinds[x.kind].label) },
        { label: t("colAmount"), render: (x) => <span className="font-bold">{txKinds[x.kind].sign}{taka(x.amount)}</span> },
        { label: t("colNote"), wide: true, render: (x) => x.task_title ?? x.note ?? "—" },
        { label: t("colDate"), render: (x) => dateTime(x.created_at, lang) },
      ]}
    />
  );
}

export function Earnings() {
  const { t, lang } = useT();
  return (
    <AdminList<EarningFull>
      name="earnings"
      title={t("navEarnings")}
      load={(q) => api.admin.earnings(q)}
      columns={[
        { label: t("colTask"), wide: true, render: (e) => <a className="font-semibold hover:underline" href={`/admin/tasks/${e.task_id}`}>{e.task?.title}</a> },
        { label: t("colGross"), render: (e) => taka(e.gross) },
        { label: t("colCommission"), render: (e) => <span className="font-bold">{taka(e.commission)}</span> },
        { label: t("colDate"), render: (e) => dateTime(e.created_at, lang) },
      ]}
    />
  );
}

export function Audit() {
  const { t, lang } = useT();
  return (
    <AdminList<AuditFull>
      name="audit"
      title={t("navAudit")}
      load={(q) => api.admin.audit(q)}
      columns={[
        { label: t("colDate"), render: (a) => dateTime(a.created_at, lang) },
        { label: t("colActor"), render: (a) => a.actor?.full_name ?? "—" },
        { label: t("colAction"), render: (a) => <code>{a.action}</code> },
        { label: t("colTarget"), render: (a) => <code className="break-all">{a.target}</code> },
        { label: t("colDetails"), wide: true, render: (a) => <code className="text-[12px] break-all text-muted">{JSON.stringify(a.details).slice(0, 200)}</code> },
      ]}
    />
  );
}
