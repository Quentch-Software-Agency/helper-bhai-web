"use client";

import { LocationNeeded } from "@/components/location";
import { ModeCard } from "@/components/shell/mode";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCategories, useMe, usePhone, useT } from "@/components/providers";
import { Button, Empty, Icon, LinkButton, LoadError, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Me, Task } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { districts } from "@/lib/rules";
import { CategoryGlyph, categoryName, TaskCard, TaskCardSkeleton } from "./shared";

const distances = [5, 10, 20, 50];
const featuredIcons = ["cat_ac", "cat_electrician", "cat_cleaning", "cat_plumbing", "cat_tutor", "cat_cooking", "cat_moving", "cat_beautician"];

export function HomePage() {
  const { t } = useT();
  const me = useMe().data;
  const phone = usePhone();
  const router = useRouter();
  const categories = useCategories().data;
  const featuredCategories = featuredIcons
    .map((icon) => categories?.find((c) => c.icon === icon))
    .filter((c): c is Category => Boolean(c));
  const mode = me ? (me.profile.role === "both" ? me.profile.active_mode ?? "seeker" : me.profile.role) : "helper";
  const [text, setText] = useState("");
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "greetingMorning" : hour < 17 ? "greetingAfternoon" : "greetingEvening");
  const chooser = [{ id: "", icon: "grid", icon_png: null, color: "#f36b16", name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])];
  const browseCategory = (id: string) => router.push(id ? `/browse?category=${encodeURIComponent(id)}` : "/browse");
  const browseSearch = (value: string) => router.push(value ? `/browse?search=${encodeURIComponent(value)}` : "/browse");

  if (phone) {
    return (
      <>
        <PhoneHeader
          me={me ?? null}
          greeting={greeting}
          headline={t(mode === "helper" && me ? "homeHeadlineHelper" : "homeHeadline")}
          text={text}
          onText={setText}
          onSubmit={() => browseSearch(text.trim())}
        />
        <HomeBenefits phone helper={mode === "helper" && !!me} />
        <PhoneArtwork />
        {me && me.profile.role === "both" && <div className="px-6 pt-5"><ModeCard me={me} /></div>}
        <section>
          <h2 className="px-6 pt-6 pb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar flex overflow-x-auto px-4 pb-1">
            {chooser.map((c) => <CategoryTile key={c.id} category={c} selected={false} onClick={() => browseCategory(c.id)} />)}
          </div>
        </section>
        <HomeServices phone categories={featuredCategories} selectedCategory="" onSelect={browseCategory} />
        <HomeSteps phone />
        <HomeTrust phone />
        <HomeAudience phone me={me ?? null} />
      </>
    );
  }

  return (
    <>
      <section className="hero relative isolate overflow-hidden text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-52 left-1/2 h-[480px] w-3/4 -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
        <div className="shell relative grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:gap-4 lg:py-16">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12.5px] font-semibold text-white/90">
              <Icon name="sparkles" className="text-brand" />{t("homeEyebrow")}
            </p>
            <h1 className="mt-5 max-w-2xl text-4xl leading-[1.13] font-extrabold sm:text-5xl lg:text-[3.65rem]">{t(mode === "helper" && me ? "homeHeadlineHelper" : "homeHeadline")}</h1>
            <p className="mt-4 max-w-xl text-base text-white/75 sm:text-lg">{t(mode === "helper" && me ? "modeHelperHint" : "modeSeekerHint")}</p>
            <form role="search" onSubmit={(event) => { event.preventDefault(); browseSearch(text.trim()); }} className="mt-7 flex max-w-2xl items-center gap-2 rounded-full border border-white/15 bg-surface p-2 pl-5 text-ink shadow-pop">
              <label className="flex min-w-0 flex-1 items-center gap-3">
                <Icon name="search" className="text-brand-ink" />
                <input value={text} onChange={(event) => setText(event.target.value)} placeholder={t("searchTasksHint")} aria-label={t("searchTasksHint")} className="h-12 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-hint" />
              </label>
              <Button type="submit" small className="!h-12 !rounded-full !px-6">{t("search")}</Button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              {!me || mode === "seeker" ? <LinkButton href="/post" small className="!rounded-full"><Icon name="plus" />{t("postTaskButton")}</LinkButton> : null}
              <span className="flex items-center gap-2 text-sm text-white/75"><Icon name="shield_check" className="text-emerald-300" />{t("welcomeTrust")}</span>
            </div>
          </div>
          <HeroArtwork />
        </div>
      </section>
      <HomeBenefits helper={mode === "helper" && !!me} />
      <HomeServices categories={featuredCategories} selectedCategory="" onSelect={browseCategory} />
      <HomeSteps />
      <HomeTrust />
      <HomeAudience me={me ?? null} />
    </>
  );
}

