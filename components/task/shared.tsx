"use client";

import Link from "next/link";
import { useCategories, useT } from "@/components/providers";
import { Badge, Icon, type Tone } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Enum, Task } from "@/lib/api/types";
import { taka, timeAgo } from "@/lib/format";
import type { Key, Lang } from "@/lib/i18n";

export const categoryName = (c: Category | undefined, lang: Lang) => (c ? (lang === "bn" ? c.name_bn : c.name_en) : "");
export const place = (t: Task) => (t.show_area && t.area ? `${t.area}, ${t.district}` : t.district);

export function CategoryGlyph({ category, className = "" }: { category: Pick<Category, "icon"> & { icon_png?: string | null }; className?: string }) {
  const fallback = category.icon_png && !category.icon_png.startsWith("data:") ? `/category-icons/${category.icon_png}` : null;
  const png = category.icon_png
    ? (api.demo && !category.icon_png.startsWith("data:") ? fallback : api.photoUrl("category-icons", category.icon_png))
    : null;
  return png ? (
    <img src={png} alt="" aria-hidden="true" onError={(event) => {
      if (fallback && event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback;
    }} className={`h-[1em] w-[1em] object-contain ${className}`} />
  ) : <Icon name={category.icon} className={className} />;
}

export function CategoryIcon({ category, className = "h-11 w-11 text-xl" }: { category?: Category; className?: string }) {
  const hasPng = Boolean(category?.icon_png);
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-white ${hasPng ? "" : "text-brand-ink"} ${className}`}>
      <CategoryGlyph category={category ?? { icon: "cat_other" }} />
    </span>
  );
}

export function taskStatus(task: Task): [Key, Tone] {
  if (task.disputed) return ["disputeActive", "error"];
  if (task.status === "in_progress" && task.work_done) return ["statusAwaitingPayment", "warning"];
  const map: Record<Enum<"task_status">, [Key, Tone]> = {
    open: ["statusOpen", "success"], assigned: ["statusAssigned", "info"], in_progress: ["statusInProgress", "brand"],
    completed: ["statusCompleted", "premium"], cancelled: ["statusCancelled", "neutral"],
  };
  return map[task.status];
}
export function TaskStatus({ task }: { task: Task }) {
  const { t } = useT();
  const [label, tone] = taskStatus(task);
  return <Badge tone={tone} dot>{t(label)}</Badge>;
}
export const bidStatus: Record<Enum<"bid_status">, [Key, Tone]> = {
  pending: ["bidPending", "warning"], accepted: ["bidAccepted", "success"], rejected: ["bidRejected", "neutral"], withdrawn: ["bidRejected", "neutral"],
};

/** The app's card: category and status, title, place and time, then money. */
export function TaskCard({ task, note }: { task: Task; note?: React.ReactNode }) {
  const { t, lang } = useT();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  return (
    <Link href={`/tasks/${task.id}`} className="card press group flex flex-col p-4 transition hover:border-brand/40 md:hover:-translate-y-0.5 md:hover:shadow-pop">
      <div className="flex items-center gap-2">
        <CategoryIcon category={category} className="h-8 w-8 text-[13px]" />
        <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-muted">{categoryName(category, lang)}</span>
        <TaskStatus task={task} />
      </div>
      <h3 className="mt-3 line-clamp-2 text-base font-semibold break-words">{task.title}</h3>
      <div className="mt-2 mb-3 flex items-center gap-3 text-[12.5px] text-muted">
        <span className="flex min-w-0 items-center gap-1"><Icon name="pin" className="text-hint" /><span className="truncate">{place(task)}</span></span>
        {task.distance_km != null && <span className="shrink-0 font-semibold text-brand-ink">{t("kmAway", { km: task.distance_km })}</span>}
        <span className="flex shrink-0 items-center gap-1"><Icon name="clock" className="text-hint" />{timeAgo(task.created_at, t)}</span>
      </div>
      <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">
        <span className="text-xl font-bold whitespace-nowrap text-brand-ink">{taka(task.agreed_amount ?? task.budget)}</span>
        <span className="flex min-w-0 flex-1 items-center gap-0.5 text-[12.5px] text-muted"><Icon name="bid" /><span className="truncate">{t("bidsCount", { count: task.bids_count })}</span></span>
        {task.payment_type === "cash" ? (
          <Badge><Icon name="cash" />{t("cashPayment")}</Badge>
        ) : (
          <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>
        )}
      </div>
      {note && <div className="mt-3">{note}</div>}
    </Link>
  );
}

export const TaskCardSkeleton = () => (
  <div className="card space-y-3 p-4" aria-hidden="true">
    <div className="flex items-center gap-2"><div className="skeleton h-8 w-8" /><div className="skeleton h-3 w-28" /></div>
    <div className="skeleton h-4" />
    <div className="skeleton h-3 w-44" />
    <div className="skeleton h-4 w-28" />
  </div>
);
