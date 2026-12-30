"use client";

import { LocationNeeded } from "@/components/location";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Fresh, useCategories, useMe, usePhone, useT } from "@/components/providers";
import { Button, Empty, Icon, LoadError, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Task } from "@/lib/api/types";
import { districts } from "@/lib/rules";
import { CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const distances = [5, 10, 20, 50];
export function BrowsePage() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "";
  const initialSearch = searchParams.get("search") ?? "";
  return (
    <Fresh>
      <BrowseTasks initialCategory={initialCategory} initialSearch={initialSearch} />
    </Fresh>
  );
}

function BrowseTasks({ initialCategory, initialSearch }: { initialCategory: string; initialSearch: string }) {
  const { t, lang } = useT();
  const me = useMe().data;
  const phone = usePhone();
  const router = useRouter();
  const categories = useCategories().data;
  const [text, setText] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [district, setDistrict] = useState("");
  const [distance, setDistance] = useState(0);
  const location = useQuery({ queryKey: ["other", "location"], queryFn: () => api.myLocation(), enabled: !!me }).data;
  const within = distance && location?.lat != null ? distance : undefined;
  const needsLocation = !!distance && !within && (!me || location !== undefined);
  // A link to another category or search may reuse this page, so follow the URL.
  const [urlSeen, setUrlSeen] = useState({ category: initialCategory, search: initialSearch });
  if (urlSeen.category !== initialCategory || urlSeen.search !== initialSearch) {
    setUrlSeen({ category: initialCategory, search: initialSearch });
    setCategory(initialCategory);
    setSearch(initialSearch);
    setText(initialSearch);
  }

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const feed = useInfiniteQuery({
    queryKey: ["tasks", "feed", category, district, search, within],
    queryFn: ({ pageParam }) => api.openTasks({ category, district, search, within, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    placeholderData: phone ? keepPreviousData : undefined,
  });
  const tasks = feed.data?.pages.flatMap((page) => page.rows);
  const switching = feed.isPlaceholderData;
  const filtered = !!(category || district || search || within);
  const selectedCategory = categories?.find((c) => c.id === category);
  const heading = categoryName(selectedCategory, lang) || t("browseTasksTitle");
  const chooser = [{ id: "", icon: "grid", icon_png: null, color: "#f36b16", name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])];
  const updateUrl = (nextCategory: string, nextSearch: string) => {
    const params = new URLSearchParams();
    if (nextCategory) params.set("category", nextCategory);
    if (nextSearch) params.set("search", nextSearch);
    const query = params.toString();
    router.replace(query ? `/browse?${query}` : "/browse", { scroll: false });
  };
  const selectCategory = (next: string) => {
    setCategory(next);
    updateUrl(next, search);
  };
  const submitSearch = () => {
    const next = text.trim();
    setSearch(next);
    updateUrl(category, next);
  };
  const clear = () => {
    setText("");
    setSearch("");
    setCategory("");
    setDistrict("");
    setDistance(0);
    router.replace("/browse", { scroll: false });
  };
  const list = (
    <>
      {needsLocation && <LocationNeeded signedIn={!!me} />}
      {!tasks && feed.isError && <LoadError retry={() => void feed.refetch()} />}
      {!tasks && !feed.isError && <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => (phone ? <TaskCardSkeleton key={i} /> : <Skeleton key={i} className="h-44" />))}</div>}
      {tasks?.length === 0 && !switching && <Empty animation="searching" title={t("noTasksTitle")} body={t("noTasksBody")}>{filtered && <Button variant={phone ? "primary" : "secondary"} onClick={clear}>{phone && <Icon name="refresh" />}{t("clearFilters")}</Button>}</Empty>}
      {!!tasks?.length && <div className={`grid gap-3 transition-opacity md:grid-cols-2 md:gap-4 lg:grid-cols-3 ${switching ? "opacity-50" : ""}`}>{tasks.map((task, i) => <Item key={task.id} task={task} index={i % 9} />)}</div>}
    </>
  );
  const feedMore = {
    has: feed.hasNextPage && !switching,
    busy: feed.isFetchingNextPage,
    failed: feed.isFetchNextPageError,
    load: () => void feed.fetchNextPage(),
  };
  const searchForm = (
    <form role="search" onSubmit={(event) => { event.preventDefault(); submitSearch(); }} className={`flex items-center gap-2 rounded-full border border-line bg-surface p-2 pl-5 text-ink shadow-card ${phone ? "mt-4" : "mt-5 max-w-3xl"}`}>
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <Icon name="search" className="text-brand-ink" />
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-12 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-hint" />
      </label>
      <Button type="submit" small className="!h-12 !rounded-full !px-5">{t("search")}</Button>
    </form>
  );
  const intro = (
    <div className={phone ? "px-6 pt-4 pb-5" : "shell py-8 sm:py-10"}>
      <p className="eyebrow text-brand-ink">{t("homeEyebrow")}</p>
      <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{t("browseTasksTitle")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{t("browseTasksBody")}</p>
      {searchForm}
    </div>
  );

  if (phone) {
    return (
      <>
        <section className="border-b border-line bg-surface">{intro}</section>
        <section>
          <h2 className="px-6 pt-5 pb-3 text-lg font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex overflow-x-auto px-4 pb-1">
            {chooser.map((c) => <CategoryTile key={c.id} category={c} selected={category === c.id} onClick={() => selectCategory(category === c.id ? "" : c.id)} />)}
          </div>
        </section>
        <FilterBar category={selectedCategory} district={district} onDistrict={setDistrict} onClearCategory={() => selectCategory("")} />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-6 pb-2" role="group" aria-label={t("distanceLabel")}>
          {[0, ...distances].map((d) => <button key={d} type="button" aria-pressed={distance === d} onClick={() => setDistance(d)} className={`chip ${distance === d ? "chip-on" : ""}`}>{d ? t("withinKm", { km: d }) : t("anyDistance")}</button>)}
        </div>
        <section id="tasks" className="px-6 pb-8">
          <div className="flex items-baseline justify-between gap-3 pt-3 pb-3">
            <h2 className="text-xl font-bold">{heading}</h2>
            {tasks && <span className="text-[12.5px] text-muted">{t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length })}</span>}
          </div>
          {switching && <div className="progress mb-2" />}
          {list}
          <AutoLoad {...feedMore} />
        </section>
      </>
    );
  }

  return (
    <>
      <section className="border-b border-line bg-surface">{intro}</section>
      <div className="shell pb-12">
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="category-scrollbar sticky top-20 hidden max-h-[calc(100dvh-5rem)] self-start overflow-y-auto lg:block">
            <div className="rounded-2xl border border-line bg-surface p-3">
              <h2 className="mb-2 px-2 pt-1 text-lg font-bold">{t("categoriesTitle")}</h2>
              <div className="grid gap-1">
                {chooser.map((c) => (
                  <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => selectCategory(c.id)} className={`flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${category === c.id ? "bg-brand-soft text-brand-ink" : "hover:bg-surface-alt"}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-bg text-xl ${c.icon_png ? "" : "text-brand-ink"}`}><CategoryGlyph category={c} /></span>
                    <span className="min-w-0 flex-1 text-[13px] leading-snug font-medium">{categoryName(c as Category, lang)}</span>
                    {category === c.id && <Icon name="check" className="text-sm" />}
                  </button>
                ))}
              </div>
            </div>
          </aside>
          <section id="tasks" className="min-w-0 scroll-mt-20">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{heading}</h2>
                {tasks && <p className="mt-1 text-[12.5px] text-muted">{t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length })}</p>}
              </div>
              <select value={distance} onChange={(event) => setDistance(Number(event.target.value))} aria-label={t("distanceLabel")} className="input input-sm ml-auto w-auto pr-8">
                <option value={0}>{t("anyDistance")}</option>
                {distances.map((d) => <option key={d} value={d}>{t("withinKm", { km: d })}</option>)}
              </select>
              <label className="flex items-center gap-2">
                <Icon name="pin" className="text-muted" />
                <select value={district} onChange={(event) => setDistrict(event.target.value)} aria-label={t("locationLabel")} className="input input-sm w-auto pr-8">
                  <option value="">{t("allDistricts")}</option>
                  {districts.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
            </div>
            {switching && <div className="progress mb-2" />}
            {list}
            <AutoLoad {...feedMore} />
          </section>
        </div>
      </div>
    </>
  );
}