export function BrowsePage() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "";
  const initialSearch = searchParams.get("search") ?? "";
  return <BrowseTasks initialCategory={initialCategory} initialSearch={initialSearch} />;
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

function HeroArtwork() {
  const { t } = useT();
  return (
    <div aria-hidden="true" className="relative mx-auto hidden h-[350px] w-full max-w-[440px] lg:block">
      <div className="absolute inset-x-6 inset-y-5 rotate-3 rounded-[2.25rem] bg-brand/25" />
      <div className="absolute inset-4 overflow-hidden rounded-[2rem] border border-white/15 bg-[#fff5e8] shadow-2xl">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#f8d28d]" />
        <div className="absolute -bottom-20 -left-14 h-64 w-64 rounded-full bg-[#d8eee4]" />
        <div className="absolute inset-x-5 top-5 h-12 rounded-full bg-white/80" />
        <div className="absolute top-9 left-9 flex items-center gap-2 text-[12px] font-bold text-navy"><span className="h-2 w-2 rounded-full bg-brand" />HelperBhai</div>
        <div className="absolute top-[76px] left-7 grid h-40 w-40 -rotate-6 place-items-center rounded-[1.8rem] border border-[#f3e7d7] bg-white shadow-pop">
          <Image src="/category-icons/cleaning.png" alt="" width={128} height={128} className="h-28 w-28 object-contain" />
        </div>
        <div className="absolute top-[92px] right-7 grid h-36 w-36 rotate-6 place-items-center rounded-[1.8rem] border border-[#f3e7d7] bg-white shadow-pop">
          <Image src="/category-icons/electrician.png" alt="" width={128} height={128} className="h-24 w-24 object-contain" />
        </div>
        <div className="absolute right-12 bottom-7 grid h-28 w-28 -rotate-3 place-items-center rounded-[1.6rem] border border-[#f3e7d7] bg-white shadow-pop">
          <Image src="/category-icons/tutor.png" alt="" width={128} height={128} className="h-20 w-20 object-contain" />
        </div>
        <div className="absolute bottom-9 left-8 rounded-full border border-white bg-white/90 px-3 py-2 text-[11px] font-bold text-navy shadow-card">{t("homeHeroArtLabel")}</div>
      </div>
      <div className="absolute top-1 right-1 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-brand text-2xl text-white shadow-pop"><Icon name="sparkles" /></div>
    </div>
  );
}

