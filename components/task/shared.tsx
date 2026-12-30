"use client";

import Link from "next/link";
import { ViewTransition } from "react";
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
    open: ["statusOpen", "info"], assigned: ["statusAssigned", "premium"], in_progress: ["statusInProgress", "brand"],
    completed: ["statusCompleted", "success"], cancelled: ["statusCancelled", "neutral"],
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

/**
 * A post: a large picture, what the task is, then the money and the way in.
 * `row` is the browse feed: the picture sits beside the text on wider screens,
 * and the status shows only when the task is no longer plainly open.
 */
export function TaskCard({ task, note, row }: { task: Task; note?: React.ReactNode; row?: boolean }) {
  const { t, lang } = useT();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  const photo = task.photos[0] ? api.photoUrl("task-photos", task.photos[0]) : null;
  const name = categoryName(category, lang);
  return (
    <Link href={`/tasks/${task.id}`} className={`card press group flex flex-col overflow-hidden transition duration-300 hover:border-brand/40 hover:shadow-pop md:hover:-translate-y-1 ${row ? "sm:flex-row" : ""}`}>
      {/* Without a photo the category's picture stands in, shorter on phones. */}
      <div className={`relative shrink-0 overflow-hidden bg-linear-to-br from-brand-soft via-surface-alt to-accent-soft ${photo ? "h-52" : "h-32"} ${row ? "sm:h-auto sm:min-h-52 sm:w-56 lg:w-64" : "md:h-44"}`}>
        {photo ? (
          // Grows into the lead photo on the task page.
          <ViewTransition name={`task-photo-${task.id}`} share="morph" default="none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          </ViewTransition>
        ) : (
          <div aria-hidden="true" className={`absolute inset-0 grid place-items-center pb-7 ${row ? "sm:pb-0" : "md:pb-0"}`}>
            <span className="absolute -top-10 -right-8 h-32 w-32 rounded-full bg-brand/10" />
            <span className="absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-accent/15" />
            <CategoryIcon category={category} className={`relative h-16 w-16 !rounded-3xl text-4xl shadow-pop transition duration-300 group-hover:scale-110 ${row ? "sm:h-20 sm:w-20 sm:text-5xl" : "md:h-20 md:w-20 md:text-5xl"}`} />
          </div>
        )}
        {(!row || task.status !== "open" || task.disputed) && <span className="absolute top-3 left-3 rounded-full bg-surface shadow-card"><TaskStatus task={task} /></span>}
        {task.photos.length > 1 && <span className="badge absolute top-3 right-3 bg-navy/75 text-white"><Icon name="camera" />{task.photos.length.toLocaleString(lang)}</span>}
        {name && <span className="badge absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] bg-surface/95 !px-3 !py-1 shadow-card"><span className="truncate">{name}</span></span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <h3 className="line-clamp-2 min-w-0 flex-1 text-lg leading-snug font-bold break-words transition group-hover:text-brand-ink">{task.title}</h3>
          <span className="flex shrink-0 items-center gap-1 pt-1 text-[12px] text-muted"><Icon name="clock" className="text-hint" />{timeAgo(task.created_at, t)}</span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] break-words text-muted">{task.description}</p>
        <div className="mt-3 mb-4 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="badge max-w-full bg-surface-alt !font-medium text-muted"><Icon name="pin" /><span className="truncate">{place(task)}</span></span>
          {task.distance_km != null && <span className="badge bg-brand-soft text-brand-ink">{t("kmAway", { km: task.distance_km })}</span>}
          {task.payment_type === "wallet" && <Badge tone="premium"><Icon name="shield_check" />{t("escrowProtected")}</Badge>}
        </div>
        <div className="mt-auto flex items-center gap-3 border-t border-line pt-3">
          <span className="text-2xl font-extrabold whitespace-nowrap text-brand-ink">{taka(task.agreed_amount ?? task.budget)}</span>
          <span className="flex min-w-0 items-center gap-1 text-[12.5px] text-muted"><Icon name="bid" /><span className="truncate">{t("bidsCount", { count: task.bids_count })}</span></span>
          <span className="ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-bold text-on-brand shadow-[0_8px_18px_-8px_var(--brand)] transition group-hover:brightness-105">
            {t("view")}<Icon name="arrow_right" />
          </span>
        </div>
        {note && <div className="mt-3">{note}</div>}
      </div>
    </Link>
  );
}

export const TaskCardSkeleton = ({ row }: { row?: boolean }) => (
  <div className={`card flex flex-col overflow-hidden ${row ? "sm:flex-row" : ""}`} aria-hidden="true">
    <div className={`skeleton h-32 shrink-0 !rounded-none ${row ? "sm:h-auto sm:min-h-52 sm:w-56 lg:w-64" : "md:h-44"}`} />
    <div className="min-w-0 flex-1 space-y-3 p-4 sm:p-5">
      <div className="skeleton h-5 w-2/3" />
      <div className="skeleton h-3" />
      <div className="skeleton h-3 w-1/2" />
      <div className="skeleton h-10" />
    </div>
  </div>
);
