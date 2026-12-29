"use client";

import { LocationNeeded } from "@/components/location";
import { ModeCard } from "@/components/shell/mode";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useCategories, useMe, usePhone, useT } from "@/components/providers";
import { Button, Empty, Icon, LinkButton, LoadError, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Me, Task } from "@/lib/api/types";
import { districts } from "@/lib/rules";
import { CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const distances = [5, 10, 20, 50];

export function HomePage() {
  const { t, lang } = useT();
  const me = useMe().data;
  const phone = usePhone();
  const categories = useCategories().data;
  const mode = me ? (me.profile.role === "both" ? me.profile.active_mode ?? "seeker" : me.profile.role) : "helper";
  const seekerHome = !!me && mode === "seeker";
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
  const ownTasks = useQuery({
    queryKey: ["tasks", "posted", me?.id],
    queryFn: () => api.postedBy(me!.id),
    enabled: seekerHome,
  });
  const ownRows = ownTasks.data?.filter((task) => task.status !== "completed" && task.status !== "cancelled")
    .filter((task) => !search || `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase()));
  const tasks = seekerHome ? ownRows : feed.data?.pages.flatMap((p) => p.rows);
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

  const heading = seekerHome ? t("homeYourTasks") : category ? categoryName(categories?.find((c) => c.id === category), lang) : t("openTasksTitle");
  const list = (
    <>
      {needsLocation && <LocationNeeded signedIn={!!me} />}
      {!tasks && (seekerHome ? ownTasks.isError : feed.isError) && <LoadError retry={() => void (seekerHome ? ownTasks.refetch() : feed.refetch())} />}
      {!tasks && !(seekerHome ? ownTasks.isError : feed.isError) && <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => (phone ? <TaskCardSkeleton key={i} /> : <Skeleton key={i} className="h-44" />))}</div>}
      {tasks?.length === 0 && !switching && (
        <Empty animation="searching" title={t(seekerHome ? "noPostedTitle" : "noTasksTitle")} body={t(seekerHome ? "noPostedBody" : "noTasksBody")}>
          {seekerHome ? <LinkButton href="/post"><Icon name="plus" />{t("postTaskButton")}</LinkButton> : filtered && <Button variant={phone ? "primary" : "secondary"} onClick={clear}>{phone && <Icon name="refresh" />}{t("clearFilters")}</Button>}
        </Empty>
      )}
      {!!tasks?.length && (
        <div className={`grid gap-3 transition-opacity md:grid-cols-2 md:gap-4 lg:grid-cols-3 ${switching ? "opacity-50" : ""}`}>
          {tasks.map((task, i) => <Item key={task.id} task={task} index={i % 9} />)}
        </div>
      )}
    </>
  );
  const chooser = [{ id: "", icon: "grid", icon_png: null, color: "#f36b16", name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])];
  const feedMore = {
    has: feed.hasNextPage && !switching,
    busy: feed.isFetchingNextPage,
    failed: feed.isFetchNextPageError,
    load: () => void feed.fetchNextPage(),
  };

  if (phone) {
    return (
      <>
        <PhoneHeader
          me={me ?? null}
          greeting={greeting}
          headline={t(mode === "helper" && me ? "homeHeadlineHelper" : "homeHeadline")}
          text={text}
          onText={setText}
          onSubmit={() => setSearch(text.trim())}
        />
        <HomeBenefits phone helper={mode === "helper" && !!me} />

        {me && me.profile.role === "both" && <div className="px-6 pt-5"><ModeCard me={me} /></div>}

        {!seekerHome && <section>
          <h2 className="px-6 pt-6 pb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex overflow-x-auto px-4 pb-1">
            {chooser.map((c) => <CategoryTile key={c.id} category={c} selected={category === c.id} onClick={() => setCategory(category === c.id ? "" : c.id)} />)}
          </div>
        </section>}

        {!seekerHome && <FilterBar category={categories?.find((c) => c.id === category)} district={district} onDistrict={setDistrict} onClearCategory={() => setCategory("")} />}
        {!seekerHome && mode === "helper" && <div className="no-scrollbar flex gap-2 overflow-x-auto px-6 pb-1" role="group" aria-label={t("distanceLabel")}>
          {[0, ...distances].map((d) => <button key={d} type="button" aria-pressed={distance === d} onClick={() => setDistance(d)} className={`chip ${distance === d ? "chip-on" : ""}`}>{d ? t("withinKm", { km: d }) : t("anyDistance")}</button>)}
        </div>}

        <section id="tasks" className="px-6">
          <div className="flex items-baseline justify-between gap-3 pt-3 pb-3">
            <h2 className="text-xl font-bold">{heading}</h2>
            {tasks && <span className="text-[12.5px] text-muted">{t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length })}</span>}
          </div>
          {switching && <div className="progress mb-2" />}
          {list}
          {!seekerHome && <AutoLoad {...feedMore} />}
        </section>
      </>
    );
  }

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line bg-surface">
        <div aria-hidden="true" className="pointer-events-none absolute -top-52 left-1/2 h-[480px] w-3/4 -translate-x-1/2 rounded-full bg-brand-soft/70 blur-3xl" />
        <div className="shell relative py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3.5 py-1.5 text-[12.5px] font-semibold text-brand-ink">
              <Icon name="sparkles" />
              {greeting}, {me ? me.profile.full_name.split(" ")[0] : t("guestName")}
            </p>
            <h1 className="mx-auto mt-5 max-w-4xl text-4xl leading-[1.15] font-extrabold sm:text-5xl lg:text-6xl">{t(mode === "helper" && me ? "homeHeadlineHelper" : "homeHeadline")}</h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-muted sm:text-lg">{t(mode === "helper" && me ? "modeHelperHint" : "modeSeekerHint")}</p>
            <form role="search" onSubmit={(e) => { e.preventDefault(); setSearch(text.trim()); document.getElementById("tasks")?.scrollIntoView({ behavior: "smooth" }); }} className="mx-auto mt-8 flex max-w-3xl items-center gap-2 rounded-full border border-line bg-surface p-2 pl-5 text-ink shadow-pop">
              <label className="flex min-w-0 flex-1 items-center gap-3">
                <Icon name="search" className="text-brand-ink" />
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-12 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-hint" />
              </label>
              <Button type="submit" small className="!h-12 !rounded-full !px-6">{t("search")}</Button>
            </form>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
              {!me || mode === "seeker" ? <LinkButton href="/post" small className="!rounded-full"><Icon name="plus" />{t("postTaskButton")}</LinkButton> : null}
              <span className="flex items-center gap-2 text-sm text-muted"><Icon name="shield_check" className="text-success" />{t("welcomeTrust")}</span>
            </div>
          </div>
        </div>
      </section>

      <HomeBenefits helper={mode === "helper" && !!me} />

      <div className="shell pb-10">
        {!seekerHome && <section className="mt-10 lg:hidden">
          <h2 className="mb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-5 lg:grid-cols-10">
            {chooser.map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${category === c.id ? "border-brand bg-brand-soft" : "border-transparent hover:bg-surface-alt"}`}>
                <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-white text-[30px] ${c.icon_png ? "" : "text-brand-ink"}`}><CategoryGlyph category={c} /></span>
                <span className="line-clamp-2 text-center text-[12px] leading-tight font-medium">{categoryName(c as Category, lang)}</span>
              </button>
            ))}
          </div>
        </section>}

        <div className={`mt-10 ${seekerHome ? "" : "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8"}`}>
          {!seekerHome && <aside className="category-scrollbar sticky top-20 hidden max-h-[calc(100dvh-5rem)] self-start overflow-y-auto lg:block">
            <div className="rounded-2xl border border-line bg-surface p-3">
              <h2 className="mb-2 px-2 pt-1 text-lg font-bold">{t("categoriesTitle")}</h2>
              <div className="grid gap-1">
                {chooser.map((c) => (
                  <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${category === c.id ? "bg-brand-soft text-brand-ink" : "hover:bg-surface-alt"}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-bg text-xl ${c.icon_png ? "" : "text-brand-ink"}`}><CategoryGlyph category={c} /></span>
                    <span className="min-w-0 flex-1 text-[13px] leading-snug font-medium">{categoryName(c as Category, lang)}</span>
                    {category === c.id && <Icon name="check" className="text-sm" />}
                  </button>
                ))}
              </div>
            </div>
          </aside>}

          <section id="tasks" className="min-w-0 scroll-mt-20">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:sticky lg:top-16 lg:z-30 lg:bg-bg/95 lg:pt-2 lg:pb-3 lg:backdrop-blur">
              <h2 className="text-xl font-bold">{heading}</h2>
              <select value={distance} onChange={(e) => setDistance(Number(e.target.value))} aria-label={t("distanceLabel")} className="input input-sm ml-auto w-auto pr-8">
                <option value={0}>{t("anyDistance")}</option>
                {distances.map((d) => <option key={d} value={d}>{t("withinKm", { km: d })}</option>)}
              </select>
              <label className="flex items-center gap-2">
                <Icon name="pin" className="text-muted" />
                <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t("locationLabel")} className="input input-sm w-auto pr-8">
                  <option value="">{t("allDistricts")}</option>
                  {districts.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
            </div>
            {list}
            {!seekerHome && <AutoLoad {...feedMore} />}
          </section>
        </div>
      </div>
    </>
  );
}

