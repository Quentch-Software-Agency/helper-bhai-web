"use client";

import { PrivateAddress, TravelDistance } from "@/components/location";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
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
import { bidStatus, CategoryGlyph, categoryName, place, TaskStatus } from "./shared";

export function TaskPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const { t } = useT();
  const me = useMe();
  const task = useQuery({ queryKey: ["tasks", "one", taskId, me.data?.id], queryFn: () => api.task(taskId), enabled: !me.isPending });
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
      <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">
        <Icon name="chevron_left" /> {t("back")}
      </button>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div className="space-y-8">
          <article>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                <CategoryGlyph category={category ?? { icon: "cat_other" }} />
                {categoryName(category, lang)}
              </span>
              <TaskStatus task={task} />
              {task.payment_type === "cash" ? <Badge><Icon name="cash" />{t("cashPayment")}</Badge> : <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>}
              <span className="text-xs text-muted">{timeAgo(task.created_at, t)}</span>
            </div>
            <h1 className="mt-2 text-3xl font-bold break-words">{task.title}</h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-y border-line py-3 text-muted">
              <span className="flex items-center gap-1.5"><Icon name="pin" />{place(task)}</span>
              {!isPoster && task.distance_km != null && <span className="font-semibold text-brand-ink">{t("kmFromYou", { km: task.distance_km })}</span>}
              <Link href={`/people/${task.poster_id}`} className="flex items-center gap-1.5 hover:text-ink"><Icon name="user" />{t("postedBy", { name: task.poster?.full_name ?? "" })}</Link>
              <span className="flex items-center gap-1.5"><Icon name="calendar" />{date(task.created_at, lang)}</span>
            </div>
            <h2 className="mt-6 mb-1.5 text-base font-bold">{t("descriptionTitle")}</h2>
            <p className="max-w-prose text-base break-words whitespace-pre-line">{task.description}</p>
            {photos.length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
                {photos.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={task.title} className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            )}
          </article>

          {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <TravelDistance task={task} poster={isPoster} />}
          {(isPoster || isHelper) && <MessageButton task={task} me={me!} />}
          {(isPoster || isHelper) && (task.status === "assigned" || task.status === "in_progress") && <LivePanel task={task} me={me!} />}
          {(isPoster || isHelper) && <PrivateAddress taskId={task.id} />}
          {(isPoster || isHelper) && <DisputePanel task={task} me={me!} />}

          <section className="section">
            <h2 className="mb-3 text-xl font-bold">{t("bidsTitle", { count: task.bids_count })}</h2>
            {isPoster ? (
              <Loaded query={bids} skeleton={<SkeletonList rows={2} />}>
                {(list) =>
                  list.length ? (
                    <ul className="rows">{list.map((bid) => <BidRow key={bid.id} bid={bid} task={task} lowest={list.length > 1 && bid.amount === list[0].amount} />)}</ul>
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

        {/* The deal: price, progress and the next step. */}
        <aside className="on-navy space-y-5 rounded p-6 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-semibold text-muted">{t(task.agreed_amount ? "agreedCaption" : "budgetCaption")}</p>
            <p className="money text-5xl font-bold">{taka(task.agreed_amount ?? task.budget)}</p>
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
        <div className="flex items-center gap-2">
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold text-muted">
            <CategoryGlyph category={category ?? { icon: "cat_other" }} />
            <span className="truncate">{categoryName(category, lang)}</span>
          </span>
          <TaskStatus task={task} />
        </div>
        <h2 className="mt-2 text-2xl font-bold break-words">{task.title}</h2>
        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1"><Icon name="pin" />{place(task)}</span>
          {!isPoster && task.distance_km != null && <span className="font-semibold text-brand-ink">{t("kmFromYou", { km: task.distance_km })}</span>}
          <span className="flex items-center gap-1"><Icon name="clock" />{timeAgo(task.created_at, t)}</span>
        </p>
        <Person id={task.poster_id} name={posterName} caption={t("postedBy", { name: posterName })} />
      </div>

      {photos.length > 0 && (
        <div className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6">
          {photos.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={task.title} className="h-[200px] w-[280px] rounded object-cover" />
            </a>
          ))}
        </div>
      )}

      <div className="on-navy rise flex items-end justify-between gap-3 rounded p-4" style={{ "--i": 1 } as React.CSSProperties}>
        <div>
          <p className="text-xs text-muted">{t(task.agreed_amount ? "agreedCaption" : "budgetCaption")}</p>
          <p className="money text-4xl font-bold">{taka(price)}</p>
        </div>
        <span className="pb-1.5">{task.payment_type === "cash" ? <Badge><Icon name="cash" />{t("cashPayment")}</Badge> : <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>}</span>
      </div>

      <Block title={t("descriptionTitle")}>
        <p className="text-base break-words whitespace-pre-line">{task.description}</p>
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
                <ul className="rows">{list.map((bid) => <BidRow key={bid.id} bid={bid} task={task} lowest={list.length > 1 && bid.amount === list[0].amount} />)}</ul>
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
        <section className="section">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">{t("yourBid")}</h2>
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
        <ConfirmAction icon="trash" label={t("cancelTask")} variant="ghost" className="text-error" danger title={t("cancelTaskTitle")} body={t("cancelTaskBody")} run={() => api.cancelTask(task.id)} done={t("taskCancelled")} />
      )}

      {action && (
        <>
          <div className="h-14" />
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg px-6 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">{action}</div>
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
  <section className="section">
    <h2 className="mb-2 text-base font-bold">{title}</h2>
    {children}
  </section>
);

const Note = ({ icon, children }: { icon: string; children: ReactNode }) => (
  <p className="flex items-center gap-3 rounded bg-surface-alt p-3">
    <Icon name={icon} className="text-xl text-brand-ink" />
    <span className="flex-1">{children}</span>
  </p>
);

function Person({ id, name, caption }: { id: string; name: string; caption?: string }) {
  return (
    <Link href={`/people/${id}`} className="press mt-3 flex items-center gap-2.5 first:mt-0">
      <Avatar name={name} className="h-9 w-9" />
      <span className="flex-1 text-sm font-semibold">{caption ?? name}</span>
      <Icon name="chevron_right" className="text-muted" />
    </Link>
  );
}

function BidSummary({ bid }: { bid: Bid }) {
  const { t } = useT();
  return (
    <>
      <p className="flex items-baseline gap-3">
        <span className="money text-2xl font-bold">{taka(bid.amount)}</span>
        <span className="flex items-center gap-1 text-xs text-muted"><Icon name="clock" />{t("deliveryIn", { time: duration(bid.delivery_hours, t) })}</span>
      </p>
      {bid.message && <p className="mt-1 break-words text-muted">{bid.message}</p>}
    </>
  );
}

/** The steps of a deal, as bars on the logo's slant. */
function Progress({ task }: { task: Task }) {
  const { t } = useT();
  const steps = ["stepPosted", "stepAssigned", "stepWorking", "stepDone", "stepPaid"] as const;
  const reached = task.status === "completed" ? 4 : task.work_done ? 3 : task.status === "in_progress" ? 2 : task.status === "assigned" ? 1 : 0;
  return (
    <ol className="steps mt-4" aria-label={t("progressTitle")}>
      {steps.map((step, i) => (
        <li key={step} aria-current={i === reached ? "step" : undefined} className={i <= reached ? "done" : undefined}>
          <span aria-hidden="true" />
          <span className={`text-xs leading-tight break-words ${i <= reached ? "font-semibold" : "text-muted"}`}>{t(step)}</span>
        </li>
      ))}
    </ol>
  );
}

function Panel({ children, title }: { children?: ReactNode; title?: ReactNode }) {
  return (
    <div className="space-y-3">
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}

/** A button that asks first, then runs the change. */
function ConfirmAction({ label, variant = "primary", className = "", title, body, run, done, danger, icon, small }: { label: ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost"; className?: string; title: string; body: ReactNode; run: () => Promise<void>; done?: string; danger?: boolean; icon?: string; small?: boolean }) {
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
      <Button className={`w-full ${className}`} variant={variant} small={small} onClick={() => setOpen(true)}>{icon && <Icon name={icon} />}{label}</Button>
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
    <Link href={`/people/${task.helper_id}`} className="flex items-center gap-3 border-y border-line py-3">
      <Avatar name={helperName} />
      <span className="flex-1"><span className="block text-xs text-muted">{t("hiredHelper")}</span><span className="font-semibold">{helperName}</span></span>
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
            {task.payment_type === "wallet" && <p className="text-sm text-muted">{t("helperReceives", { amount: amount(net), percent })}</p>}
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
        {(task.status === "open" || (task.status === "assigned" && !frozen)) && (
          <div className="grid auto-cols-fr grid-flow-col gap-2 border-t border-line pt-3">
            {task.status === "open" && <LinkButton href={`/tasks/${task.id}/edit`} variant="ghost" small><Icon name="edit" />{t("editTask")}</LinkButton>}
            {!frozen && <ConfirmAction small label={t("cancelTask")} variant="ghost" className="text-error" danger title={t("cancelTaskTitle")} body={t("cancelTaskBody")} run={() => api.cancelTask(task.id)} done={t("taskCancelled")} />}
          </div>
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
            <span className="money text-2xl font-bold">{taka(mine.amount)}</span>
            <Badge tone={bidStatus[mine.status][1]}>{t(bidStatus[mine.status][0])}</Badge>
          </div>
          <p className="text-muted">{t("deliveryIn", { time: duration(mine.delivery_hours, t) })}</p>
          {mine.message && <p className="break-words">{mine.message}</p>}
          {mine.status === "pending" && task.status === "open" && (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" small onClick={() => setBidding(true)}>{t("editBid")}</Button>
              <ConfirmAction small label={t("withdrawBid")} variant="danger" danger title={t("withdrawBidTitle")} body={t("withdrawBidBody")} run={() => api.withdrawBid(mine.id)} done={t("bidWithdrawn")} />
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
          <span className="mb-1.5 block text-xs font-semibold">{t("deliveryLabel")}</span>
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
  const nearby = where && <p className="flex items-center gap-1 text-xs font-semibold text-brand-ink"><Icon name="pin" />{where}</p>;
  const dialogs = (
    <>
      <Confirm icon="shield_check" open={confirming} onClose={() => setConfirming(false)} title={t("acceptBidTitle", { name })} body={t(task.payment_type === "wallet" ? "acceptBidEscrow" : "acceptBidCash", { amount: amount(bid.amount) })} busy={accept.isPending} onConfirm={() => accept.mutate()} />
      {shortfall > 0 && (
        <>
          <p className="mt-3 rounded bg-brand/10 p-3 text-sm">{t("needMoreBalance", { amount: amount(shortfall) })}</p>
          <TopUpModal open suggested={shortfall} onClose={() => setShortfall(0)} />
        </>
      )}
    </>
  );
  return (
    <li className="deal">
      <div className="min-w-0 py-4 pr-4">
        <Link href={`/people/${bid.helper_id}`} className="group flex items-center gap-3">
          <Avatar name={name} src={api.photoUrl("avatars", bid.helper?.photo_path)} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 font-semibold group-hover:underline">
              {name}
              {bid.helper?.verified && <Icon name="badge_check" className="text-info" label={t("verifiedBadge")} />}
            </span>
            <span className="block text-xs text-muted">{bid.helper?.rating ? t("helperStats", { rating: bid.helper.rating, jobs: bid.helper.completed_jobs }) : t("newHelper")}</span>
          </span>
        </Link>
        {nearby && <div className="mt-2">{nearby}</div>}
        {bid.message && <p className="mt-2 break-words">{bid.message}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><Icon name="clock" />{t("deliveryIn", { time: duration(bid.delivery_hours, t) })}</p>
        {dialogs}
      </div>
      <div className="sum">
        <p className="money text-xl font-bold md:text-2xl">{taka(bid.amount)}</p>
        {lowest && task.status === "open" && <Badge tone="success">{t("lowestBid")}</Badge>}
        {task.status === "open" && bid.status === "pending" ? (
          <Button small className="mt-1.5 px-3" onClick={() => setConfirming(true)}>{t("acceptBid")}</Button>
        ) : (
          <Badge tone={bidStatus[bid.status][1]} dot>{t(bidStatus[bid.status][0])}</Badge>
        )}
      </div>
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
      <Animation name="success" className="h-24 w-24 overflow-hidden rounded-full" loop={false} />
      <p className="text-center text-muted">{t("reviewTitle")}</p>
      <div className="text-center"><Stars value={rating} onChange={setRating} /></div>
      <Textarea maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("reviewCommentHint")} aria-label={t("reviewCommentHint")} />
      <Button className="w-full" busy={send.isPending} disabled={!rating} onClick={() => send.mutate()}>{t("submitReview")}</Button>
    </Wrap>
  );
}

const Bare = ({ children }: { children?: ReactNode; title?: ReactNode }) => <div className="space-y-3">{children}</div>;
