"use client";

import { LocationNeeded } from "@/components/location";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Fresh, useCategories, useMe, usePhone, useT } from "@/components/providers";
import { PageTransition, Reveal } from "@/components/ui/motion";
import { Button, Empty, Icon, Input, LoadError, Modal, Select } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, FeedQuery } from "@/lib/api/types";
import { amount } from "@/lib/format";
import { districts, feedSorts, type FeedSort } from "@/lib/rules";
import { CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const distances = [5, 10, 20, 50];
const sortLabels = {
  newest: "sortNewest", oldest: "sortOldest", budget: "sortBudget", budget_low: "sortBudgetLow",
  fewest_bids: "sortFewestBids", most_bids: "sortMostBids",
} as const satisfies Record<FeedSort, string>;

/** Every filter lives in the URL; "" and 0 mean not filtered. */
type Filters = {
  category: string; search: string; district: string; within: number;
  min: number; max: number; sort: FeedSort;
};

function readFilters(params: { get(name: string): string | null }): Filters {
  const text = (name: string) => params.get(name) ?? "";
  const whole = (name: string) => (/^\d{1,9}$/.test(text(name)) ? Number(text(name)) : 0);
  const district = text("district"), within = whole("within"), sort = text("sort");
  const min = whole("min"), max = whole("max");
  return {
    category: text("category"),
    search: text("search").trim(),
    district: districts.includes(district) ? district : "",
    within: distances.includes(within) ? within : 0,
    min,
    max: max >= min ? max : 0,
    sort: Object.hasOwn(feedSorts, sort) ? (sort as FeedSort) : "newest",
  };
}

/** Changes some filters in the URL, without adding to the browser's history. */
function writeFilters(patch: Partial<Filters>) {
  const next = { ...readFilters(new URLSearchParams(window.location.search)), ...patch };
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(next)) {
    if (value && value !== "newest") params.set(name, String(value));
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `/browse?${query}` : "/browse");
}

export function BrowsePage() {
  return (
    <PageTransition>
      <div>
        <Fresh>
          <BrowseTasks />
        </Fresh>
      </div>
    </PageTransition>
  );
}

