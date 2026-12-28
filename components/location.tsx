"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useMe, useShowError, useT, useToast } from "@/components/providers";
import { Button, Icon, Input, LinkButton, Loaded, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Task } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { currentPosition, distanceKm, locationPermission, nearestPlace } from "@/lib/location";

export const usePlaces = () => useQuery({ queryKey: ["public", "places"], queryFn: () => api.places(), staleTime: Infinity });

export function OsmCredit() {
  const { t } = useT();
  return <p className="text-[11.5px] text-muted">{t("placeNamesFrom")} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="link">© OpenStreetMap</a></p>;
}

/**
 * Keeps the saved position current: on each visit, if the browser already
 * allows it. It never shows the permission prompt, and the server ignores it
 * after "delete my location".
 */
export function LocationKeeper() {
  const id = useMe().data?.id;
  const client = useQueryClient();
  useEffect(() => {
    if (!id) return;
    void (async () => {
      if ((await locationPermission()) !== "granted") return;
      await api.saveLocation(await currentPosition(), false);
      // Distances are measured from the saved position.
      await client.invalidateQueries({ predicate: (q) => q.queryKey[0] === "tasks" || q.queryKey[1] === "location" });
    })().catch(() => {}); // the last saved position stays
  }, [id, client]);
  return null;
}

/** Asks for the position after a button press, and saves it. */
function useAllow(onDone: () => void) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  return useMutation({
    mutationFn: async () => {
      const position = await currentPosition().catch(() => null);
      if (!position) return false;
      await api.saveLocation(position, true);
      return true;
    },
    onSuccess: (saved) => (saved ? onDone() : toast(t("locationRefused"))),
    onError: showError,
  });
}

/** The last step of sign-up: why location helps, then allow or not. */
export function LocationStep({ onDone }: { onDone: () => void }) {
  const { t } = useT();
  const allow = useAllow(onDone);
  const refused = allow.data === false;
  return (
    <div className="space-y-4">
      <p className="flex gap-3 rounded-2xl bg-surface-alt p-4"><Icon name="pin" className="mt-0.5 text-2xl text-brand" /><span>{t("locationWhy")}</span></p>
      {refused && <p role="alert" className="text-[13px] text-error">{t("locationLimited")}</p>}
      <Button className="w-full" busy={allow.isPending} onClick={() => allow.mutate()}>{t("locationAllow")}</Button>
      <Button variant="secondary" className="w-full" onClick={onDone}>{t(refused ? "continueButton" : "notNow")}</Button>
    </div>
  );
}

/** Shown when a distance filter is chosen without a saved position. */
export function LocationNeeded({ signedIn }: { signedIn: boolean }) {
  const { t } = useT();
  const toast = useToast();
  const allow = useAllow(() => toast(t("locationSaved")));
  return (
    <div className="card mb-3 flex flex-wrap items-center gap-3 p-4">
      <Icon name="pin" className="text-2xl text-brand" />
      <p className="min-w-40 flex-1 text-[13px]">{t("distanceNeedsLocation")}</p>
      {signedIn ? <Button small busy={allow.isPending} onClick={() => allow.mutate()}>{t("locationAllow")}</Button> : <LinkButton small href="/login">{t("signInButton")}</LinkButton>}
    </div>
  );
}

/** After hiring: roughly how far the helper has to travel. */
export function TravelDistance({ task, poster }: { task: Task; poster: boolean }) {
  const { t } = useT();
  const bidders = useQuery({ queryKey: ["tasks", "bid-locations", task.id], queryFn: () => api.bidLocations(task.id), enabled: poster }).data;
  const spot = useQuery({ queryKey: ["tasks", "location", task.id], queryFn: () => api.taskLocation(task.id), enabled: !poster }).data;
  const mine = useQuery({ queryKey: ["other", "location"], queryFn: () => api.myLocation(), enabled: !poster }).data;
  // No road routing: a straight line, stretched by 1.3 for the streets.
  let straight: number | null | undefined = null;
  if (poster) straight = bidders?.find((b) => b.bid_id === task.accepted_bid_id)?.distance_km;
  else if (mine?.lat != null) {
    const to = spot?.lat != null ? { lat: spot.lat, lng: spot.lng! } : task.approx_lat != null ? { lat: task.approx_lat, lng: task.approx_lng! } : null;
    if (to) straight = distanceKm({ lat: mine.lat, lng: mine.lng! }, to);
  }
  if (straight == null) return null;
  return (
    <div className="card flex items-center gap-3 p-4">
      <Icon name="map" className="text-xl text-brand" />
      <p className="font-semibold">{t(poster ? "travelHelper" : "travelMine", { km: Math.round(straight * 13) / 10 })}</p>
    </div>
  );
}

