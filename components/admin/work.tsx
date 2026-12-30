"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Chat, supportItems } from "@/components/inbox/chat";
import { useCategories, useMe, useShowError, useT } from "@/components/providers";
import { bidStatus, categoryName, place, TaskStatus } from "@/components/task/shared";
import { Avatar, Badge, Button, Empty, Icon, Loaded, Modal, PageHeader, Select, SkeletonList } from "@/components/ui";
import { PrivateImages } from "@/components/ui/private-images";
import { api } from "@/lib/api";
import type { ConversationFull, DisputeFull, Task } from "@/lib/api/types";
import { date, dateTime, duration, taka, timeAgo } from "@/lib/format";
import { AdminAction, AdminList, useCan } from "./kit";

export function Tasks() {
  const { t, lang } = useT();
  const router = useRouter();
  return (
    <AdminList<Task>
      name="tasks"
      title={t("navTasks")}
      load={(q) => api.admin.tasks(q)}
      search={t("tasksSearch")}
      filters={[["", t("all")], ["open", t("statusOpen")], ["assigned", t("statusAssigned")], ["in_progress", t("statusInProgress")], ["completed", t("statusCompleted")], ["cancelled", t("statusCancelled")]]}
      onRow={(task) => router.push(`/admin/tasks/${task.id}`)}
      columns={[
        { label: t("colTask"), wide: true, render: (x) => x.title },
        { label: t("colUser"), render: (x) => x.poster?.full_name },
        { label: t("colBudget"), render: (x) => taka(x.agreed_amount ?? x.budget) },
        { label: t("colStatus"), render: (x) => <TaskStatus task={x} /> },
        { label: t("colDate"), render: (x) => date(x.created_at, lang) },
      ]}
    />
  );
}

export function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useT();
  const can = useCan();
  const me = useMe().data;
  const categories = useCategories().data;
  const task = useQuery({ queryKey: ["admin", "task", id], queryFn: () => api.task(id) });
  const bids = useQuery({ queryKey: ["admin", "bids", id], queryFn: () => api.bids(id) });
  return (
    <>
      <PageHeader title={t("taskDetailTitle")} back="/admin/tasks" />
      <Loaded query={task}>
        {(x) =>
          !x ? <Empty title={t("taskNotFound")} /> : (
            <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
              <section className="card space-y-3 p-5">
                <div className="flex flex-wrap items-center gap-2"><TaskStatus task={x} />{x.payment_type === "wallet" && <Badge tone="premium">{t("paymentWallet")}</Badge>}</div>
                <h2 className="text-xl font-bold">{x.title}</h2>
                <p className="whitespace-pre-line">{x.description}</p>
                <p className="text-muted">{categoryName(categories?.find((c) => c.id === x.category_id), lang)} · {place(x)} · {dateTime(x.created_at, lang)}</p>
                <p className="text-2xl font-extrabold">{taka(x.agreed_amount ?? x.budget)}</p>
                <p>{t("postedBy", { name: x.poster?.full_name ?? "" })}{x.helper && ` · ${t("hiredHelper")}: ${x.helper.full_name}`}</p>
                <div className="flex flex-wrap gap-3">
                  {x.photos.map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p} src={api.photoUrl("task-photos", p)!} alt="" className="h-24 w-24 rounded-xl object-cover" />
                  ))}
                </div>
                {can("cancel_tasks") && (me?.details.is_admin || (x.poster_id !== me?.id && x.helper_id !== me?.id)) && !x.disputed && x.status !== "completed" && x.status !== "cancelled" && (
                  <AdminAction label={t("adminCancelTask")} danger body={t("cancelTaskBody")} note={t("userReason")} run={(note) => api.admin.cancelTask(x.id, note)} />
                )}
              </section>
              <section className="card">
                <h2 className="p-4 pb-2 font-semibold">{t("bidsTitle", { count: x.bids_count })}</h2>
                {bids.data?.length ? (
                  <ul className="divide-y divide-line">
                    {bids.data.map((b) => (
                      <li key={b.id} className="p-4">
                        <div className="flex justify-between gap-3"><span className="font-semibold">{b.helper?.full_name}</span><span className="font-bold">{taka(b.amount)}</span></div>
                        {b.message && <p className="text-muted">{b.message}</p>}
                        <div className="mt-1 flex justify-between text-[12px] text-muted"><span>{duration(b.delivery_hours, t)}</span><Badge tone={bidStatus[b.status][1]}>{t(bidStatus[b.status][0])}</Badge></div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="p-4 pt-0 text-muted">{t("emptyList")}</p>}
              </section>
            </div>
          )
        }
      </Loaded>
    </>
  );
}

