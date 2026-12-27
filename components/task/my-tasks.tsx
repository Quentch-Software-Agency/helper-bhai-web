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
  const grid = "grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3";
  const skeleton = phone ? <div className="space-y-3"><TaskCardSkeleton /><TaskCardSkeleton /></div> : undefined;

  const done = (task: Task) => task.status === "completed" || task.status === "cancelled";
  const pick = (rows: Task[], which: Tab) =>
    rows.filter((task) => (which === "history" ? done(task) : which === "offers" ? task.status === "open" && task.bids_count > 0 : !done(task)));
  const count = (which: Tab) => pick(tasks.data ?? [], which).length;
  const earned = money.data?.filter((x) => x.kind === "earning").reduce((sum, x) => sum + x.amount, 0);

  const tabs = (
    <Tabs
      pills={phone}
      value={tab}
      onChange={setTab}
      tabs={
        seeker
          ? [["active", t("tabPosted", { count: count("active") })], ["offers", t("tabOffers", { count: count("offers") })], ["history", t("tabHistory", { count: count("history") })]]
          : [["active", t("tabActiveJobs", { count: count("active") })], ["bids", t("myTasksBids", { count: bids.data?.length ?? 0 })], ["history", t("tabCompletedJobs", { count: count("history") })]]
      }
    />
  );

  return (
    <Screen title={t("navMyTasks")} subtitle={t("myTasksSubtitle")} tabs={tabs} wideActions={seeker ? <LinkButton href="/post" small>{t("postTaskButton")}</LinkButton> : undefined}>
      <div className="mb-5 max-w-xl space-y-3">
        <ModeCard me={me} />
        {!phone && tabs}
      </div>
      {!seeker && (
        <Link href="/wallet" className="card mb-4 flex max-w-xl items-center gap-3 p-4">
          <Icon name="hand_coins" className="text-2xl text-brand" />
          <span className="flex-1"><span className="block text-[12.5px] text-muted">{t("totalEarned")}</span><span className="block text-xl font-extrabold">{earned === undefined ? "–" : taka(earned)}</span></span>
          <Icon name="chevron_right" className="text-muted" />
        </Link>
      )}
      {tab === "bids" ? (
        <Loaded query={bids} skeleton={skeleton}>
          {(rows) => rows.length ? (
            <div className={grid}>
              {rows.map((bid) => {
                const price = `${t("yourBid")}: ${taka(bid.amount)} · ${duration(bid.delivery_hours, t)}`;
                const badge = <Badge tone={bidStatus[bid.status][1]} dot>{t(bidStatus[bid.status][0])}</Badge>;
                return phone ? (
                  <div key={bid.id}>
                    <p className="mb-1 flex items-center gap-2 px-1"><span className="flex-1 text-[12.5px] font-semibold text-brand-ink">{price}</span>{badge}</p>
                    <TaskCard task={bid.task} />
                  </div>
                ) : (
                  <TaskCard key={bid.id} task={bid.task} note={<div className="flex items-center justify-between rounded-xl bg-surface-alt px-3 py-2"><span className="font-semibold">{price}</span>{badge}</div>} />
                );
              })}
            </div>
          ) : (
            <Empty animation={phone ? "searching" : "empty"} title={t("noBidsTitle")} body={t("noBidsBody")}><LinkButton href="/">{phone && <Icon name="search" />}{t("browseTasks")}</LinkButton></Empty>
          )}
        </Loaded>
      ) : (
        <Loaded query={tasks} skeleton={skeleton}>
          {(all) => {
            const rows = pick(all, tab);
            if (rows.length) return <div className={grid}>{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div>;
            if (tab !== "active") return <Empty title={t("emptyList")} />;
            return seeker ? (
              <Empty title={t("noPostedTitle")} body={t("noPostedBody")}><LinkButton href="/post">{phone && <Icon name="plus" />}{t("postTaskButton")}</LinkButton></Empty>
            ) : (
              <Empty animation={phone ? "searching" : "empty"} title={t("noAcceptedTitle")} body={t("noAcceptedBody")}><LinkButton href="/">{phone && <Icon name="search" />}{t("browseTasks")}</LinkButton></Empty>
            );
          }}
        </Loaded>
      )}
    </Screen>
  );
}