const Item = ({ task, index }: { task: Task; index: number }) => (
  <div className="rise flex flex-col *:flex-1" style={{ "--i": index } as React.CSSProperties}>
    <TaskCard task={task} />
  </div>
);

function CategoryTile({ category, selected, onClick }: { category: Pick<Category, "icon" | "icon_png" | "color" | "name_en" | "name_bn">; selected: boolean; onClick: () => void }) {
  const { lang } = useT();
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className="press flex w-[76px] shrink-0 flex-col items-center gap-1">
      <span
        className={`grid h-14 w-14 place-items-center rounded-2xl text-[24px] transition-colors ${selected ? "border-2 border-brand bg-brand-soft" : "border border-line bg-surface"} ${category.icon_png ? "" : "text-brand-ink"}`}
      >
        <CategoryGlyph category={category} />
      </span>
      <span className={`line-clamp-2 w-full px-0.5 text-center text-[12.5px] leading-tight break-words ${selected ? "text-brand-ink" : "text-ink"}`}>{lang === "bn" ? category.name_bn : category.name_en}</span>
    </button>
  );
}

/** The chosen category and the district chips, pinned under the site header. */
function FilterBar({ category, district, onDistrict, onClearCategory }: { category?: Category; district: string; onDistrict: (d: string) => void; onClearCategory: () => void }) {
  const { t, lang } = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      // Null once the page is hidden, while the listener is still on.
      const bar = ref.current;
      bar?.toggleAttribute("data-stuck", bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div ref={ref} role="group" aria-label={t("locationLabel")} className="no-scrollbar sticky top-[calc(65px+env(safe-area-inset-top))] z-20 flex gap-2 overflow-x-auto border-b border-transparent bg-bg px-6 py-3 data-stuck:border-line">
      {category && (
        <button type="button" onClick={onClearCategory} className="chip chip-on">
          <Icon name="close" />{categoryName(category, lang)}
        </button>
      )}
      {["", ...districts].map((d) => (
        <button key={d} type="button" aria-pressed={district === d} onClick={() => onDistrict(d)} className={`chip ${district === d ? "chip-on" : ""}`}>
          <Icon name={d ? "pin" : "globe"} className={district === d ? "" : "text-muted"} />
          {d || t("allDistricts")}
        </button>
      ))}
    </div>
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