export function Disputes() {
  const { t, lang } = useT();
  const [open, setOpen] = useState<DisputeFull | null>(null);
  return (
    <>
      <AdminList<DisputeFull>
        name="disputes"
        title={t("navDisputes")}
        load={(q) => api.admin.disputes(q)}
        initial="open"
        filters={[["open", t("filterOpen")], ["resolved", t("filterResolved")], ["", t("all")]]}
        onRow={setOpen}
        columns={[
          { label: t("colTask"), wide: true, render: (d) => d.task.title },
          { label: t("colAmount"), render: (d) => taka(d.task.agreed_amount ?? d.task.budget) },
          { label: t("colStatus"), render: (d) => <Badge tone={d.status === "open" ? "error" : "success"}>{t(`dispute_${d.status}`)}</Badge> },
          { label: t("colDate"), render: (d) => dateTime(d.created_at, lang) },
        ]}
      />
      {open && <DisputeModal dispute={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function DisputeModal({ dispute: d, onClose }: { dispute: DisputeFull; onClose: () => void }) {
  const { t } = useT();
  const can = useCan();
  const me = useMe().data;
  // Nobody but an admin decides their own dispute.
  const decides = can("decide_disputes") && (me?.details.is_admin || (d.task.poster_id !== me?.id && d.task.helper_id !== me?.id));
  const byPoster = d.opened_by === d.task.poster_id;
  const sides = [
    { who: byPoster ? d.task.poster?.full_name : d.task.helper?.full_name, text: d.reason, photos: d.evidence },
    { who: byPoster ? d.task.helper?.full_name : d.task.poster?.full_name, text: d.response, photos: d.response_evidence },
  ];
  const decide = (decision: "refund_poster" | "pay_helper" | "dismissed") => async (note: string) => {
    await api.admin.resolveDispute(d.id, decision, note);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={d.task.title}>
      <p className="mb-4 text-muted">
        {t("postedBy", { name: d.task.poster?.full_name ?? "" })} · {t("hiredHelper")}: {d.task.helper?.full_name} · {taka(d.task.agreed_amount ?? d.task.budget)}
      </p>
      {sides.map((side, i) => (
        <div key={i} className="mb-3 rounded-xl bg-surface-alt p-4">
          <p className="text-[12.5px] font-semibold text-muted">{side.who}</p>
          <p className="whitespace-pre-line">{side.text ?? "—"}</p>
          {can("decide_disputes") ? <PrivateImages bucket="dispute-evidence" paths={side.photos} /> : side.photos.length > 0 && <p className="mt-1 text-[12.5px] text-muted">{t("evidenceAdminOnly")}</p>}
        </div>
      ))}
      {d.admin_note && <p>{t("adminNote")}: {d.admin_note}</p>}
      {d.status === "open" && decides && (
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <AdminAction label={t("resolveDismiss")} note={t("resolveNote")} run={decide("dismissed")} />
          <AdminAction label={t("resolveRefund")} danger note={t("resolveNote")} run={decide("refund_poster")} />
          <AdminAction label={t("resolvePay")} variant="primary" note={t("resolveNote")} run={decide("pay_helper")} />
        </div>
      )}
    </Modal>
  );
}

export function SupportInbox() {
  const { t } = useT();
  const [status, setStatus] = useState("open");
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const list = useQuery({ queryKey: ["admin", "conversations", status, page], queryFn: () => api.admin.conversations({ status, page }), refetchInterval: 20_000 });
  const current = list.data?.rows.find((c) => c.id === selected);
  return (
    <>
      <PageHeader title={t("navSupport")} />
      <div className="mb-4 flex gap-2">
        {([["open", "filterOpen"], ["closed", "filterClosed"], ["", "all"]] as const).map(([value, label]) => (
          <button key={value} type="button" className={`chip ${status === value ? "chip-on" : ""}`} onClick={() => { setStatus(value); setPage(1); setSelected(null); }}>{t(label)}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className={current ? "max-lg:hidden" : ""}>
          <Loaded query={list} skeleton={<SkeletonList />}>
            {({ rows, total }) => rows.length ? (
              <>
                <ul className="card divide-y divide-line overflow-hidden">
                  {rows.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setSelected(c.id)} className={`flex w-full items-center gap-3 p-3 text-left hover:bg-surface-alt ${selected === c.id ? "bg-surface-alt" : ""}`}>
                        <Avatar name={c.user?.full_name ?? "?"} src={api.photoUrl("avatars", c.user?.photo_path)} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{c.user?.full_name}</span>
                          <span className="block truncate text-[13px] text-muted">{c.last_message}</span>
                          <span className="text-[11px] text-hint">{timeAgo(c.last_message_at, t)}</span>
                        </span>
                        {c.staff_unread > 0 && <span className="badge bg-brand text-on-brand">{c.staff_unread}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                {total > rows.length && (
                  <div className="mt-3 flex justify-between">
                    <Button small variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>{t("previousPage")}</Button>
                    <Button small variant="secondary" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>{t("nextPage")}</Button>
                  </div>
                )}
              </>
            ) : <Empty animation="chat" title={t("emptyList")} />}
          </Loaded>
        </div>
        {current ? <Thread conversation={current} onBack={() => setSelected(null)} /> : <div className="card grid min-h-64 place-items-center text-muted max-lg:hidden">{t("pickConversation")}</div>}
      </div>
    </>
  );
}

function Thread({ conversation: c, onBack }: { conversation: ConversationFull; onBack: () => void }) {
  const { t } = useT();
  const showError = useShowError();
  const me = useMe().data?.id;
  const messages = useQuery({ queryKey: ["admin", "messages", c.id], queryFn: () => api.messages(c.id), refetchInterval: 15_000 }).data ?? [];
  const staff = useQuery({ queryKey: ["admin", "staff"], queryFn: () => api.admin.staff() }).data ?? [];
  const send = useMutation({ mutationFn: (body: string) => api.admin.reply(c.id, body), onError: showError });
  const update = useMutation({ mutationFn: (v: { status: "open" | "closed"; assignee?: string }) => api.admin.updateConversation(c.id, v.status, v.assignee), onError: showError });
  useEffect(() => {
    if (c.staff_unread) void api.markSupportRead(c.id).catch(() => {});
  }, [c.id, c.staff_unread]);
  return (
    <section className="card flex h-[70dvh] min-h-96 flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <button type="button" className="btn-ghost rounded-lg p-2 lg:hidden" onClick={onBack} aria-label={t("back")}><Icon name="chevron_left" /></button>
        <a href={`/admin/users/${c.user_id}`} className="flex-1 font-semibold hover:underline">{c.user?.full_name}</a>
        <Select className="input-sm !w-auto" aria-label={t("assignTo")} value={c.assigned_to ?? ""} onChange={(e) => e.target.value && update.mutate({ status: c.status, assignee: e.target.value })}>
          <option value="" disabled>{t("unassigned")}</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}{s.id === me ? " ✓" : ""}</option>)}
        </Select>
        <Button small variant="secondary" busy={update.isPending} onClick={() => update.mutate({ status: c.status === "open" ? "closed" : "open" })}>{t(c.status === "open" ? "closeConversation" : "reopenConversation")}</Button>
      </header>
      <Chat messages={supportItems(messages, true, t("supportTeam"))} placeholder={t("supportPlaceholder")} busy={send.isPending} onSend={(body) => send.mutateAsync(body)} />
    </section>
  );
}
