"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useShowError, useT, useToast } from "@/components/providers";
import { useChats } from "@/components/shell/shell";
import { Button, Confirm, Icon, LinkButton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me, Task } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { currentPosition, distanceKm, locationPermission, type Position } from "@/lib/location";

/** The button into the chat with the other side of a hired task. */
export function MessageButton({ task, me }: { task: Task; me: Me }) {
  const { t } = useT();
  const chat = useChats().data?.find((c) => c.task_id === task.id);
  if (!chat) return null;
  const poster = me.id === task.poster_id;
  const unread = poster ? chat.poster_unread : chat.helper_unread;
  return (
    <LinkButton href={`/messages/${task.id}`} variant="secondary" className="w-full">
      <Icon name="chat" />
      {t("chatWith", { name: (poster ? chat.helper : chat.poster)?.full_name ?? "" })}
      {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-on-brand">{Math.min(unread, 99)}</span>}
    </LinkButton>
  );
}

// The database hides a position older than this from the other person.
const staleMs = 15 * 60_000;

/** Live location between the poster and the hired helper, while the work is on. */
export function LivePanel({ task, me }: { task: Task; me: Me }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const client = useQueryClient();
  const poster = me.id === task.poster_id;
  const name = (poster ? task.helper?.full_name : task.poster?.full_name) ?? "";
  const key = ["live", task.id, me.id];
  const query = useQuery({ queryKey: key, queryFn: () => api.liveLocations(task.id), refetchInterval: 30_000 });
  const mine = query.data?.find((l) => l.user_id === me.id);
  const theirs = query.data?.find((l) => l.user_id !== me.id);
  const taskPoint = useQuery({ queryKey: ["tasks", "location", task.id], queryFn: () => api.taskLocation(task.id) }).data;
  const saved = useQuery({ queryKey: ["public", "location", me.id], queryFn: () => api.myLocation() }).data;
  const [asking, setAsking] = useState(false);
  const [sharing, setSharing] = useState(false);
  const refresh = () => client.invalidateQueries({ queryKey: key });

  // Picks sharing up again after leaving this page for a short while; an older
  // share is ended rather than silently restarted.
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current || !query.data) return;
    checked.current = true;
    if (!mine) return;
    void (async () => {
      if (Date.now() - Date.parse(mine.updated_at) < staleMs && (await locationPermission()) === "granted") setSharing(true);
      else await api.stopLive(task.id).then(refresh);
    })().catch(() => {});
  });

  // While sharing and on this page: send movements, and a heartbeat when still.
  useEffect(() => {
    if (!sharing) return;
    let last = 0;
    const send = (position: Position) => {
      last = Date.now();
      void api.shareLive(task.id, position).then(() => client.invalidateQueries({ queryKey: ["live", task.id] })).catch(() => setSharing(false));
    };
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - last > 10_000) send({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy });
      },
      (error) => error.code === error.PERMISSION_DENIED && setSharing(false),
      { enableHighAccuracy: true },
    );
    const heartbeat = setInterval(() => void currentPosition().then(send).catch(() => {}), 4 * 60_000);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(heartbeat);
    };
  }, [sharing, task.id, client]);

  const start = useMutation({
    mutationFn: async () => {
      const position = await currentPosition().catch(() => null);
      if (!position) return false;
      await api.shareLive(task.id, position);
      return true;
    },
    onSuccess: (started) => {
      setAsking(false);
      if (!started) return toast(t("locationRefused"), true);
      checked.current = true;
      setSharing(true);
      void refresh();
    },
    onError: showError,
  });
  const stop = useMutation({
    mutationFn: async () => {
      setSharing(false);
      await api.stopLive(task.id);
    },
    onSuccess: refresh,
    onError: showError,
  });

  // The helper's way to the task; otherwise between the two people.
  const from = poster && taskPoint?.lat != null ? { lat: taskPoint.lat, lng: taskPoint.lng!, label: "liveKmTask" as const }
    : mine ? { lat: mine.lat, lng: mine.lng, label: "liveKmYou" as const }
    : saved?.lat != null ? { lat: saved.lat, lng: saved.lng!, label: "liveKmYou" as const }
    : null;

  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Icon name="navigation" className="text-brand" />{t("liveTitle")}</h2>
      {theirs ? (
        <div className="rounded-2xl bg-surface-alt p-3">
          <p className="font-semibold">{from ? t(from.label, { name, km: Math.round(distanceKm(from, theirs) * 10) / 10 }) : t("liveHere", { name })}</p>
          <p className="text-[12.5px] text-muted">{t("liveUpdated", { time: timeAgo(theirs.updated_at, t) })}</p>
          <Link href={`https://www.openstreetmap.org/?mlat=${theirs.lat}&mlon=${theirs.lng}#map=17/${theirs.lat}/${theirs.lng}`} target="_blank" rel="noreferrer" className="link text-[13px] font-semibold">{t("openInMaps")}</Link>
        </div>
      ) : (
        <p className="text-[13px] text-muted">{t("liveWaiting", { name })}</p>
      )}
      {mine ? (
        <>
          <p className="text-[13px] font-semibold text-success">{t("liveSharing", { name })}</p>
          <Button variant="danger" className="w-full" busy={stop.isPending} onClick={() => stop.mutate()}>{t("liveStop")}</Button>
        </>
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => setAsking(true)}><Icon name="share" />{t("liveShare")}</Button>
      )}
      <Confirm icon="pin" open={asking} onClose={() => setAsking(false)} title={t("liveConsentTitle")} body={t("liveConsentBody", { name })} busy={start.isPending} onConfirm={() => start.mutate()} />
    </section>
  );
}
