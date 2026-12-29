"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { usePhone, useT } from "@/components/providers";
import { Icon } from "./icon";
import { Animation } from "./lottie";

export { Icon, Animation };

export function Button({ busy, variant = "primary", small, className = "", children, disabled, type = "button", ...props }: ComponentProps<"button"> & { busy?: boolean; variant?: "primary" | "secondary" | "ghost" | "soft" | "danger"; small?: boolean }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy} className={`btn btn-${variant} ${small ? "btn-sm" : ""} ${className}`} {...props}>
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = "primary", small, className = "", ...props }: ComponentProps<typeof Link> & { variant?: "primary" | "secondary" | "ghost" | "soft"; small?: boolean }) {
  return <Link className={`btn btn-${variant} ${small ? "btn-sm" : ""} ${className}`} {...props} />;
}

/** `icon` leads the input on phones. */
export function Field({ label, hint, error, icon, children }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; icon?: string; children: ReactNode }) {
  return (
    <label className="field block">
      <span className="field-label mb-1.5 block text-xs font-semibold">{label}</span>
      <span className="field-box relative block">
        {icon && <Icon name={icon} className="field-icon" />}
        {children}
      </span>
      {error ? <span className="mt-1 block text-xs font-semibold text-error">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const Input = ({ className = "", ...props }: ComponentProps<"input">) => <input className={`input ${className}`} {...props} />;
export const Textarea = ({ className = "", ...props }: ComponentProps<"textarea">) => <textarea className={`input ${className}`} {...props} />;
export const Select = ({ className = "", ...props }: ComponentProps<"select">) => <select className={`input ${className}`} {...props} />;

export function PasswordInput(props: ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  const { t } = useT();
  return (
    <span className="relative block">
      <Input {...props} type={show ? "text" : "password"} className="pr-12" />
      <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted" aria-label={t(show ? "hidePassword" : "showPassword")}>
        <Icon name={show ? "eye_off" : "eye"} />
      </button>
    </span>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 text-left disabled:opacity-60">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-chosen" : "bg-field"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full transition-all ${checked ? "left-6 bg-on-chosen" : "left-1 bg-white"}`} />
      </span>
    </button>
  );
}

export type Tone = "neutral" | "success" | "info" | "brand" | "warning" | "error" | "premium";
const tones: Record<Tone, string> = {
  neutral: "text-muted",
  success: "text-success",
  info: "text-info",
  brand: "text-brand-ink",
  warning: "text-brand-ink",
  error: "text-error",
  premium: "text-ink",
};
export const Badge = ({ tone = "neutral", dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) => (
  <span className={`badge ${tones[tone]}`}>
    {dot && <span className="badge-dot" />}
    {children}
  </span>
);

export function Avatar({ name, src, className = "h-10 w-10" }: { name: string; src?: string | null; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-chosen font-head font-semibold text-on-chosen uppercase ${className}`}>
      {name.trim().charAt(0) || "?"}
    </span>
  );
}

export function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <span className="inline-flex gap-0.5 text-brand" role={onChange ? "radiogroup" : "img"} aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={String(n)} onClick={() => onChange(n)} className="p-1 text-3xl">
            <Icon name={n <= value ? "star_filled" : "star"} />
          </button>
        ) : (
          <Icon key={n} name={n <= Math.round(value) ? "star_filled" : "star"} />
        ),
      )}
    </span>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { t } = useT();
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="paper sheet pop m-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-lg bg-surface p-0 shadow-pop backdrop:bg-black/50 max-md:max-w-none sm:mb-auto sm:rounded"
    >
      <span className="sheet-handle mx-auto mt-2.5 block h-1 w-9 rounded-full bg-line md:hidden" />
      <div className="p-5 max-md:pt-3 max-md:pb-[calc(24px+env(safe-area-inset-bottom))] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="btn-ghost -m-2 rounded p-2 text-lg" aria-label={t("close")}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ open, onClose, title, body, onConfirm, busy, danger, action, children, disabled, icon }: { open: boolean; onClose: () => void; title: ReactNode; body?: ReactNode; onConfirm: () => void; busy?: boolean; danger?: boolean; action?: ReactNode; children?: ReactNode; disabled?: boolean; icon?: string }) {
  const { t } = useT();
  const phone = usePhone();
  const heading = phone ? (
    <span className="flex items-center gap-2.5">
      <Icon name={icon ?? (danger ? "warning" : "check_circle")} className={danger ? "text-error" : ""} />
      {title}
    </span>
  ) : (
    title
  );
  return (
    <Modal open={open} onClose={onClose} title={heading}>
      {body && <p className="text-muted">{body}</p>}
      {children && <div className="mt-4 space-y-4">{children}</div>}
      <div className="mt-6 flex justify-end gap-3 max-md:flex-col-reverse max-md:gap-2">
        <Button variant={phone ? "ghost" : "secondary"} onClick={onClose}>{t("cancel")}</Button>
        <Button variant={danger ? "danger" : "primary"} busy={busy} disabled={disabled} onClick={onConfirm}>{action ?? t("confirm")}</Button>
      </div>
    </Modal>
  );
}

type GhostKind = "tasks" | "people" | "lines" | "chat";

