"use client";

import { LocationNeeded } from "@/components/location";
import { ModeCard } from "@/components/shell/mode";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCategories, useMe, usePhone, useT } from "@/components/providers";
import { CompactFooter, useChatUnread, useUnread } from "@/components/shell/shell";
import { Animation, Avatar, Button, Empty, Icon, LinkButton, LoadError, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Me, Task } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { districts } from "@/lib/rules";
import { CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const how: [Parameters<typeof Animation>[0]["name"], Key, Key][] = [
  ["bids", "onboardingTitle1", "onboardingBody1"],
  ["nearby", "onboardingTitle2", "onboardingBody2"],
  ["escrow", "onboardingTitle4", "onboardingBody4"],
];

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
      {!tasks && !feed.isError && <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => (phone ? <TaskCardSkeleton key={i} /> : <Skeleton key={i} className="h-44" />))}</div>}
      {tasks?.length === 0 && !switching && (
        <Empty animation="searching" title={t("noTasksTitle")} body={t("noTasksBody")}>
          {filtered && <Button variant={phone ? "primary" : "secondary"} onClick={clear}>{phone && <Icon name="refresh" />}{t("clearFilters")}</Button>}
        </Empty>
      )}
      {!!tasks?.length && (
        <div className={`grid gap-3 transition-opacity md:grid-cols-2 md:gap-4 lg:grid-cols-3 ${switching ? "opacity-50" : ""}`}>
          {tasks.map((task, i) => <Item key={task.id} task={task} index={i % 9} />)}
        </div>
      )}
    </>
  );
  const chooser = [{ id: "", icon: "grid", icon_svg: null, color: "#f36b16", name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])];
  const feedMore = {
    has: feed.hasNextPage && !switching,
    busy: feed.isFetchingNextPage,
    failed: feed.isFetchNextPageError,
    load: () => void feed.fetchNextPage(),
  };

  if (phone) {
    return (
      <>
        <PhoneHeader me={me ?? null} greeting={greeting} text={text} onText={setText} onSubmit={() => setSearch(text.trim())} />
        <div className="rise px-6 pt-6">
          <div className="flex items-center gap-4 rounded-3xl border border-accent/30 bg-linear-to-br from-accent-soft to-brand-soft p-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface text-[19px] text-success shadow-[0_0_12px_var(--shade)]"><Icon name="shield_check" /></span>
            <div>
              <h2 className="text-base font-semibold">{t("escrowBannerTitle")}</h2>
              <p className="text-[12.5px] text-muted">{t("escrowBannerBody")}</p>
            </div>
          </div>
        </div>

        {me && me.profile.role === "both" && <div className="px-6 pt-5"><ModeCard me={me} /></div>}

        <section>
          <h2 className="px-6 pt-6 pb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex overflow-x-auto px-4 pb-1">
            {chooser.map((c) => <CategoryTile key={c.id} category={c} selected={category === c.id} onClick={() => setCategory(category === c.id ? "" : c.id)} />)}
          </div>
        </section>

        <FilterBar category={categories?.find((c) => c.id === category)} district={district} onDistrict={setDistrict} onClearCategory={() => setCategory("")} />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-6 pb-1" role="group" aria-label={t("distanceLabel")}>
          {[0, ...distances].map((d) => <button key={d} type="button" aria-pressed={distance === d} onClick={() => setDistance(d)} className={`chip ${distance === d ? "chip-on" : ""}`}>{d ? t("withinKm", { km: d }) : t("anyDistance")}</button>)}
        </div>

        <section id="tasks" className="px-6">
          <div className="flex items-baseline justify-between gap-3 pt-3 pb-3">
            <h2 className="text-xl font-bold">{t("openTasksTitle")}</h2>
            {tasks && <span className="text-[12.5px] text-muted">{t(feed.hasNextPage ? "tasksCountMore" : "tasksCount", { count: tasks.length })}</span>}
          </div>
          {switching && <div className="progress mb-2" />}
          {list}
          <AutoLoad {...feedMore} />
        </section>
        <CompactFooter />
      </>
    );
  }

  return (
    <>
      <section className="hero text-white">
        <div className="shell py-10 sm:py-16">
          <p className="font-medium text-white/70">{greeting}, {me ? me.profile.full_name.split(" ")[0] : t("guestName")}</p>
          <h1 className="mt-2 max-w-2xl text-[30px] font-extrabold sm:text-5xl">{t("homeHeadline")}</h1>
          <form role="search" onSubmit={(e) => { e.preventDefault(); setSearch(text.trim()); document.getElementById("tasks")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-6 flex max-w-2xl gap-2 rounded-2xl bg-surface p-2 text-ink shadow-pop">
            <label className="flex flex-1 items-center gap-2 pl-2">
              <Icon name="search" className="text-muted" />
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-11 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-hint" />
            </label>
            <Button type="submit" small className="!h-11">{t("search")}</Button>
          </form>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <LinkButton href="/post" small><Icon name="plus" />{t("postTaskButton")}</LinkButton>
            <span className="flex items-center gap-2 text-sm text-white/80"><Icon name="shield_check" className="text-accent" />{t("welcomeTrust")}</span>
          </div>
        </div>
      </section>

      <div className="shell">
        {me && me.profile.role === "both" && <div className="relative -mt-7 mb-10 max-w-md shadow-pop"><ModeCard me={me} /></div>}
        <div className="card -mt-5 flex items-center gap-4 p-4 sm:p-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-2xl text-accent-ink"><Icon name="hand_coins" /></span>
          <div>
            <h2 className="font-semibold">{t("escrowBannerTitle")}</h2>
            <p className="text-muted">{t("escrowBannerBody")}</p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-5 lg:grid-cols-10">
            {chooser.map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${category === c.id ? "border-brand bg-brand-soft" : "border-transparent hover:bg-surface-alt"}`}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ color: c.color, background: `${c.color}1f` }}><CategoryGlyph category={c} /></span>
                <span className="line-clamp-2 text-center text-[12px] leading-tight font-medium">{categoryName(c as Category, lang)}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="tasks" className="mt-10 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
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
          {feed.hasNextPage && (
            <div className="mt-6 text-center">
              <Button variant="secondary" busy={feed.isFetchingNextPage} onClick={feedMore.load}>{t(feed.isFetchNextPageError ? "loadMoreFailed" : "loadMore")}</Button>
            </div>
          )}
        </section>

        <section className="mt-16">
          <h2 className="mb-5 text-center text-2xl font-extrabold">{t("howTitle")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {how.map(([animation, title, body]) => (
              <article key={title} className="card p-6 text-center">
                <Animation name={animation} />
                <h3 className="text-base font-semibold">{t(title)}</h3>
                <p className="mt-1 text-muted">{t(body)}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

const Item = ({ task, index }: { task: Task; index: number }) => (
  <div className="rise flex flex-col *:flex-1" style={{ "--i": index } as React.CSSProperties}>
    <TaskCard task={task} />
  </div>
);

/**
 * The app's navy header. It is taller than the folded bar and sticks with a
 * negative top, so scrolling leaves 64px: avatar, search and bell. `--p` goes
 * from 0 (open) to 1 (folded) and moves the pieces into place.
 */
function PhoneHeader({ me, greeting, text, onText, onSubmit }: { me: Me | null; greeting: string; text: string; onText: (v: string) => void; onSubmit: () => void }) {
  const { t } = useT();
  const unread = useUnread();
  const chatUnread = useChatUnread();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current!;
    const update = () => {
      const travel = header.offsetHeight - 64;
      header.style.setProperty("--h", `${header.offsetHeight}px`);
      const folded = Math.min(Math.max(-header.getBoundingClientRect().top / travel, 0), 1);
      header.style.setProperty("--p", String(folded));
      header.toggleAttribute("data-folded", folded > 0.5);
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(header);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);
  const name = me?.profile.full_name ?? t("guestName");
  const round = "absolute top-3 right-6 origin-right [transform:translateY(calc(var(--p)*(var(--h)-70px)))_scale(calc(1-var(--p)*0.2))]";

  return (
    <header ref={ref} className="hero sticky top-[calc(64px-var(--h,0px))] z-30 overflow-hidden text-white shadow-[0_8px_24px_var(--shade)] [--p:0] rounded-b-[calc(32px-var(--p)*12px)] group/head">
      <div className="px-6 pt-3">
        <div className="ml-[60px] flex h-12 flex-col justify-center pr-[60px] [opacity:calc(1-var(--p)/0.45)]">
          <p className="flex items-center gap-2 text-[12.5px] text-white/70">
            {greeting}
            {api.demo && <span className="badge bg-white/10 !py-0 text-accent" title={t("demoNotice")}>{t("demoBadge")}</span>}
          </p>
          <p className="truncate text-base font-semibold">{name}</p>
        </div>
        <h1 className="mt-4 line-clamp-2 text-2xl leading-tight font-extrabold [opacity:calc(1-var(--p)/0.35)]">{t("homeHeadline")}</h1>
      </div>
      <div className="relative mt-4 h-[76px]">
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); onSubmit(); (document.activeElement as HTMLElement | null)?.blur(); }}
          className="absolute top-0 right-[calc(24px+var(--p)*46px)] left-[calc(24px+var(--p)*46px)] flex h-[calc(52px-var(--p)*8px)] items-center gap-2 rounded-2xl bg-surface px-4 text-ink shadow-card [transform:translateY(calc(var(--p)*20px))]"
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

      <Link href={me ? "/profile" : "/login"} aria-label={t(me ? "navProfile" : "signInButton")} className="absolute top-3 left-6 origin-left [transform:translateY(calc(var(--p)*(var(--h)-70px)))_scale(calc(1-var(--p)*0.2))]">
        <Avatar name={name} src={api.photoUrl("avatars", me?.profile.photo_path)} className="h-12 w-12 border-2 border-surface text-base" />
      </Link>
      {me && (
        <Link href="/messages" className="absolute top-3 right-[84px] grid h-12 w-12 origin-right place-items-center rounded-full border border-white/10 bg-white/10 text-[19px] [transform:translateY(calc(var(--p)*(var(--h)-70px)))_scale(calc(1-var(--p)*0.2))]" aria-label={t("chatTitle")}>
          <Icon name="chat" />
          {chatUnread > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-navy bg-brand px-1 text-[10px] font-extrabold text-on-brand">{Math.min(chatUnread, 99)}</span>}
        </Link>
      )}
      {me ? (
        <Link href="/notifications" className={`${round} grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/10 text-[19px]`} aria-label={t("notificationsTitle")}>
          <Icon name="bell" />
          {unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-navy bg-brand px-1 text-[10px] font-extrabold text-on-brand">{Math.min(unread, 99)}</span>}
        </Link>
      ) : (
        <GuestAction round={round} />
      )}
    </header>
  );
}

/** A "Sign in" pill that turns into a round button once the header folds. */
function GuestAction({ round }: { round: string }) {
  const { t } = useT();
  return (
    <span className={`${round} flex h-12 items-center`}>
      <Link href="/login" className="btn btn-primary btn-sm [opacity:calc(1-var(--p)*2)] group-data-folded/head:invisible">{t("signInButton")}</Link>
      <Link href="/login" aria-label={t("signInButton")} className="absolute right-0 grid h-12 w-12 place-items-center rounded-full bg-brand text-[19px] text-on-brand [opacity:calc(var(--p)*2-1)] invisible group-data-folded/head:visible">
        <Icon name="user" />
      </Link>
    </span>
  );
}

function CategoryTile({ category, selected, onClick }: { category: Pick<Category, "icon" | "icon_svg" | "color" | "name_en" | "name_bn">; selected: boolean; onClick: () => void }) {
  const { lang } = useT();
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className="press flex w-[76px] shrink-0 flex-col items-center gap-1">
      <span
        className="grid h-14 w-14 place-items-center rounded-2xl text-[19px] transition-colors"
        style={selected ? { color: "var(--surface)", background: category.color, boxShadow: `0 4px 12px ${category.color}52` } : { color: category.color, background: `${category.color}1f` }}
      >
        <CategoryGlyph category={category} />
      </span>
      <span className={`line-clamp-2 w-full px-0.5 text-center text-[12.5px] leading-tight break-words ${selected ? "text-ink" : "text-muted"}`}>{lang === "bn" ? category.name_bn : category.name_en}</span>
    </button>
  );
}

/** The chosen category and the district chips, pinned under the folded header. */
function FilterBar({ category, district, onDistrict, onClearCategory }: { category?: Category; district: string; onDistrict: (d: string) => void; onClearCategory: () => void }) {
  const { t, lang } = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const bar = ref.current!;
      bar.toggleAttribute("data-stuck", bar.getBoundingClientRect().top <= 65);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div ref={ref} role="group" aria-label={t("locationLabel")} className="no-scrollbar sticky top-16 z-20 flex gap-2 overflow-x-auto border-b border-transparent bg-bg px-6 py-3 data-stuck:border-line">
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