/** Location settings on the profile page. */
export function LocationSettings() {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const saved = useQuery({ queryKey: ["other", "location"], queryFn: () => api.myLocation() });
  const places = usePlaces().data ?? [];
  const [permission, setPermission] = useState<PermissionState>("prompt");
  useEffect(() => {
    void locationPermission().then(setPermission);
  }, [saved.data]);
  const allow = useAllow(() => toast(t("locationSaved")));
  const sharing = useMutation({ mutationFn: (on: boolean) => api.setLocationSharing(on), onError: showError });
  const clear = useMutation({ mutationFn: () => api.clearLocation(), onSuccess: () => toast(t("locationDeleted")), onError: showError });

  return (
    <section>
      <h2 className="eyebrow mb-2 text-[13px] font-semibold text-muted">{t("locationSettings")}</h2>
      <div className="card space-y-3 p-4">
        <Loaded query={saved}>
          {(data) => {
            const has = data?.lat != null && data.lng != null;
            const near = has ? nearestPlace(places, { lat: data.lat!, lng: data.lng! })?.place : null;
            return (
              <>
                <p className="font-semibold">{has ? t("locationOnFile", { place: near ? [near.area, near.district].filter(Boolean).join(", ") : "—", time: timeAgo(data.updated_at, t) }) : t("locationNone")}</p>
                {permission === "denied" && <p className="text-[13px] text-error">{t("locationBlocked")}</p>}
                {!has && <p className="text-[13px] text-muted">{t("locationLimited")}</p>}
                <Button small variant={has ? "secondary" : "primary"} busy={allow.isPending} onClick={() => allow.mutate()}><Icon name="pin" />{t(has ? "locationUpdate" : "locationAllow")}</Button>
                {has && (
                  <>
                    <Toggle checked={data.sharing} onChange={(on) => sharing.mutate(on)} label={t("locationShare")} hint={t("locationShareHint")} />
                    <Button small variant="danger" busy={clear.isPending} onClick={() => clear.mutate()}>{t("locationDelete")}</Button>
                  </>
                )}
              </>
            );
          }}
        </Loaded>
        <p className="text-[12px] text-muted">{t("locationPrivate")}</p>
        <OsmCredit />
      </div>
    </section>
  );
}

export type TaskPin = { lat: number; lng: number } | null;

/** The task's position: from GPS or looked up from the area, plus private directions. */
export function TaskPinFields({ district, area, pin, address, auto, showAddress = true, onPin, onPlace, onAddress }: {
  district: string; area: string; pin: TaskPin; address: string; auto: boolean; showAddress?: boolean;
  onPin: (pin: TaskPin) => void; onPlace: (district: string, area: string) => void; onAddress: (address: string) => void;
}) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const places = usePlaces().data;

  const gps = useMutation({
    mutationFn: async () => {
      const position = await currentPosition().catch(() => null);
      if (!position) return null;
      const near = nearestPlace(places ?? [], position);
      // A failed lookup still leaves the nearest listed area.
      const found = await api.geocode({ lat: position.lat, lng: position.lng }).catch(() => null);
      return { position, district: near?.place.district ?? "", area: found?.area ?? (near && near.km <= 2 ? (near.place.area ?? "") : "") };
    },
    onSuccess: (result) => {
      if (!result) return toast(t("locationRefused"));
      onPin({ lat: result.position.lat, lng: result.position.lng });
      if (result.district) onPlace(result.district, result.area.slice(0, 80));
    },
    onError: showError,
  });
  const look = useMutation({
    mutationFn: () => api.geocode({ q: [area, district].filter(Boolean).join(", ") }),
    onSuccess: (found) => (found?.lat != null && found.lng != null ? onPin({ lat: found.lat, lng: found.lng }) : toast(t("placeNotFound"))),
    onError: showError,
  });

  // A new task takes the current position, if the browser already allows it.
  const filled = useRef(false);
  const locate = gps.mutate;
  useEffect(() => {
    if (!auto || !places || filled.current) return;
    filled.current = true;
    void locationPermission().then((state) => state === "granted" && locate());
  }, [auto, places, locate]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button small variant="secondary" busy={gps.isPending} disabled={!places} onClick={() => gps.mutate()}><Icon name="pin" />{t("useMyLocation")}</Button>
        {district && <Button small variant="secondary" busy={look.isPending} onClick={() => look.mutate()}><Icon name="search" />{t("findArea")}</Button>}
      </div>
      {pin ? (
        <p className="flex flex-wrap items-center gap-2 text-[13px]">
          <Icon name="check_circle" className="text-success" />{t("pinSet")}
          <button type="button" className="link" onClick={() => onPin(null)}>{t("pinRemove")}</button>
        </p>
      ) : (
        <p className="text-[13px] text-muted">{t("pinNone")}</p>
      )}
      {showAddress && <label className="block">
        <span className="mb-1 block text-[13px] font-semibold">{t("privateAddress")}</span>
        <Input value={address} maxLength={200} onChange={(e) => onAddress(e.target.value)} placeholder={t("privateAddressHint")} />
        <span className="mt-1 block text-[12px] text-muted">{t("privateAddressNote")}</span>
      </label>}
      <OsmCredit />
    </div>
  );
}

/** The exact address, for the poster and the hired helper only. */
export function PrivateAddress({ taskId }: { taskId: string }) {
  const { t } = useT();
  const data = useQuery({ queryKey: ["tasks", "location", taskId], queryFn: () => api.taskLocation(taskId) }).data;
  if (!data || (!data.address && data.lat == null)) return null;
  return (
    <div className="card flex items-start gap-3 p-4">
      <Icon name="pin" className="mt-0.5 text-xl text-brand" />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] text-muted">{t("exactAddress")}</p>
        {data.address && <p className="font-semibold break-words">{data.address}</p>}
        {data.lat != null && <a className="link text-[13px]" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${data.lat}&mlon=${data.lng}#map=17/${data.lat}/${data.lng}`}>{t("openInMaps")}</a>}
      </div>
    </div>
  );
}