/** The list that will appear here, drawn blank. */
export function Ghost({ kind }: { kind: GhostKind }) {
  const bar = "block h-2 rounded-sm bg-line";
  if (kind === "chat") {
    return (
      <div className="mb-6 flex flex-col gap-2" aria-hidden="true">
        <span className="h-9 w-3/5 self-start rounded bg-surface-alt" />
        <span className="h-9 w-1/2 self-end rounded bg-line" />
        <span className="h-9 w-2/5 self-start rounded bg-surface-alt" />
      </div>
    );
  }
  return (
    <div className="rows mb-6 text-left" aria-hidden="true">
      {["w-3/4", "w-1/2", "w-2/3"].map((width) =>
        kind === "tasks" ? (
          <div key={width} className="deal [--sum:5rem]">
            <span className="flex flex-col gap-2 py-4">
              <span className={`${bar} w-1/4`} />
              <span className={`${bar} ${width}`} />
            </span>
            <span className="sum"><span className={`${bar} w-9`} /></span>
          </div>
        ) : (
          <div key={width} className="flex items-center gap-3 py-4">
            {kind === "people" && <span className="h-9 w-9 shrink-0 rounded-full bg-surface-alt" />}
            <span className="flex flex-1 flex-col gap-2">
              <span className={`${bar} ${width}`} />
              {kind === "people" && <span className={`${bar} w-1/4`} />}
            </span>
            {kind === "lines" && <span className={`${bar} w-12`} />}
          </div>
        ),
      )}
    </div>
  );
}

export function Empty({ title, body, ghost = "lines", children }: { title: ReactNode; body?: ReactNode; ghost?: GhostKind; children?: ReactNode }) {
  return (
    <div className="rise mx-auto max-w-md py-6 text-center">
      <Ghost kind={ghost} />
      <h2 className="text-base font-semibold">{title}</h2>
      {body && <p className="mx-auto mt-1 max-w-sm text-muted">{body}</p>}
      {children && <div className="mx-auto mt-5 flex w-[220px] flex-col gap-3 md:w-auto md:flex-row md:justify-center">{children}</div>}
    </div>
  );
}

export const Skeleton = ({ className = "h-24" }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden="true" />;
export const SkeletonList = ({ rows = 3, className = "h-24" }: { rows?: number; className?: string }) => (
  <div className="space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className={className} />)}</div>
);

export function LoadError({ retry }: { retry: () => void }) {
  const { t } = useT();
  return (
    <Empty title={t("errorGenericTitle")} body={t("errorGenericBody")}>
      <Button onClick={retry}>{t("retry")}</Button>
    </Empty>
  );
}

/** Loading and error states for a query, then its data. */
export function Loaded<D>({ query, skeleton, children }: { query: { data: D | undefined; isError: boolean; refetch: () => unknown }; skeleton?: ReactNode; children: (data: D) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <LoadError retry={() => void query.refetch()} />;
  return <>{skeleton ?? <SkeletonList />}</>;
}

/** Underlined tabs; `segmented` is for choosing a setting. */
export function Tabs<V extends string>({ value, onChange, tabs, segmented }: { value: V; onChange: (v: V) => void; tabs: [V, ReactNode][]; segmented?: boolean }) {
  return (
    <div role="tablist" className={segmented ? "grid auto-cols-fr grid-flow-col gap-1 rounded border border-line p-1" : "tabs no-scrollbar"}>
      {tabs.map(([key, label]) => (
        <button key={key} role="tab" type="button" aria-selected={value === key} onClick={() => onChange(key)} className={segmented ? `min-h-10 rounded-sm px-3 font-head text-sm font-semibold transition ${value === key ? "bg-chosen text-on-chosen" : "text-muted hover:text-ink"}` : undefined}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, children }: { title: ReactNode; subtitle?: ReactNode; back?: string; children?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="-mt-1.5 mb-0.5 inline-flex items-center gap-1 py-1.5 text-xs font-semibold text-muted hover:text-ink">
            <Icon name="chevron_left" /> {t("back")}
          </Link>
        )}
        <h1 className="text-3xl font-bold">{title}</h1>
        {subtitle && <p className="text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Picks photos and previews them; `keep` are already uploaded ones. */
export function PhotoPicker({ files, onChange, max, keep = [], onRemoveKept, capture }: { files: File[]; onChange: (files: File[]) => void; max: number; keep?: string[]; onRemoveKept?: (src: string) => void; capture?: "user" | "environment" }) {
  const { t } = useT();
  const tile = "relative h-20 w-20 overflow-hidden rounded border border-line max-md:h-[92px] max-md:w-[92px]";
  return (
    <div className="flex flex-wrap gap-3">
      {keep.map((src) => (
        <span key={src} className={tile}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-full w-full object-cover" />
          <RemoveButton onClick={() => onRemoveKept?.(src)} />
        </span>
      ))}
      {files.map((file, i) => (
        <span key={`${file.name}-${i}`} className={tile}>
          <Preview file={file} />
          <RemoveButton onClick={() => onChange(files.filter((_, n) => n !== i))} />
        </span>
      ))}
      {keep.length + files.length < max && (
        <label className="grid h-20 w-20 cursor-pointer place-items-center rounded border border-dashed border-field text-center text-muted focus-within:outline-2 focus-within:outline-brand hover:border-ink hover:text-ink max-md:h-[92px] max-md:w-[92px]">
          <span>
            <Icon name="camera" className="text-xl" />
            <span className="block text-xs font-semibold">{t("addPhoto")}</span>
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture={capture}
            multiple={max > 1}
            className="sr-only"
            onChange={(e) => {
              onChange([...files, ...Array.from(e.target.files ?? [])].slice(0, max - keep.length));
              e.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}
function Preview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt={file.name} className="h-full w-full object-cover" />;
}
function RemoveButton({ onClick }: { onClick: () => void }) {
  const { t } = useT();
  return (
    <button type="button" onClick={onClick} className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-sm bg-black/60 text-xs text-white" aria-label={t("removePhoto")}>
      <Icon name="close" />
    </button>
  );
}
