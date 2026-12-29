"use client";

import { LocationNeeded } from "@/components/location";
import { ModeCard } from "@/components/shell/mode";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useCategories, useMe, usePhone, useT } from "@/components/providers";
import { Button, Empty, Icon, LinkButton, LoadError } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Me, Task } from "@/lib/api/types";
import { districts } from "@/lib/rules";
import { breakable, CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const distances = [5, 10, 20, 50];

export function HomePage() {
  const { t, lang } = useT();
  const me = useMe().data;
  const phone = usePhone();
  const categories = useCategories().data;
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [distance, setDistance] = useState(0);
  // The filter needs a saved position; without one, offer to turn location on.
  const location = useQuery({ queryKey: ["other", "location"], queryFn: () => api.myLocation(), enabled: !!me }).data;
  const within = distance && location?.lat != null ? distance : undefined;
  const needsLocation = !!distance && !within && (!me || location !== undefined);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const feed = useInfiniteQuery({
    queryKey: ["tasks", "feed", category, district, search, within],
    queryFn: ({ pageParam }) => api.openTasks({ category, district, search, within, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    // Phones keep the old list, dimmed, while another filter loads.
    placeholderData: phone ? keepPreviousData : undefined,
  });
  const tasks = feed.data?.pages.flatMap((p) => p.rows);
  const filtered = !!(category || district || search || within);
  const switching = feed.isPlaceholderData;
  const clear = () => {
    setText("");
    setSearch("");
    setCategory("");
    setDistrict("");
    setDistance(0);
  };

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "greetingMorning" : hour < 17 ? "greetingAfternoon" : "greetingEvening");

  const heading = category ? categoryName(categories?.find((c) => c.id === category), lang) : t("openTasksTitle");
  const list = (
    <>
      {needsLocation && <LocationNeeded signedIn={!!me} />}
      {!tasks && feed.isError && <LoadError retry={() => void feed.refetch()} />}
      {!tasks && !feed.isError && <div className="rows">{[0, 1, 2].map((i) => <TaskCardSkeleton key={i} />)}</div>}
      {tasks?.length === 0 && !switching && (
        <Empty ghost="tasks" title={t("noTasksTitle")} body={t("noTasksBody")}>
          {filtered && <Button variant={phone ? "primary" : "secondary"} onClick={clear}>{phone && <Icon name="refresh" />}{t("clearFilters")}</Button>}
        </Empty>
      )}
      {!!tasks?.length && (
        <div className={`rows transition-opacity ${switching ? "opacity-50" : ""}`}>
          {tasks.map((task, i) => <Item key={task.id} task={task} index={i % 9} />)}
        </div>
      )}
    </>
  );
  const chooser = [{ id: "", icon: "grid", icon_svg: null, name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])];
  const feedMore = {
    has: feed.hasNextPage && !switching,
    busy: feed.isFetchingNextPage,
    failed: feed.isFetchNextPageError,
    load: () => void feed.fetchNextPage(),
  };

  const escrow = (
    <>
      <Icon name="shield_check" className="shrink-0 text-2xl md:text-4xl" />
      <div>
        <h2 className="text-base font-bold md:mt-4 md:text-2xl">{t("escrowBannerTitle")}</h2>
        <p className="text-xs md:mt-2 md:text-base">{t("escrowBannerBody")}</p>
      </div>
    </>
  );

  if (phone) {
    return (
      <>
        <PhoneHeader me={me ?? null} greeting={greeting} text={text} onText={setText} onSubmit={() => setSearch(text.trim())} />
        <div className="on-orange flex items-center gap-3.5 bg-brand px-6 py-4">{escrow}</div>

        {me && me.profile.role === "both" && <div className="rise px-6 pt-5"><ModeCard me={me} /></div>}

        <section>
          <h2 className="px-6 pt-6 pb-1 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex overflow-x-auto px-4 shadow-[inset_0_-1px_0_var(--line)]">
            {chooser.map((c) => <CategoryTile key={c.id} category={c} selected={category === c.id} onClick={() => setCategory(category === c.id ? "" : c.id)} />)}
          </div>
        </section>

        <FilterBar category={categories?.find((c) => c.id === category)} district={district} onDistrict={setDistrict} onClearCategory={() => setCategory("")} />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-6 pb-1" role="group" aria-label={t("distanceLabel")}>
          {[0, ...distances].map((d) => <button key={d} type="button" aria-pressed={distance === d} onClick={() => setDistance(d)} className={`chip ${distance === d ? "chip-on" : ""}`}>{d ? t("withinKm", { km: d }) : t("anyDistance")}</button>)}
        </div>

        <section id="tasks" className="px-6 pb-4">
          <div className="section mt-4 flex items-baseline justify-between gap-3 pb-3">
            <h2 className="text-xl font-bold">{t("openTasksTitle")}</h2>
            {tasks && <span className="text-xs text-muted">{t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length })}</span>}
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
      <section className="on-navy overflow-hidden">
        <div className="shell grid md:grid-cols-[minmax(0,1fr)_18rem] md:gap-x-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-20">
          <div className="min-w-0 py-10 lg:py-16">
            <p className="text-muted">{greeting}, {me ? me.profile.full_name.split(" ")[0] : t("guestName")}</p>
            <h1 className="mt-2 max-w-xl text-3xl font-bold lg:text-5xl">{t("homeHeadline")}</h1>
            <form role="search" onSubmit={(e) => { e.preventDefault(); setSearch(text.trim()); document.getElementById("tasks")?.scrollIntoView({ behavior: "smooth" }); }} className="paper mt-6 flex max-w-xl gap-2 rounded bg-surface p-1.5">
              <label className="flex flex-1 items-center gap-2 pl-2.5">
                <Icon name="search" className="text-muted" />
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-hint" />
              </label>
              <Button type="submit" small className="h-11">{t("search")}</Button>
            </form>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <LinkButton href="/post" small variant="secondary"><Icon name="plus" />{t("postTaskButton")}</LinkButton>
              <span className="flex items-center gap-2 text-sm text-muted"><Icon name="shield_check" className="text-brand-ink" />{t("welcomeTrust")}</span>
            </div>
          </div>
          {/* Orange meets navy on the logo's slant. */}
          <div className="join on-orange flex flex-col justify-center gap-8 py-10 md:pl-6 lg:pl-4">
            {me && me.profile.role === "both" && <ModeCard me={me} />}
            <div>{escrow}</div>
          </div>
        </div>
      </section>

      <div className="shell grid items-start gap-x-10 gap-y-10 py-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <section className="section">
          <h2 className="mb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-0.5">
            {chooser.map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`flex min-w-0 flex-col items-center gap-1.5 rounded border px-2 py-3 text-center text-xs font-semibold transition lg:flex-row lg:gap-2.5 lg:border-0 lg:px-3 lg:py-2 lg:text-left lg:text-sm ${category === c.id ? "border-chosen bg-chosen text-on-chosen" : "border-line hover:bg-surface-alt"}`}>
                <span className="flex text-xl lg:text-lg"><CategoryGlyph category={c} /></span>
                <span className="max-w-full min-w-0 leading-tight break-words">{breakable(categoryName(c as Category, lang))}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="tasks" className="section min-w-0 scroll-mt-24">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="mr-auto text-xl font-bold">{heading}</h2>
            <select value={distance} onChange={(e) => setDistance(Number(e.target.value))} aria-label={t("distanceLabel")} className="input input-sm w-auto">
              <option value={0}>{t("anyDistance")}</option>
              {distances.map((d) => <option key={d} value={d}>{t("withinKm", { km: d })}</option>)}
            </select>
            <label className="flex items-center gap-2">
              <Icon name="pin" className="text-muted" />
              <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t("locationLabel")} className="input input-sm w-auto">
                <option value="">{t("allDistricts")}</option>
                {districts.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          </div>
          {list}
          {feed.hasNextPage && (
            <div className="mt-6 text-center">
              <Button variant="secondary" busy={feed.isFetchingNextPage} onClick={feedMore.load}>{t(feed.isFetchNextPageError ? "loadMoreFailed" : "loadMore")}</Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

const Item = ({ task, index }: { task: Task; index: number }) => (
  <div className="rise" style={{ "--i": index } as React.CSSProperties}>
    <TaskCard task={task} />
  </div>
);

/**
 * The app's navy greeting and search, continuing the site header. Scrolling
 * narrows the search until it docks in the header, between the logo mark and
 * the buttons. `--p` goes from 0 (open) to 1 (narrowed); `sticky` does the
 * upward movement.
 */
function PhoneHeader({ me, greeting, text, onText, onSubmit }: { me: Me | null; greeting: string; text: string; onText: (v: string) => void; onSubmit: () => void }) {
  const { t } = useT();
  const hero = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const top = hero.current!;
    const slot = dock.current!;
    // This page's own header: Next keeps hidden pages, and their headers, in the DOM.
    const bar = top.closest("main")!.parentElement!.querySelector<HTMLElement>(":scope > [data-site-header]")!;
    const mark = bar.querySelector("img")!;
    const actions = bar.querySelector("[data-header-actions]")!;
    const update = () => {
      const under = bar.getBoundingClientRect().bottom;
      const box = top.getBoundingClientRect();
      // The form rests 76px above the hero's bottom edge, and is narrow by the time it reaches the header.
      const p = Math.min(Math.max((under - box.top) / (box.height - 76), 0), 1);
      for (const el of [top, slot, bar]) el.style.setProperty("--p", String(p));
      slot.style.setProperty("--start", `${mark.getBoundingClientRect().right + 8}px`);
      slot.style.setProperty("--end", `${document.documentElement.clientWidth - actions.getBoundingClientRect().left + 8}px`);
      bar.toggleAttribute("data-docked", slot.firstElementChild!.getBoundingClientRect().bottom <= under);
      bar.toggleAttribute("data-folded", box.bottom <= under);
    };
    update();
    // The buttons change width when the signed-in user loads.
    const resize = new ResizeObserver(update);
    resize.observe(top);
    resize.observe(actions);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update);
      bar.style.removeProperty("--p");
      bar.removeAttribute("data-docked");
      bar.removeAttribute("data-folded");
    };
  }, []);
  return (
    <>
      <div ref={hero} className="on-navy px-6 pt-2 pb-[92px]">
        <div className="[opacity:calc(1-var(--p,0)*1.4)]">
          <p className="text-xs text-muted">{greeting}</p>
          <p className="truncate text-base font-semibold">{me?.profile.full_name ?? t("guestName")}</p>
          <h1 className="mt-3 line-clamp-2 text-2xl font-bold">{t("homeHeadline")}</h1>
        </div>
      </div>
      {/* A direct child of `main`, so it stays stuck over the header for the whole page. */}
      <div ref={dock} className="pointer-events-none sticky top-[env(safe-area-inset-top)] z-50 -mt-[82px] mb-[18px] h-16">
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); onSubmit(); (document.activeElement as HTMLElement | null)?.blur(); }}
          className="paper pointer-events-auto absolute inset-y-0 right-[calc(24px+var(--p,0)*(var(--end,24px)-24px))] left-[calc(24px+var(--p,0)*(var(--start,24px)-24px))] my-auto flex h-[calc(52px-var(--p,0)*8px)] items-center gap-2 rounded bg-surface px-4 max-[360px]:px-3"
        >
          <Icon name="search" className="text-brand-ink" />
          <input type="search" enterKeyHint="search" value={text} onChange={(e) => onText(e.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-sm placeholder:text-hint [&::-webkit-search-cancel-button]:hidden" />
          {text && (
            <button type="button" onClick={() => onText("")} className="-mr-2 grid h-8 w-8 shrink-0 place-items-center text-muted" aria-label={t("close")}>
              <Icon name="close" />
            </button>
          )}
        </form>
      </div>
    </>
  );
}

function CategoryTile({ category, selected, onClick }: { category: Pick<Category, "icon" | "icon_svg" | "name_en" | "name_bn">; selected: boolean; onClick: () => void }) {
  const { lang } = useT();
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`press flex w-[84px] shrink-0 flex-col items-center gap-1.5 border-b-[3px] pt-3 pb-2 ${selected ? "border-chosen text-ink" : "border-transparent text-muted"}`}>
      <span className="flex text-2xl"><CategoryGlyph category={category} /></span>
      <span className="line-clamp-3 w-full px-0.5 text-center text-xs leading-tight font-semibold break-words">{breakable(lang === "bn" ? category.name_bn : category.name_en)}</span>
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
