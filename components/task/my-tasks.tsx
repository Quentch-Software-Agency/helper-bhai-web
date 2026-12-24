"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useT } from "@/components/providers";
import { RequireAuth } from "@/components/shell/shell";
import { Badge, Empty, LinkButton, Loaded, PageHeader, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import { duration, taka } from "@/lib/format";
import { bidStatus, TaskCard } from "./shared";

export function MyTasksPage() {
  return <RequireAuth>{(me) => <MyTasks me={me} />}</RequireAuth>;
}

function MyTasks({ me }: { me: Me }) {
  const { t } = useT();
  const [tab, setTab] = useState<"posted" | "accepted" | "bids">(me.profile.role === "helper" ? "accepted" : "posted");
  const posted = useQuery({ queryKey: ["tasks", "posted", me.id], queryFn: () => api.postedBy(me.id) });
  const accepted = useQuery({ queryKey: ["tasks", "accepted", me.id], queryFn: () => api.assignedTo(me.id) });
  const bids = useQuery({ queryKey: ["tasks", "my-bids", me.id], queryFn: () => api.bidsBy(me.id) });
  const grid = "grid gap-4 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="shell py-8">
      <PageHeader title={t("navMyTasks")} subtitle={t("myTasksSubtitle")}>
        <LinkButton href="/post" small>{t("postTaskButton")}</LinkButton>
      </PageHeader>
      <div className="mb-5 max-w-xl">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            ["posted", t("myTasksPosted", { count: posted.data?.length ?? 0 })],
            ["accepted", t("myTasksAccepted", { count: accepted.data?.length ?? 0 })],
            ["bids", t("myTasksBids", { count: bids.data?.length ?? 0 })],
          ]}
        />
      </div>
      {tab === "posted" && (
        <Loaded query={posted}>
          {(rows) => rows.length ? <div className={grid}>{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div> : (
            <Empty title={t("noPostedTitle")} body={t("noPostedBody")}><LinkButton href="/post">{t("postTaskButton")}</LinkButton></Empty>
          )}
        </Loaded>
      )}
      {tab === "accepted" && (
        <Loaded query={accepted}>
          {(rows) => rows.length ? <div className={grid}>{rows.map((task) => <TaskCard key={task.id} task={task} />)}</div> : (
            <Empty title={t("noAcceptedTitle")} body={t("noAcceptedBody")}><LinkButton href="/">{t("browseTasks")}</LinkButton></Empty>
          )}
        </Loaded>
      )}
      {tab === "bids" && (
        <Loaded query={bids}>
          {(rows) => rows.length ? (
            <div className={grid}>
              {rows.map((bid) => (
                <TaskCard
                  key={bid.id}
                  task={bid.task}
                  note={
                    <div className="flex items-center justify-between rounded-xl bg-surface-alt px-3 py-2">
                      <span className="font-semibold">{t("yourBid")}: {taka(bid.amount)} · {duration(bid.delivery_hours, t)}</span>
                      <Badge tone={bidStatus[bid.status][1]}>{t(bidStatus[bid.status][0])}</Badge>
                    </div>
                  }
                />
              ))}
            </div>
          ) : (
            <Empty title={t("noBidsTitle")} body={t("noBidsBody")}><LinkButton href="/">{t("browseTasks")}</LinkButton></Empty>
          )}
        </Loaded>
      )}
    </div>
  );
}
