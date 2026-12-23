import Image from "next/image";
import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { Category, Task } from "@/lib/domain";
import { displayTaskTitle } from "@/lib/mock-data";
import { useApp } from "@/components/app-provider";
import { t } from "@/lib/i18n";

export function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  return <Image src={`/icons/${name}.svg`} width={size} height={size} alt="" aria-hidden className={className} />;
}

export function CategoryIcon({ name, size = 20, className = "", color }: { name: string; size?: number; className?: string; color?: string }) {
  const style = { width: size, height: size, backgroundColor: color ?? "var(--cat-icon-color, var(--cat-color, var(--muted)))", WebkitMask: `url(/icons/${name}.svg) center / contain no-repeat`, mask: `url(/icons/${name}.svg) center / contain no-repeat` } as CSSProperties;
  return <span aria-hidden="true" className={`category-svg${className ? ` ${className}` : ""}`} style={style} />;
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`brand-mark${compact ? " brand-mark--compact" : ""}`} href="/" aria-label="HelperBhai home">
      <Image src="/brand-logo.svg" width={42} height={42} alt="" aria-hidden className="brand-symbol-image" />
      {!compact && <span className="brand-name">Helper<span>Bhai</span><small>help made simple</small></span>}
    </Link>
  );
}

export function Button({ children, variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return <button className={`button button--${variant} ${className}`} {...props}>{children}</button>;
}

export function PageHeading({ eyebrow, title, body, action }: { eyebrow?: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="page-heading rise-in">
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{body && <p>{body}</p>}</div>
      {action && <div className="page-heading__action">{action}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: Task["status"] }) {
  const { store } = useApp();
  const key = status === "in_progress" ? "inProgress" : status;
  const label = t(store.locale, key as "inProgress" | "assigned" | "completed" | "open" | "cancelled");
  return <span className={`status-pill status-pill--${status}`}>{label}</span>;
}

export function TaskCard({ task, category, showStatus = false }: { task: Task; category?: Category; showStatus?: boolean }) {
  const { store } = useApp();
  const isBn = store.locale === "bn";
  const bidCount = store.bids.filter((bid) => bid.taskId === task.id && bid.status !== "withdrawn").length;
  return (
    <Link className="task-card" href={`/tasks/${task.id}`}>
      <div className="task-card__top">
        <span className="task-card__icon" style={{ "--cat-color": category?.color ?? "#f36b16" } as CSSProperties}>
          <CategoryIcon name={category?.icon ?? "cat_other"} size={23} color="var(--cat-color)" />
        </span>
        <span className="task-card__category">{isBn ? category?.nameBn : category?.nameEn}</span>
        {showStatus && <StatusPill status={task.status} />}
      </div>
      <h3>{displayTaskTitle(task, store.locale)}</h3>
      <p className="task-card__place"><Icon name="map" size={15} /> {task.showArea && task.area ? `${task.area}, ` : ""}{task.district}</p>
      <div className="task-card__bottom">
        <strong>৳{task.budget.toLocaleString()}</strong>
        <span>{bidCount} {t(store.locale, "bids")}</span>
        <Icon name="arrow_right" size={16} />
      </div>
    </Link>
  );
}

export function EmptyState({ title, body, illustration = "empty_box" }: { title: string; body?: string; illustration?: "empty_box" | "searching" | "success" | "wallet" }) {
  return <div className="empty-state"><div className="empty-state__art"><div className="empty-orbit" /><span>{illustration === "success" ? "✓" : illustration === "searching" ? "⌕" : illustration === "wallet" ? "৳" : "✦"}</span></div><h3>{title}</h3>{body && <p>{body}</p>}</div>;
}

export function LoadingState({ label = "Loading HelperBhai…" }: { label?: string }) {
  return <div className="loading-state"><span className="spinner" />{label}</div>;
}

