"use client";

import { PrivateAddress, TravelDistance } from "@/components/location";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, ViewTransition, type ReactNode } from "react";
import { Fresh, useCategories, useMe, usePhone, useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Screen } from "@/components/shell/shell";
import { Animation, Avatar, Badge, Button, Confirm, Empty, Field, Icon, Input, LinkButton, Loaded, Modal, SkeletonList, Stars, Textarea } from "@/components/ui";
import { TopUpModal } from "@/components/wallet/money-forms";
import { api } from "@/lib/api";
import { errorCode } from "@/lib/api/errors";
import type { Bid, Me, Task } from "@/lib/api/types";
import { amount, date, duration, taka, timeAgo } from "@/lib/format";
import { commissionOn, deliveryPresets, hasContactInfo, task as rules } from "@/lib/rules";
import { DisputePanel } from "./dispute";
import { LivePanel, MessageButton } from "./live";
import { bidStatus, CategoryIcon, categoryName, place, TaskStatus } from "./shared";

export function TaskPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const { t } = useT();
  const me = useMe();
  const client = useQueryClient();
  // The row from the list shows at once, so its photo can grow into place.
  const task = useQuery({ queryKey: ["tasks", "one", taskId, me.data?.id], queryFn: () => api.task(taskId), enabled: !me.isPending, placeholderData: () => listed(client, taskId) });
  return (
    <Screen title={t("taskDetailTitle")} back="/" plain>
      <Loaded query={task}>
        {(data) =>
          data ? (
            <Fresh><Detail task={data} me={me.data ?? null} /></Fresh>
          ) : (
            <Empty title={t("taskNotFound")}>
              <LinkButton href="/">{t("browseTasks")}</LinkButton>
            </Empty>
          )
        }
      </Loaded>
    </Screen>
  );
}

/** This task as a list on screen already holds it. */
function listed(client: QueryClient, id: string) {
  type Rows = (Task | { task: Task })[] | { pages?: { rows: Task[] }[] };
  for (const [, data] of client.getQueriesData<Rows>({ queryKey: ["tasks"] })) {
    const rows = Array.isArray(data) ? data.map((row) => ("task" in row ? row.task : row)) : data?.pages?.flatMap((page) => page.rows);
    const found = rows?.find((row) => row?.id === id);
    if (found) return found;
  }
}