function PhoneArtwork() {
  const { t } = useT();
  return (
    <div className="px-6 pt-5">
      <article className="relative isolate overflow-hidden rounded-[1.6rem] bg-navy px-5 py-4 text-white shadow-card">
        <div aria-hidden="true" className="absolute -right-5 -bottom-16 h-40 w-40 rounded-full bg-brand/30 blur-2xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="max-w-[58%]">
            <p className="eyebrow text-white/60">{t("homeEyebrow")}</p>
            <p className="mt-1 text-sm leading-snug font-semibold">{t("homeServicesTitle")}</p>
          </div>
          <div aria-hidden="true" className="flex shrink-0 -space-x-3">
            {["cleaning", "electrician", "tutor"].map((name) => (
              <span key={name} className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-navy bg-white shadow-card">
                <Image src={`/category-icons/${name}.png`} alt="" width={64} height={64} className="h-10 w-10 object-contain" />
              </span>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}

function HomeServices({ categories, selectedCategory, onSelect, phone = false }: { categories: Category[]; selectedCategory: string; onSelect: (id: string) => void; phone?: boolean }) {
  const { t, lang } = useT();
  if (!categories.length) return null;
  return (
    <section className={`${phone ? "mt-12 px-6" : "shell mt-10 lg:mt-12"}`} aria-labelledby="home-services-title">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-brand-ink">{t("categoriesTitle")}</p>
          <h2 id="home-services-title" className="mt-1 text-2xl font-extrabold sm:text-3xl">{t("homeServicesTitle")}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{t("homeServicesBody")}</p>
        </div>
        <button type="button" onClick={() => onSelect("")} className="link inline-flex items-center gap-1 text-sm">{t("homeServiceAction")}<Icon name="arrow_right" /></button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {categories.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={selectedCategory === c.id} onClick={() => onSelect(c.id)} className={`group card rise flex min-h-36 flex-col items-start justify-between gap-3 overflow-hidden p-3 text-left transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-pop sm:min-h-40 sm:p-4 ${selectedCategory === c.id ? "border-brand bg-brand-soft" : ""}`} style={{ "--i": i } as React.CSSProperties}>
            <span className={`grid h-16 w-16 place-items-center rounded-[1.2rem] text-[48px] transition-transform group-hover:rotate-3 group-hover:scale-105 ${i % 2 ? "bg-accent-soft" : "bg-brand-soft"}`}><CategoryGlyph category={c} /></span>
            <span className="flex w-full items-end justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-bold sm:text-base">{categoryName(c, lang)}</span>
                <span className="mt-0.5 block text-[11px] font-medium text-muted">{t("homeServiceAction")}</span>
              </span>
              <Icon name="arrow_right" className="mb-1 text-brand-ink transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function HomeSteps({ phone = false }: { phone?: boolean }) {
  const { t } = useT();
  const steps = [
    { icon: "plus", title: "homeStepPostTitle", body: "homeStepPostBody", tone: "bg-brand-soft text-brand-ink" },
    { icon: "bid", title: "homeStepBidsTitle", body: "homeStepBidsBody", tone: "bg-accent-soft text-accent-ink" },
    { icon: "check_circle", title: "homeStepFinishTitle", body: "homeStepFinishBody", tone: "bg-success/10 text-success" },
  ] as const;
  return (
    <section className={`${phone ? "mt-12 px-6" : "shell mt-16"}`} aria-labelledby="home-how-title">
      <div className="mb-5 max-w-2xl">
        <p className="eyebrow text-brand-ink">{t("howTitle")}</p>
        <h2 id="home-how-title" className="mt-1 text-2xl font-extrabold sm:text-3xl">{t("homeHowTitle")}</h2>
        <p className="mt-2 text-sm text-muted sm:text-base">{t("homeHowBody")}</p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
        {steps.map((step, i) => (
          <li key={step.title} className="card relative overflow-hidden p-5 sm:p-6">
            <span className="absolute top-2 right-4 text-5xl leading-none font-black text-brand/10">0{i + 1}</span>
            <span className={`grid h-12 w-12 place-items-center rounded-2xl text-xl ${step.tone}`}><Icon name={step.icon} /></span>
            <h3 className="mt-4 text-base font-bold sm:text-lg">{t(step.title)}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted sm:text-sm">{t(step.body)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function HomeTrust({ phone = false }: { phone?: boolean }) {
  const { t } = useT();
  const points = [
    { icon: "scan_face", title: "homeTrustVerifyTitle", body: "homeTrustVerifyBody", tone: "bg-brand-soft text-brand-ink" },
    { icon: "bid", title: "homeTrustCompareTitle", body: "homeTrustCompareBody", tone: "bg-accent-soft text-accent-ink" },
    { icon: "chat", title: "homeTrustUpdatesTitle", body: "homeTrustUpdatesBody", tone: "bg-success/10 text-success" },
  ] as const;
  return (
    <section className={`${phone ? "mt-12 px-6" : "shell mt-14"}`} aria-labelledby="home-trust-title">
      <div className="rounded-[1.8rem] border border-line bg-surface p-5 sm:p-7">
        <div className="mb-5 max-w-2xl">
          <p className="eyebrow text-brand-ink">{t("homeTrustEyebrow")}</p>
          <h2 id="home-trust-title" className="mt-1 text-2xl font-extrabold sm:text-3xl">{t("homeTrustTitle")}</h2>
          <p className="mt-2 text-sm text-muted sm:text-base">{t("homeTrustBody")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {points.map((point) => (
            <article key={point.title} className="flex items-start gap-3 border-t border-line pt-4 md:border-t-0 md:pt-0">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${point.tone}`}><Icon name={point.icon} /></span>
              <div>
                <h3 className="text-sm font-bold">{t(point.title)}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{t(point.body)}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeAudience({ me, phone = false }: { me: Me | null; phone?: boolean }) {
  const { t } = useT();
  const canPost = !me || me.profile.role !== "helper";
  const canFindWork = me?.profile.role === "helper" || (me?.profile.role === "both" && me.profile.active_mode === "helper");
  return (
    <section className={`${phone ? "mt-12 px-6 pb-12" : "shell mt-14 pb-14"}`} aria-label={t("welcomeTitle")}>
      <div className="grid gap-4 md:grid-cols-2">
        {canPost && (
          <article className="relative isolate flex min-h-52 flex-col justify-between overflow-hidden rounded-[1.8rem] bg-brand p-5 text-white sm:p-7">
            <div aria-hidden="true" className="absolute -right-9 -bottom-12 h-44 w-44 rounded-full bg-white/15" />
            <div className="relative z-10 max-w-sm">
              <h2 className="text-xl font-extrabold sm:text-2xl">{t("homeSeekerTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85">{t("homeSeekerBody")}</p>
            </div>
            <div className="relative z-10 mt-5"><LinkButton href="/post" variant="secondary" small className="!border-white/30 !bg-white !text-brand-ink"><Icon name="plus" />{t("postTaskButton")}</LinkButton></div>
            <Image aria-hidden="true" src="/category-icons/cleaning.png" alt="" width={128} height={128} className="absolute right-5 bottom-3 h-28 w-28 rotate-6 object-contain opacity-90 sm:right-10 sm:h-36 sm:w-36" />
          </article>
        )}
        <article className="relative isolate flex min-h-52 flex-col justify-between overflow-hidden rounded-[1.8rem] bg-navy p-5 text-white sm:p-7">
          <div aria-hidden="true" className="absolute -right-9 -bottom-12 h-44 w-44 rounded-full bg-accent/20" />
          <div className="relative z-10 max-w-sm">
            <h2 className="text-xl font-extrabold sm:text-2xl">{t("homeHelperTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{t("homeHelperBody")}</p>
          </div>
          <div className="relative z-10 mt-5"><LinkButton href={canFindWork ? "/browse" : me ? "/profile" : "/signup"} small>{canFindWork ? t("findWork") : me ? t("navProfile") : t("homeHelperAction")}<Icon name="arrow_right" /></LinkButton></div>
          <Image aria-hidden="true" src="/category-icons/electrician.png" alt="" width={128} height={128} className="absolute right-5 bottom-3 h-28 w-28 -rotate-6 object-contain opacity-90 sm:right-10 sm:h-36 sm:w-36" />
        </article>
      </div>
    </section>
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
  ] as const satisfies readonly { icon: string; title: Key; body: Key; tone: string }[];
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
