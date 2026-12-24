"use client";

import Link from "next/link";
import { useCategories, useT } from "@/components/providers";
import { Badge, Icon, type Tone } from "@/components/ui";
import type { Category, Enum, Task } from "@/lib/api/types";
import { taka, timeAgo } from "@/lib/format";
import type { Key, Lang } from "@/lib/i18n";

export const categoryName = (c: Category | undefined, lang: Lang) => (c ? (lang === "bn" ? c.name_bn : c.name_en) : "");
export const place = (t: Task) => (t.show_area && t.area ? `${t.area}, ${t.district}` : t.district);

export function CategoryIcon({ category, className = "h-11 w-11 text-xl" }: { category?: Category; className?: string }) {
  const color = category?.color ?? "#6b7280";
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${className}`} style={{ color, background: `${color}1f` }}>
      <Icon name={category?.icon ?? "cat_other"} />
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
  return <Badge tone={tone}>{t(label)}</Badge>;
}
export const bidStatus: Record<Enum<"bid_status">, [Key, Tone]> = {
  pending: ["bidPending", "warning"], accepted: ["bidAccepted", "success"], rejected: ["bidRejected", "neutral"], withdrawn: ["bidRejected", "neutral"],
};

export function TaskCard({ task, note }: { task: Task; note?: React.ReactNode }) {
  const { t, lang } = useT();
  const category = useCategories().data?.find((c) => c.id === task.category_id);
  return (
    <Link href={`/tasks/${task.id}`} className="card group flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop">
      <div className="flex items-start gap-3">
        <CategoryIcon category={category} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-semibold">{task.title}</h3>
          <p className="truncate text-[12.5px] text-muted">{categoryName(category, lang)} · {timeAgo(task.created_at, t)}</p>
        </div>
        <span className="text-lg font-extrabold whitespace-nowrap">{taka(task.agreed_amount ?? task.budget)}</span>
      </div>
      <p className="line-clamp-2 text-muted">{task.description}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[12.5px] text-muted">
        <span className="flex items-center gap-1"><Icon name="pin" />{place(task)}</span>
        <span className="flex items-center gap-1"><Icon name="bid" />{t("bidsCount", { count: task.bids_count })}</span>
        {task.payment_type === "cash" && <Badge>{t("cashPayment")}</Badge>}
        <span className="ml-auto"><TaskStatus task={task} /></span>
      </div>
      {note}
    </Link>
  );
}
