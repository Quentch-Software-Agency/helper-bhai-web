"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { usePhone, useShowError, useT } from "@/components/providers";
import { HeaderAction, RequireAuth, Screen } from "@/components/shell/shell";
import { Button, Empty, Icon, Loaded } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me, Notification } from "@/lib/api/types";
import { amount, timeAgo } from "@/lib/format";
import type { Key, T } from "@/lib/i18n";

function describe(n: Notification, t: T): { icon: string; title: Key; body: string; href: string } {
  const data = (n.data ?? {}) as Record<string, string>;
  const task = data.title ?? "";
  const money = amount(Number(data.amount ?? 0));
  const link = n.task_id ? `/tasks/${n.task_id}` : "/";
  switch (n.kind) {
    case "new_bid": return { icon: "bid", title: "notifNewBidTitle", body: t("notifNewBidNoName", { amount: money, task }), href: link };
    case "bid_accepted": return { icon: "thumbs_up", title: "notifBidAcceptedTitle", body: t("notifBidAcceptedBody", { task }), href: link };
    case "task_updated": return { icon: "edit", title: "notifTaskUpdatedTitle", body: t("notifTaskUpdatedBody", { task }), href: link };
    case "chat_message": return { icon: "chat", title: "notifChatTitle", body: t("notifChatBody", { name: data.name ?? "", task }), href: n.task_id ? `/messages/${n.task_id}` : "/messages" };
    case "work_done": return { icon: "check_circle", title: "notifCompletedTitle", body: t("notifCompletedBody", { task }), href: link };
    case "payment_released": return { icon: "hand_coins", title: "notifPaymentTitle", body: t("notifPaymentBody", { amount: money }), href: "/wallet" };
    case "top_up": return { icon: "wallet", title: "notifTopUpTitle", body: t("notifTopUpBody", { amount: money }), href: "/wallet" };
    case "new_review": return { icon: "star", title: "notifReviewTitle", body: t("notifReviewBody", { name: data.name ?? "", rating: data.rating ?? "", task }), href: `/people/${n.user_id}` };
    case "welcome": return { icon: "gift", title: "notifWelcomeTitle", body: t("notifWelcomeBody"), href: "/profile/edit" };
    case "dispute_opened": return { icon: "flag", title: "notifDisputeOpenedTitle", body: t("notifDisputeOpenedBody", { task }), href: link };
    case "dispute_resolved": return { icon: "scale", title: "notifDisputeResolvedTitle", body: t("notifDisputeResolvedBody", { task, decision: t(`dispute_${data.decision}` as Key) }), href: link };
    case "support_reply": return { icon: "support", title: "notifSupportTitle", body: t("notifSupportBody", { preview: data.preview ?? "" }), href: "/support" };
    case "identity_reviewed":
      return data.decision === "approved"
        ? { icon: "badge_check", title: "notifIdentityApprovedTitle", body: t("notifIdentityApprovedBody"), href: "/verify" }
        : { icon: "id_card", title: "notifIdentityRejectedTitle", body: t("notifIdentityRejectedBody", { reason: data.reason ?? "" }), href: "/verify" };
    default: return { icon: "bell", title: "notificationsTitle", body: "", href: link };
  }
}

const kindTint: Partial<Record<Notification["kind"], string>> = {
  bid_accepted: "!bg-success/12 !text-success",
  payment_released: "!bg-success/12 !text-success",
  top_up: "!bg-info/12 !text-info",
  work_done: "!bg-accent-soft !text-accent-ink",
};

export function NotificationsPage() {
  return <RequireAuth>{(me) => <List me={me} />}</RequireAuth>;
}

function List({ me }: { me: Me }) {
  const { t } = useT();
  const router = useRouter();
  const showError = useShowError();
  const query = useQuery({ queryKey: ["notifications", me.id], queryFn: () => api.notifications() });
  const read = useMutation({ mutationFn: (id?: string) => api.markRead(id), onError: showError });
  const unread = query.data?.filter((n) => !n.read).length ?? 0;
  const today = new Date().toDateString();
  const phone = usePhone();

  return (
    <Screen
      title={t("notificationsTitle")}
      subtitle={unread ? t("unreadCount", { count: unread }) : t("notificationsSubtitle")}
      back="/"
      className="max-w-3xl"
      actions={unread > 0 && <HeaderAction icon="check_circle" label={t("markAllRead")} onClick={() => read.mutate(undefined)} />}
      wideActions={unread > 0 && <Button small variant="secondary" busy={read.isPending} onClick={() => read.mutate(undefined)}>{t("markAllRead")}</Button>}
    >
      <Loaded query={query}>
        {(rows) => {
          if (!rows.length) return <Empty title={t("noNotificationsTitle")} body={t("noNotificationsBody")} />;
          const groups: [Key, Notification[]][] = [
            ["notifToday", rows.filter((n) => new Date(n.created_at).toDateString() === today)],
            ["notifEarlier", rows.filter((n) => new Date(n.created_at).toDateString() !== today)],
          ];
          return groups.map(([label, list]) => list.length > 0 && (
            <section key={label} className="mb-6 max-md:mb-0 max-md:pt-4">
              <h2 className="eyebrow mb-2 text-[13px] font-semibold text-muted">{t(label)}</h2>
              <ul className="card rows divide-y divide-line overflow-hidden">
                {list.map((n) => {
                  const item = describe(n, t);
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        className={`press flex w-full items-start gap-3 p-4 text-left hover:bg-surface-alt max-md:p-3 ${n.read ? "" : "bg-brand-soft/40 max-md:bg-brand-soft/55"}`}
                        onClick={() => {
                          if (!n.read) read.mutate(n.id);
                          router.push(item.href);
                        }}
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-lg text-brand-ink max-md:h-12 max-md:w-12 max-md:rounded-full max-md:text-[19px] ${phone ? kindTint[n.kind] ?? "" : ""}`}><Icon name={item.icon} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{t(item.title)}</span>
                          <span className="line-clamp-2 text-muted">{item.body}</span>
                          <span className="text-[12px] text-hint">{timeAgo(n.created_at, t)}</span>
                        </span>
                        {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ));
        }}
      </Loaded>
    </Screen>
  );
}