function BrowseTasks() {
  const { t, lang } = useT();
  const me = useMe().data;
  const phone = usePhone();
  const categories = useCategories().data;
  const url = readFilters(useSearchParams());
  // A link to a category that is gone shows everything.
  const category = categories && !categories.some((c) => c.id === url.category) ? "" : url.category;
  const filters = { ...url, category };
  const { search, district, within, min, max, sort } = filters;

  const [text, setText] = useState(search);
  const [seen, setSeen] = useState(search);
  // A link to /browse may reuse this page, so the box follows the URL.
  if (seen !== search) {
    setSeen(search);
    if (text.trim() !== search) setText(search);
  }
  const [sheet, setSheet] = useState(false);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A kept-alive page is hidden, not removed: drop the pending search and the sheet.
  useLayoutEffect(() => () => {
    clearTimeout(typing.current);
    setSheet(false);
  }, []);
  const type = (value: string) => {
    setText(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => writeFilters({ search: value.trim() }), 350);
  };
  const change = (patch: Partial<Filters>) => {
    if (patch.search !== undefined) {
      clearTimeout(typing.current);
      setText(patch.search);
    }
    writeFilters(patch);
  };
  const clear = () => change({ category: "", search: "", district: "", within: 0, min: 0, max: 0 });

  const location = useQuery({ queryKey: ["other", "location"], queryFn: () => api.myLocation(), enabled: !!me }).data;
  const near = within && location?.lat != null ? within : undefined;
  const needsLocation = !!within && !near && (!me || location !== undefined);
  const query: FeedQuery = { category, district, search, within: near, min, max, sort };
  const feed = useInfiniteQuery({
    queryKey: ["tasks", "feed", query],
    queryFn: ({ pageParam }) => api.openTasks({ ...query, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    placeholderData: keepPreviousData,
  });
  const tasks = feed.data?.pages.flatMap((page) => page.rows);
  const switching = feed.isPlaceholderData;
  const inSheet = [district, within, min || max].filter(Boolean).length;
  const filtered = !!(inSheet || category || search);
  const count = tasks && t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length });

  const sortMenu = (
    <Select value={sort} onChange={(event) => change({ sort: event.target.value as FeedSort })} aria-label={t("sortLabel")} className="input-sm ml-auto !w-auto pr-8">
      {Object.entries(sortLabels).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
    </Select>
  );
  const clearButton = filtered && <button type="button" onClick={clear} className="link text-[13px]">{t("clearFilters")}</button>;

  return (
    <div className="shell pt-5 pb-12 max-sm:px-4 lg:pt-8">
      <h1 className="text-2xl font-extrabold">{t("browseTasksTitle")}</h1>
      <form role="search" onSubmit={(event) => { event.preventDefault(); change({ search: text.trim() }); }} className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pl-4 focus-within:border-brand">
        <Icon name="search" className="text-muted" />
        <input type="search" enterKeyHint="search" value={text} onChange={(event) => type(event.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-10 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-sm placeholder:text-hint" />
        <Button type="submit" small>{t("search")}</Button>
      </form>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-0.5 sm:-mx-6 sm:px-6 lg:hidden" role="group" aria-label={t("categoriesTitle")}>
        <button type="button" aria-pressed={!category} onClick={() => change({ category: "" })} className={`chip !h-11 ${category ? "" : "chip-on"}`}>{t("allCategories")}</button>
        {categories?.map((c) => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => change({ category: category === c.id ? "" : c.id })} className={`chip !h-11 ${category === c.id ? "chip-on" : ""}`}>
            <CategoryGlyph category={c} className="text-xl" />{categoryName(c, lang)}
          </button>
        ))}
      </div>
      {/* Pinned under the site header. */}
      <div className="sticky top-[calc(65px+env(safe-area-inset-top))] glass z-20 -mx-4 mt-1 flex items-center gap-3 border-b border-line px-4 py-2.5 sm:-mx-6 sm:px-6 lg:hidden">
        <Button variant="secondary" small onClick={() => setSheet(true)}>
          <Icon name="filter" />{t("filtersTitle")}{inSheet > 0 && ` (${inSheet.toLocaleString(lang)})`}
        </Button>
        {sortMenu}
      </div>

      <div className="card mt-3 hidden items-end gap-4 p-4 lg:flex">
        <FilterFields filters={filters} onChange={change} />
        <div className="ml-auto flex h-10 items-center gap-4">
          {clearButton}
          {sortMenu}
        </div>
      </div>

      <div className="mt-4 items-start gap-6 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label={t("categoriesTitle")} className="card category-scrollbar sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto p-3 lg:block">
          <CategoryList selected={category} categories={categories} onChange={change} />
        </aside>

        <section aria-busy={switching} className="min-w-0">
          <div className="mb-3 flex min-h-10 items-center gap-3">
            <p role="status" className="font-semibold">{count}</p>
          </div>
          <ActiveFilters filters={filters} categories={categories} onChange={change} />
          {switching && <div className="progress mb-2" />}
          {needsLocation && <LocationNeeded signedIn={!!me} />}
          {!tasks && feed.isError && <LoadError retry={() => void feed.refetch()} />}
          {!tasks && !feed.isError && <div className="space-y-3">{[0, 1, 2].map((i) => <TaskCardSkeleton key={i} row />)}</div>}
          {tasks?.length === 0 && !switching && <Empty animation="searching" title={t("noTasksTitle")} body={t("noTasksBody")}>{filtered && <Button variant={phone ? "primary" : "secondary"} onClick={clear}>{phone && <Icon name="refresh" />}{t("clearFilters")}</Button>}</Empty>}
          {!!tasks?.length && (
            <ul className={`space-y-3 transition-opacity ${switching ? "opacity-50" : ""}`}>
              {tasks.map((task, i) => (
                <Reveal as="li" index={i % 3} key={task.id}>
                  <TaskCard task={task} row />
                </Reveal>
              ))}
            </ul>
          )}
          <AutoLoad has={feed.hasNextPage && !switching} busy={feed.isFetchingNextPage} failed={feed.isFetchNextPageError} load={() => void feed.fetchNextPage()} />
        </section>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title={t("filtersTitle")}>
        <div className="mb-3 empty:hidden">{clearButton}</div>
        <div className="space-y-5"><FilterFields filters={filters} onChange={change} /></div>
        <Button className="mt-5 w-full" onClick={() => setSheet(false)}>{t("showTasks")}</Button>
      </Modal>
    </div>
  );
}

type FilterProps = { filters: Filters; categories?: Category[]; onChange: (patch: Partial<Filters>) => void };

function CategoryList({ selected, categories = [], onChange }: { selected: string; categories?: Category[]; onChange: FilterProps["onChange"] }) {
  const { t, lang } = useT();
  return (
    <div role="group" aria-label={t("categoriesTitle")}>
      <h2 className="mb-2 px-2 text-lg font-bold">{t("categoriesTitle")}</h2>
      {[undefined, ...categories].map((c) => {
        const on = selected === (c?.id ?? "");
        return (
          <button key={c?.id ?? ""} type="button" aria-pressed={on} onClick={() => onChange({ category: c?.id ?? "" })} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-[13.5px] font-medium transition ${on ? "bg-brand-soft text-brand-ink" : "hover:bg-surface-alt"}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg text-[28px]">{c ? <CategoryGlyph category={c} /> : <Icon name="grid" />}</span>
            <span className="min-w-0 flex-1 leading-snug">{c ? categoryName(c, lang) : t("allCategories")}</span>
            {on && <Icon name="check" />}
          </button>
        );
      })}
    </div>
  );
}

/** Area, distance and budget: the top bar on wide screens, the sheet below. */
function FilterFields({ filters, onChange }: Pick<FilterProps, "filters" | "onChange">) {
  const { t } = useT();
  const label = "mb-1.5 block text-[13px] font-bold";
  return (
    <>
      <label className="block lg:w-48">
        <span className={label}>{t("locationLabel")}</span>
        <Select value={filters.district} onChange={(event) => onChange({ district: event.target.value })} className="input-sm">
          <option value="">{t("allDistricts")}</option>
          {districts.map((d) => <option key={d}>{d}</option>)}
        </Select>
      </label>
      <label className="block lg:w-44">
        <span className={label}>{t("distanceLabel")}</span>
        <Select value={filters.within} onChange={(event) => onChange({ within: Number(event.target.value) })} className="input-sm">
          <option value={0}>{t("anyDistance")}</option>
          {distances.map((d) => <option key={d} value={d}>{t("withinKm", { km: d })}</option>)}
        </Select>
      </label>
      <div className="lg:w-64">
        <BudgetFields min={filters.min} max={filters.max} onChange={onChange} />
      </div>
    </>
  );
}

/** Applied when a box is left or Enter is pressed, not while typing. */
function BudgetFields({ min, max, onChange }: { min: number; max: number; onChange: FilterProps["onChange"] }) {
  const { t } = useT();
  const id = useId();
  const [low, setLow] = useState(String(min || ""));
  const [high, setHigh] = useState(String(max || ""));
  const [seen, setSeen] = useState({ min, max });
  // Follow the URL, one box at a time so the other keeps what is being typed.
  if (seen.min !== min || seen.max !== max) {
    setSeen({ min, max });
    if (seen.min !== min) setLow(String(min || ""));
    if (seen.max !== max) setHigh(String(max || ""));
  }
  const wrong = !!low && !!high && Number(low) > Number(high);
  const apply = () => {
    if (!wrong && (Number(low) !== min || Number(high) !== max)) onChange({ min: Number(low), max: Number(high) });
  };
  const box = (value: string, set: (v: string) => void, name: string) => (
    <Input inputMode="numeric" value={value} onChange={(event) => set(event.target.value.replace(/\D/g, "").slice(0, 7))} onBlur={apply} placeholder={name} aria-label={name} aria-invalid={wrong} aria-describedby={wrong ? id : undefined} className="input-sm min-w-0" />
  );
  return (
    <form onSubmit={(event) => { event.preventDefault(); apply(); }}>
      <p className="mb-1.5 text-[13px] font-bold">{t("budgetCaption")}</p>
      <div className="flex items-center gap-2">
        {box(low, setLow, t("budgetMin"))}
        <span aria-hidden="true" className="text-muted">–</span>
        {box(high, setHigh, t("budgetMax"))}
      </div>
      {wrong && <p id={id} role="alert" className="mt-1 text-[12.5px] font-medium text-error">{t("budgetOrder")}</p>}
      {/* Lets Enter submit a form with two boxes. */}
      <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true" />
    </form>
  );
}

/** One removable chip for each filter in use. */
function ActiveFilters({ filters, categories, onChange }: FilterProps) {
  const { t, lang } = useT();
  const { category, search, district, within, min, max } = filters;
  const chips: [key: string, label: string | false, patch: Partial<Filters>][] = [
    ["search", !!search && `“${search}”`, { search: "" }],
    ["category", !!category && categoryName(categories?.find((c) => c.id === category), lang), { category: "" }],
    ["district", district || false, { district: "" }],
    ["within", !!within && t("withinKm", { km: within }), { within: 0 }],
    ["budget", !!(min || max) && (min && max ? `৳${amount(min)}–${amount(max)}` : min ? t("budgetFrom", { min: amount(min) }) : t("budgetUpTo", { max: amount(max) })), { min: 0, max: 0 }],
  ];
  const on = chips.filter(([, label]) => label);
  if (!on.length) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-2">
      {on.map(([key, label, patch]) => (
        <li key={key} className="max-w-full">
          <button type="button" onClick={() => onChange(patch)} aria-label={t("removeFilter", { name: String(label) })} className="badge max-w-full bg-brand-soft !px-3 !py-1.5 text-brand-ink hover:brightness-95">
            <span className="truncate">{label}</span><Icon name="close" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Loads the next page shortly before the end of the list. */
function AutoLoad({ has, busy, failed, load }: { has: boolean; busy: boolean; failed: boolean; load: () => void }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const next = useRef(load);
  useEffect(() => {
    next.current = load;
  });
  useEffect(() => {
    if (!has || busy || failed) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && next.current(), { rootMargin: "400px" });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [has, busy, failed]);
  if (!has) return null;
  return (
    <div ref={ref} className="grid min-h-12 place-items-center pt-3">
      {failed ? (
        <Button variant="secondary" small onClick={load}>{t("loadMoreFailed")}</Button>
      ) : (
        busy && <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-r-transparent" />
      )}
    </div>
  );
}
