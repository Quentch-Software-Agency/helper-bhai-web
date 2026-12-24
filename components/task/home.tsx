"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCategories, useMe, useT } from "@/components/providers";
import { Animation, Button, Empty, Icon, LinkButton, LoadError, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Key } from "@/lib/i18n";
import { districts } from "@/lib/rules";
import { categoryName, TaskCard } from "./shared";

const how: [Parameters<typeof Animation>[0]["name"], Key, Key][] = [
  ["bids", "onboardingTitle1", "onboardingBody1"],
  ["nearby", "onboardingTitle2", "onboardingBody2"],
  ["escrow", "onboardingTitle4", "onboardingBody4"],
];

export function HomePage() {
  const { t, lang } = useT();
  const me = useMe().data;
  const categories = useCategories().data;
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const feed = useInfiniteQuery({
    queryKey: ["tasks", "feed", category, district, search],
    queryFn: ({ pageParam }) => api.openTasks({ category, district, search, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
  });
  const tasks = feed.data?.pages.flatMap((p) => p.rows);
  const filtered = !!(category || district || search);

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "greetingMorning" : hour < 17 ? "greetingAfternoon" : "greetingEvening");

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
        <div className="card -mt-5 flex items-center gap-4 p-4 sm:p-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-2xl text-accent-ink"><Icon name="hand_coins" /></span>
          <div>
            <h2 className="font-semibold">{t("escrowBannerTitle")}</h2>
            <p className="text-muted">{t("escrowBannerBody")}</p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">{t("categoriesTitle")}</h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:grid-cols-10">
            {[{ id: "", icon: "grid", color: "#f36b16", name_en: t("allCategories"), name_bn: t("allCategories") }, ...(categories ?? [])].map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`flex w-[84px] shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 transition sm:w-auto ${category === c.id ? "border-brand bg-brand-soft" : "border-transparent hover:bg-surface-alt"}`}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ color: c.color, background: `${c.color}1f` }}><Icon name={c.icon} /></span>
                <span className="line-clamp-2 text-center text-[12px] leading-tight font-medium">{lang === "bn" ? c.name_bn : c.name_en}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="tasks" className="mt-10 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{category ? categoryName(categories?.find((c) => c.id === category), lang) : t("openTasksTitle")}</h2>
            <label className="flex items-center gap-2">
              <Icon name="pin" className="text-muted" />
              <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t("locationLabel")} className="input input-sm w-auto pr-8">
                <option value="">{t("allDistricts")}</option>
                {districts.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          </div>
          {!tasks && feed.isError && <LoadError retry={() => void feed.refetch()} />}
          {!tasks && !feed.isError && <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44" />)}</div>}
          {tasks?.length === 0 && (
            <Empty animation="searching" title={t("noTasksTitle")} body={t("noTasksBody")}>
              {filtered && <Button variant="secondary" onClick={() => { setText(""); setSearch(""); setCategory(""); setDistrict(""); }}>{t("clearFilters")}</Button>}
            </Empty>
          )}
          {!!tasks?.length && <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{tasks.map((task) => <TaskCard key={task.id} task={task} />)}</div>}
          {feed.hasNextPage && (
            <div className="mt-6 text-center">
              <Button variant="secondary" busy={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>{t(feed.isFetchNextPageError ? "loadMoreFailed" : "loadMore")}</Button>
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
