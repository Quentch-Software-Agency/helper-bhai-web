"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useT } from "@/components/providers";
import { Icon, Loaded, PageHeader, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { amount, taka } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { DailyChart } from "./chart";
import { useCan } from "./kit";

export function Overview() {
  const { t } = useT();
  const can = useCan();
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: () => api.admin.stats(), refetchInterval: 30_000 });
  return (
    <>
      <PageHeader title={t("navOverview")} />
      <Loaded query={stats} skeleton={<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} />)}</div>}>
        {(s) => {
          const tasks = Object.values(s.tasks).reduce((a, b) => a + (b ?? 0), 0);
          const tiles: [Key, string, string?][] = [
            ["statUsers", amount(s.users.total), `${t("statNewWeek", { count: s.users.new_7d })} · ${t("statSuspended", { count: s.users.suspended })}`],
            ["statTasks", amount(tasks), t("statNewWeek", { count: s.tasks_new_7d })],
            ["statDisputes", amount(s.disputes_open)],
            ["statWithdrawals", amount(s.withdrawals_pending.count), taka(s.withdrawals_pending.amount)],
            ["statBalances", taka(s.money.wallet_balances)],
            ["statEscrow", taka(s.money.in_escrow)],
            ["statCommission", taka(s.money.commission_total), `${t("statCommission30")}: ${taka(s.money.commission_30d)}`],
            ["statTopUps30", taka(s.money.top_ups_30d)],
          ];
          const queues: [Key, number, string, string, boolean][] = [
            ["navDisputes", s.disputes_open, "/admin/disputes", "scale", can("view_disputes")],
            ["navWithdrawals", s.withdrawals_pending.count, "/admin/withdrawals", "upload", can("withdrawals")],
          ];
          return (
            <div className="space-y-6">
              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {tiles.map(([label, value, note]) => (
                  <div key={label} className="card p-4">
                    <dt className="text-[13px] font-semibold text-muted">{t(label)}</dt>
                    <dd className="text-3xl font-extrabold">{value}</dd>
                    {note && <dd className="text-[12.5px] text-muted">{note}</dd>}
                  </div>
                ))}
              </dl>
              <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
                <DailyChart data={s.tasks_per_day} />
                <section className="card p-5">
                  <h2 className="mb-3 font-semibold">{t("queuesTitle")}</h2>
                  {queues.some((q) => q[4] && q[1] > 0) ? (
                    <ul className="space-y-2">
                      {queues.filter((q) => q[4] && q[1] > 0).map(([label, count, href, icon]) => (
                        <li key={href}>
                          <Link href={href} className="flex items-center gap-3 rounded-xl bg-surface-alt p-3 font-semibold">
                            <Icon name={icon} />{t(label)}<span className="badge ml-auto bg-brand text-on-brand">{count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">{t("queueClear")}</p>
                  )}
                </section>
              </div>
            </div>
          );
        }}
      </Loaded>
    </>
  );
}
