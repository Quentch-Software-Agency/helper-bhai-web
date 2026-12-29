"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Fresh, useMe, useShowError, useT, useToast } from "@/components/providers";
import { Button, Confirm, Empty, Icon, Loaded, PageHeader } from "@/components/ui";
import { hasPermission, type Permission } from "@/lib/permissions";
import { adminPageSize, type ListQuery, type Listing } from "@/lib/api/types";

export const useIsAdmin = () => !!useMe().data?.details.is_admin;

export function useCan() {
  const details = useMe().data?.details;
  return (permission: Permission) => hasPermission(details, permission);
}

/** Shows a section only to those allowed into it. The database checks too. */
export function Require({ need, children }: { need: Permission; children: ReactNode }) {
  const { t } = useT();
  return useCan()(need) ? children : <Empty title={t("adminDeniedTitle")} body={t("noPermission")} />;
}

export type Column<R> = { label: string; render: (row: R) => ReactNode; wide?: boolean };

export const AdminList = <R extends { id: string | number }>(props: Parameters<typeof Listed<R>>[0]) => <Fresh><Listed {...props} /></Fresh>;

/** A searchable, filtered, paged list: a table on wide screens, ruled rows on phones. */
function Listed<R extends { id: string | number }>({ name, title, load, columns, filters, initial = "", search, onRow, actions, dates }: {
  name: string;
  title: string;
  load: (q: ListQuery) => Promise<Listing<R>>;
  columns: Column<R>[];
  filters?: [string, string][];
  initial?: string;
  search?: string;
  onRow?: (row: R) => void;
  actions?: ReactNode;
  /** Adds "from" and "to" day filters. */
  dates?: boolean;
}) {
  const { t } = useT();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState(initial);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(text.trim());
      if (text.trim() !== term) setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [text, term]);
  // Some tables are not in the live feed, so re-check on a timer.
  const query = useQuery({ queryKey: ["admin", name, status, term, page, from, to], queryFn: () => load({ status, search: term, page, from, to }), refetchInterval: 30_000 });

  return (
    <>
      <PageHeader title={title}>{actions}</PageHeader>
      {(search || filters || dates) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {search && (
            <label className="relative w-full sm:w-72">
              <Icon name="search" className="absolute top-3 left-3 text-muted" />
              <input className="input input-sm !pl-10" value={text} onChange={(e) => setText(e.target.value)} placeholder={search} aria-label={search} />
            </label>
          )}
          {filters && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {filters.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }} className={`chip ${status === value ? "chip-on" : ""}`}>{label}</button>
              ))}
            </div>
          )}
          {dates && ([["fromDate", from, setFrom], ["toDate", to, setTo]] as const).map(([label, value, set]) => (
            <label key={label} className="flex items-center gap-2 text-xs font-semibold text-muted">
              {t(label)}
              <input type="date" className="input input-sm !w-auto" value={value} onChange={(e) => { set(e.target.value); setPage(1); }} />
            </label>
          ))}
        </div>
      )}
      <Loaded query={query}>
        {({ rows, total }) => {
          if (!rows.length) return <Empty title={t("emptyList")} />;
          const pages = Math.max(1, Math.ceil(total / adminPageSize));
          return (
            <>
              <div className="hidden overflow-x-auto border-t-2 border-b border-t-ink border-b-line md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line font-head text-xs text-muted">
                    <tr>{columns.map((c) => <th key={c.label} scope="col" className="px-3 py-2.5 font-semibold">{c.label}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((row) => (
                      <tr key={row.id} className={onRow ? "cursor-pointer hover:bg-surface-alt" : ""} onClick={onRow && (() => onRow(row))}>
                        {columns.map((c, i) => (
                          <td key={c.label} className={`px-3 py-3 align-top ${c.wide ? "min-w-52" : ""}`}>
                            {onRow && i === 0 ? <button type="button" className="text-left font-semibold">{c.render(row)}</button> : c.render(row)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="rows md:hidden">
                {rows.map((row) => (
                  <li key={row.id} className="py-3.5" onClick={onRow && (() => onRow(row))}>
                    <dl className="space-y-1.5">
                      {columns.map((c) => (
                        <div key={c.label} className="flex justify-between gap-4">
                          <dt className="shrink-0 text-xs font-semibold text-muted">{c.label}</dt>
                          <dd className="min-w-0 text-right break-words">{c.render(row)}</dd>
                        </div>
                      ))}
                    </dl>
                    {onRow && <button type="button" className="link mt-2 text-xs">{t("view")}</button>}
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <Button small variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t("previousPage")}</Button>
                  <span className="text-xs text-muted">{t("pageOf", { page, pages })}</span>
                  <Button small variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t("nextPage")}</Button>
                </div>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}

/** A button that asks first (optionally for a note), then runs an admin change. */
export function AdminAction({ label, title, body, run, note, noteRequired, danger, small = true, variant }: {
  label: string;
  title?: string;
  body?: ReactNode;
  run: (note: string) => Promise<void>;
  note?: string;
  noteRequired?: boolean;
  danger?: boolean;
  small?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const change = useMutation({
    mutationFn: () => run(text.trim()),
    onSuccess: () => {
      setOpen(false);
      setText("");
      toast(t("done"));
    },
    onError: showError,
  });
  return (
    <span onClick={(e) => e.stopPropagation()}>
      <Button small={small} variant={variant ?? (danger ? "danger" : "secondary")} onClick={() => setOpen(true)}>{label}</Button>
      <Confirm open={open} onClose={() => setOpen(false)} title={title ?? label} body={body ?? t("confirmAction")} danger={danger} busy={change.isPending} disabled={noteRequired && !text.trim()} onConfirm={() => change.mutate()}>
        {note && (
          <label className="block text-left">
            <span className="mb-1.5 block text-xs font-semibold">{note}</span>
            <input className="input" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
        )}
      </Confirm>
    </span>
  );
}
