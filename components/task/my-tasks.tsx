"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { usePhone, useT } from "@/components/providers";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Badge, Empty, Icon, LinkButton, Loaded, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import { duration, taka } from "@/lib/format";
import { bidStatus, TaskCard, TaskCardSkeleton } from "./shared";

export function MyTasksPage() {
  return <RequireAuth>{(me) => <MyTasks me={me} />}</RequireAuth>;
}

function MyTasks({ me }: { me: Me }) {
  const { t } = useT();
  const [tab, setTab] = useState<"posted" | "accepted" | "bids">(me.profile.role === "helper" ? "accepted" : "posted");
  const posted = useQuery({ queryKey: ["tasks", "posted", me.id], queryFn: () => api.postedBy(me.id) });
  const accepted = useQuery({ queryKey: ["tasks", "accepted", me.id], queryFn: () => api.assignedTo(me.id) });
  const bids = useQuery({ queryKey: ["tasks", "my-bids", me.id], queryFn: () => api.bidsBy(me.id) });
  const phone = usePhone();
  const grid = "grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3";
  const skeleton = phone ? <div className="space-y-3"><TaskCardSkeleton /><TaskCardSkeleton /></div> : undefined;
  const tabs = (
    <Tabs
      pills={phone}
      value={tab}
      onChange={setTab}
      tabs={[
        ["posted", t("myTasksPosted", { count: posted.data?.length ?? 0 })],
        ["accepted", t("myTasksAccepted", { count: accepted.data?.length ?? 0 })],
        ["bids", t("myTasksBids", { count: bids.data?.length ?? 0 })],
      ]}
    />
  );

  return (
    <Screen title={t("navMyTasks")} subtitle={t("myTasksSubtitle")} tabs={tabs} wideActions={<LinkButton href="/post" small>{t("postTaskButton")}</LinkButton>}>
      {!phone && <div className="mb-5 max-w-xl">{tabs}</div>}
      {tab === "posted" && (
        <Loaded query={posted} skeleton={skeleton}>
          {(rows) => rows.length ? <div className={grid}>{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div> : (
            <Empty title={t("noPostedTitle")} body={t("noPostedBody")}><LinkButton href="/post">{phone && <Icon name="plus" />}{t("postTaskButton")}</LinkButton></Empty>
          )}
        </Loaded>
      )}
      {tab === "accepted" && (
        <Loaded query={accepted} skeleton={skeleton}>
          {(rows) => rows.length ? <div className={grid}>{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div> : (
            <Empty animation={phone ? "searching" : "empty"} title={t("noAcceptedTitle")} body={t("noAcceptedBody")}><LinkButton href="/">{phone && <Icon name="search" />}{t("browseTasks")}</LinkButton></Empty>
          )}
        </Loaded>
      )}
      {tab === "bids" && (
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
      )}
    </Screen>
  );
}
