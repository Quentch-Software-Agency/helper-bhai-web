"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { usePhone, useT } from "@/components/providers";
import { ModeCard, modeOf } from "@/components/shell/mode";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Empty, Icon, LinkButton, Loaded, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me, Task } from "@/lib/api/types";
import { duration, taka } from "@/lib/format";
import { bidStatus, TaskCard, TaskCardSkeleton } from "./shared";

export function MyTasksPage() {
  return <RequireAuth>{(me) => <MyTasks me={me} />}</RequireAuth>;
}

type Tab = "active" | "offers" | "history" | "bids";

function MyTasks({ me }: { me: Me }) {
  const mode = modeOf(me);
  // Start on the first tab again after switching sides.
  return <Board key={mode} me={me} mode={mode} />;
}

function Board({ me, mode }: { me: Me; mode: "seeker" | "helper" }) {
  const { t } = useT();
  const seeker = mode === "seeker";
  const [tab, setTab] = useState<Tab>("active");
  const tasks = useQuery({
    queryKey: ["tasks", seeker ? "posted" : "accepted", me.id],
    queryFn: () => (seeker ? api.postedBy(me.id) : api.assignedTo(me.id)),
  });
  const bids = useQuery({ queryKey: ["tasks", "my-bids", me.id], queryFn: () => api.bidsBy(me.id), enabled: !seeker });
  const money = useQuery({ queryKey: ["wallet", "transactions", me.id], queryFn: () => api.transactions(), enabled: !seeker });
  const phone = usePhone();
  const skeleton = <div className="rows"><TaskCardSkeleton /><TaskCardSkeleton /><TaskCardSkeleton /></div>;

  const done = (task: Task) => task.status === "completed" || task.status === "cancelled";
  const pick = (rows: Task[], which: Tab) =>
    rows.filter((task) => (which === "history" ? done(task) : which === "offers" ? task.status === "open" && task.bids_count > 0 : !done(task)));
  const count = (which: Tab) => pick(tasks.data ?? [], which).length;
  const earned = money.data?.filter((x) => x.kind === "earning").reduce((sum, x) => sum + x.amount, 0);

  const tabs = (
    <Tabs
      value={tab}
      onChange={setTab}
      tabs={
        seeker
          ? [["active", t("tabPosted", { count: count("active") })], ["offers", t("tabOffers", { count: count("offers") })], ["history", t("tabHistory", { count: count("history") })]]
          : [["active", t("tabActiveJobs", { count: count("active") })], ["bids", t("myTasksBids", { count: bids.data?.length ?? 0 })], ["history", t("tabCompletedJobs", { count: count("history") })]]
      }
    />
  );

  const post = seeker ? <LinkButton href="/post" small>{t("postTaskButton")}</LinkButton> : null;
  // Wide screens keep the switch beside the title.
  const actions = !phone && (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-80 empty:hidden"><ModeCard me={me} /></div>
      {post}
    </div>
  );

  return (
    <Screen title={t("navMyTasks")} subtitle={t("myTasksSubtitle")} tabs={tabs} wideActions={actions || undefined}>
      {phone ? <div className="mb-4 empty:hidden"><ModeCard me={me} /></div> : <div className="mb-5">{tabs}</div>}
      {!seeker && (
        <Link href="/wallet" className="deal press mb-6 border-y border-line md:max-w-xl">
          <span className="flex items-center gap-3 py-4">
            <Icon name="hand_coins" className="text-2xl" />
            <span className="flex-1 font-semibold">{t("totalEarned")}</span>
            <Icon name="chevron_right" className="mr-3 text-muted" />
          </span>
          <span className="sum"><span className="money text-2xl font-bold">{earned === undefined ? "–" : taka(earned)}</span></span>
        </Link>
      )}
      {tab === "bids" ? (
        <Loaded query={bids} skeleton={skeleton}>
          {(rows) => rows.length ? (
            <div className="rows">
              {rows.map((bid) => (
                <TaskCard
                  key={bid.id}
                  task={bid.task}
                  note={
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-xs font-semibold text-brand-ink">{`${t("yourBid")}: ${taka(bid.amount)} · ${duration(bid.delivery_hours, t)}`}</span>
                      <Badge tone={bidStatus[bid.status][1]} dot>{t(bidStatus[bid.status][0])}</Badge>
                    </p>
                  }
                />
              ))}
            </div>
          ) : (
            <Empty ghost="tasks" title={t("noBidsTitle")} body={t("noBidsBody")}><LinkButton href="/">{phone && <Icon name="search" />}{t("browseTasks")}</LinkButton></Empty>
          )}
        </Loaded>
      ) : (
        <Loaded query={tasks} skeleton={skeleton}>
          {(all) => {
            const rows = pick(all, tab);
            if (rows.length) return <div className="rows">{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div>;
            if (tab !== "active") return <Empty ghost="tasks" title={t("emptyList")} />;
            return seeker ? (
              <Empty ghost="tasks" title={t("noPostedTitle")} body={t("noPostedBody")}><LinkButton href="/post">{phone && <Icon name="plus" />}{t("postTaskButton")}</LinkButton></Empty>
            ) : (
              <Empty ghost="tasks" title={t("noAcceptedTitle")} body={t("noAcceptedBody")}><LinkButton href="/">{phone && <Icon name="search" />}{t("browseTasks")}</LinkButton></Empty>
            );
          }}
        </Loaded>
      )}
    </Screen>
  );
}
