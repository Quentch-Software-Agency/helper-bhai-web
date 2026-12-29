"use client";

import Link from "next/link";
import { useCategories, useT } from "@/components/providers";
import { Badge, Icon, type Tone } from "@/components/ui";
import { categorySvgForRender } from "@/lib/category-icons";
import type { Category, Enum, Task } from "@/lib/api/types";
import { taka, timeAgo } from "@/lib/format";
import type { Key, Lang } from "@/lib/i18n";

export const categoryName = (c: Category | undefined, lang: Lang) => (c ? (lang === "bn" ? c.name_bn : c.name_en) : "");
export const place = (t: Task) => (t.show_area && t.area ? `${t.area}, ${t.district}` : t.district);
/** Lets "Repair/Installation" wrap after its slash in narrow cells. */
export const breakable = (name: string) => name.split("/").flatMap((part, i) => (i ? ["/", <wbr key={i} />, part] : [part]));

export function CategoryGlyph({ category, className = "" }: { category: Pick<Category, "icon"> & { icon_svg?: string | null }; className?: string }) {
  const svg = category.icon_svg ? categorySvgForRender(category.icon_svg) : null;
  return svg ? (
    <span className={`inline-flex h-[1em] w-[1em] items-center justify-center [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
  ) : (
    <Icon name={category.icon} className={className} />
  );
}

export function CategoryIcon({ category, className = "h-11 w-11 text-xl" }: { category?: Category; className?: string }) {
  const color = category?.color ?? "#6b7280";
  return (
    <span className={`grid shrink-0 place-items-center rounded ${className}`} style={{ color, background: `${color}1f` }}>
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

/** One task as a row: what and where on the left, the money in its own column. */
export function TaskCard({ task, note }: { task: Task; note?: React.ReactNode }) {
  const { t, lang } = useT();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  return (
    <Link href={`/tasks/${task.id}`} className="deal press group">
      <div className="min-w-0 py-4 pr-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <CategoryGlyph category={category ?? { icon: "cat_other" }} />
          <span className="truncate">{categoryName(category, lang)}</span>
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-base font-semibold break-words underline-offset-4 group-hover:underline">{task.title}</h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <TaskStatus task={task} />
          <span className="flex min-w-0 items-center gap-1"><Icon name="pin" className="text-hint" /><span className="truncate">{place(task)}</span></span>
          {task.distance_km != null && <span className="font-semibold text-brand-ink">{t("kmAway", { km: task.distance_km })}</span>}
          <span className="flex items-center gap-1"><Icon name="clock" className="text-hint" />{timeAgo(task.created_at, t)}</span>
          {task.payment_type === "cash" ? (
            <span className="flex items-center gap-1"><Icon name="cash" />{t("cashPayment")}</span>
          ) : (
            <span className="flex items-center gap-1 font-semibold text-ink"><Icon name="shield_check" />{t("escrowProtected")}</span>
          )}
        </div>
        {note && <div className="mt-2.5">{note}</div>}
      </div>
      <div className="sum">
        <span className="money text-xl font-bold whitespace-nowrap md:text-2xl">{taka(task.agreed_amount ?? task.budget)}</span>
        <span className="text-xs text-muted">{t("bidsCount", { count: task.bids_count })}</span>
      </div>
    </Link>
  );
}

export const TaskCardSkeleton = () => (
  <div className="deal" aria-hidden="true">
    <div className="space-y-2 py-4 pr-4">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-3 w-1/2" />
    </div>
    <div className="sum"><div className="skeleton h-5 w-14 bg-line" /></div>
  </div>
);