/** A large first photo, the rest as thumbnails; each opens full size. */
function Gallery({ task, photos }: { task: Task; photos: string[] }) {
  if (!photos.length) return null;
  const [lead, ...rest] = photos;
  return (
    <div className="space-y-3">
      <a href={lead} target="_blank" rel="noreferrer" className="group block aspect-[4/3] overflow-hidden rounded-2xl shadow-card sm:aspect-[16/9]">
        <ViewTransition name={`task-photo-${task.id}`} share="morph" default="none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lead} alt={task.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        </ViewTransition>
      </a>
      {rest.length > 0 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto">
          {rest.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="press h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={task.title} className="h-full w-full object-cover" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Detail({ task, me }: { task: Task; me: Me | null }) {
  const { t, lang } = useT();
  const router = useRouter();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  const isPoster = me?.id === task.poster_id;
  const isHelper = !!me && me.id === task.helper_id;
  const bids = useQuery({ queryKey: ["tasks", "bids", task.id, me?.id], queryFn: () => api.bids(task.id), enabled: !!me });
  const mine = bids.data?.find((b) => b.helper_id === me?.id);
  const photos = task.photos.map((p) => api.photoUrl("task-photos", p)!);
  const phone = usePhone();

  if (phone) return <PhoneDetail task={task} me={me} mine={mine} bids={bids} photos={photos} />;

  return (
    <>
      <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink">
        <Icon name="chevron_left" /> {t("back")}
      </button>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <article className="card p-5 sm:p-7">
            {photos.length > 0 && <div className="mb-5"><Gallery task={task} photos={photos} /></div>}
            <div className="flex items-start gap-4">
              <CategoryIcon category={category} className="h-16 w-16 border border-line text-[44px]" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <TaskStatus task={task} />
                  {task.payment_type === "wallet" && <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>}
                </div>
                <h1 className="mt-2 text-2xl font-extrabold break-words">{task.title}</h1>
                <p className="mt-1 text-muted"><span className="text-base font-bold text-brand-ink">{categoryName(category, lang)}</span> · {timeAgo(task.created_at, t)}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-y border-line py-4 text-muted">
              <span className="flex items-center gap-1.5"><Icon name="pin" />{place(task)}</span>
              {!isPoster && task.distance_km != null && <span className="font-semibold text-brand-ink">{t("kmFromYou", { km: task.distance_km })}</span>}
              <Link href={`/people/${task.poster_id}`} className="flex items-center gap-1.5 hover:text-ink"><Icon name="user" />{t("postedBy", { name: task.poster?.full_name ?? "" })}</Link>
              <span className="flex items-center gap-1.5"><Icon name="calendar" />{date(task.created_at, lang)}</span>
            </div>
            <h2 className="mt-5 mb-1.5 font-semibold">{t("descriptionTitle")}</h2>
            <p className="break-words whitespace-pre-line">{task.description}</p>
          </article>

          {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <TravelDistance task={task} poster={isPoster} />}
          {(isPoster || isHelper) && <MessageButton task={task} me={me!} />}
          {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <LivePanel task={task} me={me!} />}
          {(isPoster || isHelper) && <PrivateAddress taskId={task.id} />}
          {(isPoster || isHelper) && <DisputePanel task={task} me={me!} />}

          <section className="card p-5 sm:p-7">
            <h2 className="mb-4 text-xl font-bold">{t("bidsTitle", { count: task.bids_count })}</h2>
            {isPoster ? (
              <Loaded query={bids} skeleton={<SkeletonList rows={2} />}>
                {(list) =>
                  list.length ? (
                    <ul className="space-y-3">{list.map((bid) => <BidRow key={bid.id} bid={bid} task={task} lowest={list.length > 1 && bid.amount === list[0].amount} />)}</ul>
                  ) : (
                    <p className="text-muted">{t("noBidsYet")}</p>
                  )
                }
              </Loaded>
            ) : (
              <p className="text-muted">{t("bidsPrivate", { count: task.bids_count })}</p>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <p className="text-[13px] font-semibold text-muted">{t(task.agreed_amount ? "agreedCaption" : "budgetCaption")}</p>
            <p className="text-4xl font-extrabold">{taka(task.agreed_amount ?? task.budget)}</p>
            {task.status !== "cancelled" && <Progress task={task} />}
          </div>
          <Actions task={task} me={me} mine={mine} />
        </aside>
      </div>
    </>
  );
}

type BidsQuery = { data: Bid[] | undefined; isError: boolean; refetch: () => unknown };

/** The app's task page: one column, with the next step pinned to the bottom. */
function PhoneDetail({ task, me, mine, bids, photos }: { task: Task; me: Me | null; mine?: Bid; bids: BidsQuery; photos: string[] }) {
  const { t, lang } = useT();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  const percent = useSettings().data?.commission_percent ?? 10;
  const showError = useShowError();
  const step = useMutation({ mutationFn: (run: () => Promise<void>) => run(), onError: showError });
  const [bidding, setBidding] = useState(false);
  const [rating, setRating] = useState(false);

  const isPoster = me?.id === task.poster_id;
  const isHelper = !!me && me.id === task.helper_id;
  const visitor = !isPoster && !isHelper;
  const frozen = task.disputed;
  const price = task.agreed_amount ?? task.budget;
  const net = price - (task.payment_type === "wallet" ? commissionOn(price, percent) : 0);
  const helperName = task.helper?.full_name ?? "";
  const posterName = task.poster?.full_name ?? "";
  const reviewed = isPoster ? task.poster_reviewed : task.helper_reviewed;
  const rateTitle = isPoster ? t("rateHelper", { name: helperName }) : t("ratePoster");

  // The one main action, if this viewer has one now.
  let action: ReactNode = null;
  const canBid = !me || me.profile.role === "helper" || (me.profile.role === "both" && me.profile.active_mode === "helper");
  if (visitor && canBid && task.status === "open" && !mine) {
    action = me && !me.profile.verified ? (
      <LinkButton className="w-full" href="/verify"><Icon name="scan_face" />{t("verifyToBid")}</LinkButton>
    ) : me ? (
      <Button className="w-full" onClick={() => setBidding(true)}><Icon name="bid" />{t("placeBid")}</Button>
    ) : (
      <LinkButton className="w-full" href={`/login?next=/tasks/${task.id}`}><Icon name="bid" />{t("signInToBid")}</LinkButton>
    );
  } else if (isHelper && task.status === "assigned" && !frozen) {
    action = <Button className="w-full" busy={step.isPending} onClick={() => step.mutate(() => api.startWork(task.id))}><Icon name="zap" />{t("startWork")}</Button>;
  } else if (isHelper && task.status === "in_progress" && !task.work_done && !frozen) {
    action = <Button className="w-full" busy={step.isPending} onClick={() => step.mutate(() => api.markDone(task.id))}><Icon name="check_circle" />{t("markDone")}</Button>;
  } else if (isPoster && task.status === "in_progress" && task.work_done && !frozen) {
    action = (
      <ConfirmAction
        icon="hand_coins"
        label={task.payment_type === "wallet" ? t("releasePayment", { amount: amount(price) }) : t("releaseCash")}
        title={t("releaseTitle")}
        body={task.payment_type === "wallet" ? t("releaseBodyFee", { amount: amount(price), name: helperName, net: amount(net), percent }) : t("releaseBodyCash", { name: helperName, amount: amount(price) })}
        run={() => api.releasePayment(task.id)}
        done={t("paymentReleasedToast")}
      />
    );
  } else if (!visitor && task.status === "completed" && !reviewed) {
    action = <Button className="w-full" onClick={() => setRating(true)}><Icon name="star_filled" />{rateTitle}</Button>;
  }

  const note =
    isPoster && task.status === "assigned" ? t("waitingForHelper", { name: helperName })
    : isPoster && task.status === "in_progress" && !task.work_done ? t("helperWorking", { name: helperName })
    : isHelper && task.status === "in_progress" && task.work_done ? t("waitingForPayment")
    : null;

  return (
    <div className="space-y-5 pt-2">
      <div className="rise">
        <div className="flex items-center gap-3">
          <CategoryIcon category={category} className="h-14 w-14 border border-line text-[38px]" />
          <span className="min-w-0 flex-1 text-base leading-tight font-bold">{categoryName(category, lang)}</span>
          <TaskStatus task={task} />
        </div>
        <h2 className="mt-3 text-2xl leading-tight font-extrabold break-words">{task.title}</h2>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-muted">
          <span className="flex items-center gap-1"><Icon name="pin" />{place(task)}</span>
          {!isPoster && task.distance_km != null && <span className="font-semibold text-brand-ink">{t("kmFromYou", { km: task.distance_km })}</span>}
          <span className="flex items-center gap-1"><Icon name="clock" />{timeAgo(task.created_at, t)}</span>
        </p>
        <Person id={task.poster_id} name={posterName} caption={t("postedBy", { name: posterName })} />
      </div>

      <Gallery task={task} photos={photos} />

      <div className="rise flex items-center gap-3 rounded-3xl border border-brand/30 bg-linear-to-r from-brand-soft to-surface p-4" style={{ "--i": 1 } as React.CSSProperties}>
        <div className="flex-1">
          <p className="text-[12.5px] text-muted">{t(task.agreed_amount ? "agreedCaption" : "budgetCaption")}</p>
          <p className="text-[30px] leading-tight font-extrabold text-brand-ink">{taka(price)}</p>
        </div>
        {task.payment_type === "wallet" && <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>}
      </div>

      <Block title={t("descriptionTitle")}>
        <p className="break-words whitespace-pre-line">{task.description}</p>
      </Block>

      {task.status !== "open" && task.status !== "cancelled" && (
        <Block title={t("progressTitle")}>
          <Progress task={task} />
        </Block>
      )}

      {task.helper_id && !isHelper && isPoster && (
        <Block title={t("hiredHelper")}>
          <Person id={task.helper_id} name={helperName} />
        </Block>
      )}

      {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <TravelDistance task={task} poster={isPoster} />}
      {(isPoster || isHelper) && <MessageButton task={task} me={me!} />}
      {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <LivePanel task={task} me={me!} />}
      {(isPoster || isHelper) && <PrivateAddress taskId={task.id} />}
      {(isPoster || isHelper) && <DisputePanel task={task} me={me!} />}

      {isPoster && task.status === "open" && (
        <Block title={t("bidsTitle", { count: task.bids_count })}>
          <Loaded query={bids} skeleton={<SkeletonList rows={2} />}>
            {(list) =>
              list.length ? (
                <ul className="space-y-3">{list.map((bid) => <BidRow key={bid.id} bid={bid} task={task} lowest={list.length > 1 && bid.amount === list[0].amount} />)}</ul>
              ) : (
                <Note icon="hourglass">{t("noBidsYet")}</Note>
              )
            }
          </Loaded>
        </Block>
      )}

      {note && !frozen && <Note icon="hourglass">{note}</Note>}
      {isHelper && task.status !== "completed" && task.status !== "cancelled" && task.payment_type === "wallet" && <Note icon="hand_coins">{t("youReceive", { amount: amount(net), percent })}</Note>}
      {!visitor && task.status === "completed" && reviewed && <Note icon="check_circle">{t("reviewed")}</Note>}

      {visitor && mine && (
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{t("yourBid")}</h2>
            <Badge tone={bidStatus[mine.status][1]} dot>{t(bidStatus[mine.status][0])}</Badge>
          </div>
          <BidSummary bid={mine} />
          {mine.status === "pending" && task.status === "open" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="soft" small onClick={() => setBidding(true)}><Icon name="edit" />{t("editBid")}</Button>
              <ConfirmAction small icon="trash" label={t("withdrawBid")} variant="danger" danger title={t("withdrawBidTitle")} body={t("withdrawBidBody")} run={() => api.withdrawBid(mine.id)} done={t("bidWithdrawn")} />
            </div>
          )}
        </section>
      )}
      {visitor && !mine && task.status === "open" && <Note icon="lock">{t("bidsPrivate", { count: task.bids_count })}</Note>}

      {isPoster && task.status === "open" && <LinkButton href={`/tasks/${task.id}/edit`} variant="secondary" className="w-full"><Icon name="edit" />{t("editTask")}</LinkButton>}
      {isPoster && (task.status === "open" || task.status === "assigned") && !frozen && (
        <ConfirmAction icon="trash" label={t("cancelTask")} variant="danger" danger title={t("cancelTaskTitle")} body={t("cancelTaskBody")} run={() => api.cancelTask(task.id)} done={t("taskCancelled")} />
      )}

      {action && (
        <>
          <div className="h-14" />
          <div className="glass fixed inset-x-0 bottom-0 z-30 border-t border-line px-6 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">{action}</div>
        </>
      )}
      {bidding && <BidForm task={task} bid={mine} onClose={() => setBidding(false)} />}
      {rating && !reviewed && (
        <Modal open onClose={() => setRating(false)} title={rateTitle}>
          <ReviewForm bare task={task} title={rateTitle} />
        </Modal>
      )}
    </div>
  );
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-2 text-base font-semibold">{title}</h2>
    {children}
  </section>
);

const Note = ({ icon, children }: { icon: string; children: ReactNode }) => (
  <p className="flex items-center gap-3 rounded-2xl bg-surface-alt p-3">
    <Icon name={icon} className="text-[19px] text-brand-ink" />
    <span className="flex-1">{children}</span>
  </p>
);

function Person({ id, name, caption }: { id: string; name: string; caption?: string }) {
  return (
    <Link href={`/people/${id}`} className="press mt-3 flex items-center gap-2 first:mt-0">
      <Avatar name={name} className="h-9 w-9" />
      <span className="flex-1 text-[12.5px] font-semibold">{caption ?? name}</span>
      <Icon name="chevron_right" className="text-muted" />
    </Link>
  );
}

function BidSummary({ bid }: { bid: Bid }) {
  const { t } = useT();
  return (
    <>
      <p className="flex items-center gap-3">
        <span className="text-xl font-bold text-brand-ink">{taka(bid.amount)}</span>
        <span className="flex items-center gap-1 text-[12.5px] text-muted"><Icon name="clock" />{t("deliveryIn", { time: duration(bid.delivery_hours, t) })}</span>
      </p>
      {bid.message && <p className="mt-1 break-words text-muted">{bid.message}</p>}
    </>
  );
}

function Progress({ task }: { task: Task }) {
  const { t } = useT();
  const steps = ["stepPosted", "stepAssigned", "stepWorking", "stepDone", "stepPaid"] as const;
  const reached = task.status === "completed" ? 4 : task.work_done ? 3 : task.status === "in_progress" ? 2 : task.status === "assigned" ? 1 : 0;
  return (
    <ol className="isolate mt-5 flex" aria-label={t("progressTitle")}>
      {steps.map((step, i) => (
        <li key={step} aria-current={i === reached ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-1.5 text-center">
          {i > 0 && <span className={`absolute top-3 right-1/2 h-0.5 w-full ${i <= reached ? "bg-brand" : "bg-line"}`} />}
          <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full text-xs ${i <= reached ? "bg-brand text-on-brand" : "bg-surface-alt text-hint"}`}>
            <Icon name={i <= reached ? "check" : "circle_filled"} />
          </span>
          <span className={`text-[11px] font-medium ${i <= reached ? "" : "text-muted"}`}>{t(step)}</span>
        </li>
      ))}
    </ol>
  );
}

function Panel({ children, title }: { children?: ReactNode; title?: ReactNode }) {
  return (
    <div className="card space-y-3 p-5">
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}

/** A button that asks first, then runs the change. */
function ConfirmAction({ label, variant = "primary", title, body, run, done, danger, icon, small }: { label: ReactNode; variant?: "primary" | "secondary" | "danger"; title: string; body: ReactNode; run: () => Promise<void>; done?: string; danger?: boolean; icon?: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const showError = useShowError();
  const change = useMutation({
    mutationFn: run,
    onSuccess: () => {
      setOpen(false);
      if (done) toast(done);
    },
    onError: showError,
  });
  return (
    <>
      <Button className="w-full" variant={variant} small={small} onClick={() => setOpen(true)}>{icon && <Icon name={icon} />}{label}</Button>
      <Confirm icon={icon} open={open} onClose={() => setOpen(false)} title={title} body={body} danger={danger} busy={change.isPending} onConfirm={() => change.mutate()} />
    </>
  );
}

function Actions({ task, me, mine }: { task: Task; me: Me | null; mine?: Bid }) {
  const { t } = useT();
  const showError = useShowError();
  const percent = useSettings().data?.commission_percent ?? 10;
  const step = useMutation({ mutationFn: (run: () => Promise<void>) => run(), onError: showError });
  const [bidding, setBidding] = useState(false);
  const isPoster = me?.id === task.poster_id;
  const isHelper = !!me && me.id === task.helper_id;
  const price = task.agreed_amount ?? task.budget;
  const net = price - (task.payment_type === "wallet" ? commissionOn(price, percent) : 0);
  const helperName = task.helper?.full_name ?? "";
  const frozen = task.disputed;

  const hired = isPoster && task.helper_id && (
    <Link href={`/people/${task.helper_id}`} className="card flex items-center gap-3 p-4">
      <Avatar name={helperName} />
      <span className="flex-1"><span className="block text-[12.5px] text-muted">{t("hiredHelper")}</span><span className="font-semibold">{helperName}</span></span>
      <Icon name="chevron_right" className="text-muted" />
    </Link>
  );
  const review = task.status === "completed" && (isPoster || isHelper) && (
    (isPoster ? task.poster_reviewed : task.helper_reviewed) ? (
      <Panel><p className="flex items-center gap-2 font-semibold text-success"><Icon name="check_circle" />{t("reviewed")}</p></Panel>
    ) : (
      <ReviewForm task={task} title={isPoster ? t("rateHelper", { name: helperName }) : t("ratePoster")} />
    )
  );

  if (isPoster) {
    return (
      <>
        {hired}
        {task.status === "assigned" && !frozen && <Panel title={t("waitingForHelper", { name: helperName })} />}
        {task.status === "in_progress" && !task.work_done && !frozen && <Panel title={t("helperWorking", { name: helperName })} />}
        {task.status === "in_progress" && task.work_done && !frozen && (
          <Panel title={t("notifCompletedTitle")}>
            {task.payment_type === "wallet" && <p className="text-[13px] text-muted">{t("helperReceives", { amount: amount(net), percent })}</p>}
            <ConfirmAction
              label={task.payment_type === "wallet" ? t("releasePayment", { amount: amount(price) }) : t("releaseCash")}
              title={t("releaseTitle")}
              body={task.payment_type === "wallet" ? t("releaseBodyFee", { amount: amount(price), name: helperName, net: amount(net), percent }) : t("releaseBodyCash", { name: helperName, amount: amount(price) })}
              run={() => api.releasePayment(task.id)}
              done={t("paymentReleasedToast")}
            />
          </Panel>
        )}
        {review}
        {task.status === "open" && <LinkButton href={`/tasks/${task.id}/edit`} variant="secondary" className="w-full"><Icon name="edit" />{t("editTask")}</LinkButton>}
        {(task.status === "open" || task.status === "assigned") && !frozen && (
          <ConfirmAction label={t("cancelTask")} variant="danger" danger title={t("cancelTaskTitle")} body={t("cancelTaskBody")} run={() => api.cancelTask(task.id)} done={t("taskCancelled")} />
        )}
      </>
    );
  }

  if (isHelper) {
    return (
      <>
        {task.status !== "completed" && task.status !== "cancelled" && task.payment_type === "wallet" && <Panel><p className="text-muted">{t("youReceive", { amount: amount(net), percent })}</p></Panel>}
        {task.status === "assigned" && !frozen && <Button className="w-full" busy={step.isPending} onClick={() => step.mutate(() => api.startWork(task.id))}>{t("startWork")}</Button>}
        {task.status === "in_progress" && !task.work_done && !frozen && <Button className="w-full" busy={step.isPending} onClick={() => step.mutate(() => api.markDone(task.id))}>{t("markDone")}</Button>}
        {task.status === "in_progress" && task.work_done && !frozen && <Panel title={t("waitingForPayment")} />}
        {review}
      </>
    );
  }

  // Anyone else: bid while the task is open.
  return (
    <>
      {mine && (
        <Panel title={t("yourBid")}>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-extrabold">{taka(mine.amount)}</span>
            <Badge tone={bidStatus[mine.status][1]}>{t(bidStatus[mine.status][0])}</Badge>
          </div>
          <p className="text-muted">{t("deliveryIn", { time: duration(mine.delivery_hours, t) })}</p>
          {mine.message && <p className="break-words">{mine.message}</p>}
          {mine.status === "pending" && task.status === "open" && (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" small onClick={() => setBidding(true)}>{t("editBid")}</Button>
              <ConfirmAction label={t("withdrawBid")} variant="danger" danger title={t("withdrawBidTitle")} body={t("withdrawBidBody")} run={() => api.withdrawBid(mine.id)} done={t("bidWithdrawn")} />
            </div>
          )}
        </Panel>
      )}
      {!mine && task.status === "open" && (me && (me.profile.role === "seeker" || (me.profile.role === "both" && me.profile.active_mode === "seeker")) ? null : me && !me.profile.verified ? (
        <LinkButton className="w-full" href="/verify"><Icon name="scan_face" />{t("verifyToBid")}</LinkButton>
      ) : me ? (
        <Button className="w-full" onClick={() => setBidding(true)}><Icon name="bid" />{t("placeBid")}</Button>
      ) : (
        <LinkButton className="w-full" href={`/login?next=/tasks/${task.id}`}>{t("signInToBid")}</LinkButton>
      ))}
      {bidding && <BidForm task={task} bid={mine} onClose={() => setBidding(false)} />}
    </>
  );
}

function BidForm({ task, bid, onClose }: { task: Task; bid?: Bid; onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const percent = useSettings().data?.commission_percent ?? 10;
  const [price, setPrice] = useState(String(bid?.amount ?? task.budget));
  const [hours, setHours] = useState(String(bid?.delivery_hours ?? 24));
  const [message, setMessage] = useState(bid?.message ?? "");
  const value = Number(price);
  const delivery = Number(hours);
  const priceError = value < rules.budgetMin || value > rules.budgetMax ? t("errorBudgetRange", { min: rules.budgetMin, max: amount(rules.budgetMax) }) : undefined;
  const hoursError = delivery < rules.minDeliveryHours || delivery > rules.maxDeliveryHours ? t("errorDeliveryRange") : undefined;
  const messageError = hasContactInfo(message) ? t("errorContactInfo") : undefined;
  const send = useMutation({
    mutationFn: () => (bid ? api.updateBid(bid.id, value, delivery, message) : api.placeBid(task.id, value, delivery, message)),
    onSuccess: () => {
      toast(t(bid ? "bidUpdated" : "bidSent"));
      onClose();
    },
    onError: showError,
  });
  const valid = !priceError && !hoursError && !messageError;
  return (
    <Modal open onClose={onClose} title={t(bid ? "editBid" : "placeBid")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) send.mutate(); }}>
        <Field label={t("bidAmountLabel")} error={price ? priceError : undefined} hint={task.payment_type === "wallet" && !priceError ? t("youReceive", { amount: amount(value - commissionOn(value, percent)), percent }) : undefined}>
          <Input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("deliveryLabel")}</span>
          <div className="mb-2 flex flex-wrap gap-2">
            {deliveryPresets.map((h) => (
              <button key={h} type="button" onClick={() => setHours(String(h))} className={`chip ${delivery === h ? "chip-on" : ""}`}>{duration(h, t)}</button>
            ))}
          </div>
          <Field label={t("customHours")} error={hoursError}>
            <Input inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))} />
          </Field>
        </div>
        <Field label={t("bidMessageLabel")} hint={t("noContactHint")} error={messageError}>
          <Textarea maxLength={rules.bidMessageMax} placeholder={t("bidMessageHint")} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" busy={send.isPending} disabled={!valid}>{t(bid ? "updateBid" : "submitBid")}</Button>
      </form>
    </Modal>
  );
}

function BidRow({ bid, task, lowest }: { bid: Bid; task: Task; lowest: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [confirming, setConfirming] = useState(false);
  const [shortfall, setShortfall] = useState(0);
  const name = bid.helper?.full_name ?? "";
  const accept = useMutation({
    mutationFn: () => api.acceptBid(bid.id),
    onSuccess: () => {
      setConfirming(false);
      toast(t("bidAcceptedToast", { name }));
    },
    onError: async (error) => {
      if (errorCode(error) !== "insufficient_balance") return showError(error);
      setConfirming(false);
      setShortfall(Math.max(1, bid.amount - (await api.wallet()).balance));
    },
  });
  // One request serves every row (same key).
  const spot = useQuery({ queryKey: ["tasks", "bid-locations", task.id], queryFn: () => api.bidLocations(task.id), retry: false }).data?.find((l) => l.bid_id === bid.id);
  const where = spot && [
    (spot.area ?? spot.district) && t("nearPlace", { place: spot.area ?? spot.district ?? "" }),
    spot.distance_km != null && t("kmAway", { km: spot.distance_km }),
  ].filter(Boolean).join(" · ");
  const nearby = where && <p className="flex items-center gap-1 text-[12.5px] font-semibold text-brand-ink"><Icon name="pin" />{where}</p>;
  const phone = usePhone();
  const dialogs = (
    <>
      <Confirm icon="shield_check" open={confirming} onClose={() => setConfirming(false)} title={t("acceptBidTitle", { name })} body={t(task.payment_type === "wallet" ? "acceptBidEscrow" : "acceptBidCash", { amount: amount(bid.amount) })} busy={accept.isPending} onConfirm={() => accept.mutate()} />
      {shortfall > 0 && (
        <>
          <p className="mt-3 rounded-xl bg-warning/10 p-3 text-[13px]">{t("needMoreBalance", { amount: amount(shortfall) })}</p>
          <TopUpModal open suggested={shortfall} onClose={() => setShortfall(0)} />
        </>
      )}
    </>
  );
  if (phone) {
    return (
      <li className={`rounded-2xl border bg-surface p-4 ${lowest ? "border-brand" : "border-line"}`}>
        <div className="flex items-center gap-2">
          <Link href={`/people/${bid.helper_id}`} className="flex min-w-0 flex-1 items-center gap-2">
            <Avatar name={name} src={api.photoUrl("avatars", bid.helper?.photo_path)} className="h-9 w-9" />
            <span className="min-w-0 text-[12.5px]">
              <span className="flex items-center gap-1 font-semibold">{name}{bid.helper?.verified && <Icon name="badge_check" className="text-info" label={t("verifiedBadge")} />}</span>
              <span className="block text-muted">{bid.helper?.rating ? t("helperStats", { rating: bid.helper.rating, jobs: bid.helper.completed_jobs }) : t("newHelper")}</span>
            </span>
          </Link>
          {lowest && <Badge tone="success">{t("lowestBid")}</Badge>}
        </div>
        {nearby && <div className="mt-2">{nearby}</div>}
        <div className="my-3"><BidSummary bid={bid} /></div>
        {bid.status === "pending" ? (
          <Button small className="w-full" onClick={() => setConfirming(true)}><Icon name="check" />{t("acceptBid")}</Button>
        ) : (
          <Badge tone={bidStatus[bid.status][1]} dot>{t(bidStatus[bid.status][0])}</Badge>
        )}
        {dialogs}
      </li>
    );
  }
  return (
    <li className={`rounded-2xl border p-4 ${bid.status === "accepted" ? "border-success/40 bg-success/5" : "border-line"}`}>
      <div className="flex items-start gap-3">
        <Link href={`/people/${bid.helper_id}`}><Avatar name={name} src={api.photoUrl("avatars", bid.helper?.photo_path)} /></Link>
        <div className="min-w-0 flex-1">
          <Link href={`/people/${bid.helper_id}`} className="flex items-center gap-1 font-semibold hover:underline">
            {name}
            {bid.helper?.verified && <Icon name="badge_check" className="text-info" label={t("verifiedBadge")} />}
          </Link>
          <p className="text-[12.5px] text-muted">
            {bid.helper?.rating ? t("helperStats", { rating: bid.helper.rating, jobs: bid.helper.completed_jobs }) : t("newHelper")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold">{taka(bid.amount)}</p>
          {lowest && task.status === "open" && <Badge tone="success">{t("lowestBid")}</Badge>}
        </div>
      </div>
      {nearby && <div className="mt-3">{nearby}</div>}
      {bid.message && <p className="mt-3 break-words">{bid.message}</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[12.5px] text-muted"><Icon name="clock" />{t("deliveryIn", { time: duration(bid.delivery_hours, t) })}</span>
        {task.status === "open" && bid.status === "pending" ? (
          <Button small onClick={() => setConfirming(true)}>{t("acceptBid")}</Button>
        ) : (
          <Badge tone={bidStatus[bid.status][1]}>{t(bidStatus[bid.status][0])}</Badge>
        )}
      </div>
      {dialogs}
    </li>
  );
}

function ReviewForm({ task, title, bare }: { task: Task; title: string; bare?: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const send = useMutation({ mutationFn: () => api.review(task.id, rating, comment), onSuccess: () => toast(t("reviewThanks")), onError: showError });
  const Wrap = bare ? Bare : Panel;
  return (
    <Wrap title={title}>
      <Animation name="success" className="h-24 w-24" loop={false} />
      <p className="text-center text-muted">{t("reviewTitle")}</p>
      <div className="text-center"><Stars value={rating} onChange={setRating} /></div>
      <Textarea maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("reviewCommentHint")} aria-label={t("reviewCommentHint")} />
      <Button className="w-full" busy={send.isPending} disabled={!rating} onClick={() => send.mutate()}>{t("submitReview")}</Button>
    </Wrap>
  );
}

const Bare = ({ children }: { children?: ReactNode; title?: ReactNode }) => <div className="space-y-3">{children}</div>;