function HomeBenefits({ phone = false, helper = false }: { phone?: boolean; helper?: boolean }) {
  const { t } = useT();
  const benefits = [
    { icon: "hand_coins", title: "escrowBannerTitle", body: "escrowBannerBody", tone: "bg-accent-soft text-accent-ink" },
    helper
      ? { icon: "briefcase", title: "findWork", body: "modeHelperHint", tone: "bg-brand-soft text-brand-ink" }
      : { icon: "bid", title: "onboardingTitle1", body: "onboardingBody1", tone: "bg-brand-soft text-brand-ink" },
    { icon: "users", title: "homeExpertsTitle", body: "homeExpertsBody", tone: "bg-success/10 text-success" },
  ] as const;
  return (
    <section aria-label={t("welcomeTitle")} className={phone ? "pt-6" : "shell py-6"}>
      <div className={phone ? "no-scrollbar flex gap-3 overflow-x-auto px-6 pb-1" : "grid gap-4 md:grid-cols-3"}>
        {benefits.map((benefit) => (
          <article key={benefit.title} className={`card flex items-center gap-3.5 p-4 sm:gap-4 sm:p-5 ${phone ? "w-[min(82vw,320px)] min-h-[126px] shrink-0" : "md:min-h-[144px]"}`}>
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl ${benefit.tone}`}><Icon name={benefit.icon} /></span>
            <div className="min-w-0">
              <h2 className="font-semibold leading-snug">{t(benefit.title)}</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{t(benefit.body)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const Item = ({ task, index }: { task: Task; index: number }) => (
  <div className="rise flex flex-col *:flex-1" style={{ "--i": index } as React.CSSProperties}>
    <TaskCard task={task} />
  </div>
);

/**
 * The light greeting and pill search from the app's home header. Scrolling
 * narrows the search until it docks into the site bar. `--p` goes from 0
 * (open) to 1 (narrowed); `sticky` does the upward movement.
 */
function PhoneHeader({ me, greeting, headline, text, onText, onSubmit }: { me: Me | null; greeting: string; headline: string; text: string; onText: (v: string) => void; onSubmit: () => void }) {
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
      <div ref={hero} className="bg-bg px-6 pt-3 pb-[92px] text-ink">
        <div className="[opacity:calc(1-var(--p,0)*1.4)]">
          <p className="text-[12.5px] text-muted">{greeting}</p>
          <p className="truncate text-base font-semibold">{me?.profile.full_name ?? t("guestName")}</p>
          <h1 className="mt-3 line-clamp-2 text-2xl leading-tight font-extrabold">{headline}</h1>
        </div>
      </div>
      {/* A direct child of `main`, so it stays stuck over the header for the whole page. */}
      <div ref={dock} className="pointer-events-none sticky top-[env(safe-area-inset-top)] z-50 -mt-[82px] mb-[18px] h-16">
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); onSubmit(); (document.activeElement as HTMLElement | null)?.blur(); }}
          className="pointer-events-auto absolute inset-y-0 right-[calc(24px+var(--p,0)*(var(--end,24px)-24px))] left-[calc(24px+var(--p,0)*(var(--start,24px)-24px))] my-auto flex h-[calc(52px-var(--p,0)*8px)] items-center gap-2 rounded-full border border-line bg-surface px-4 text-ink shadow-card max-[360px]:px-3"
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
