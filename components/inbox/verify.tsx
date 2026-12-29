"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useShowError, useT } from "@/components/providers";
import { CameraCapture } from "@/components/verify/camera";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Animation, Button, Icon, Loaded } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";

export function VerifyPage() {
  return <RequireAuth>{(me) => <Verify me={me} />}</RequireAuth>;
}

function Verify({ me }: { me: Me }) {
  const { t } = useT();
  // Identity checks are not in the live feed, so check on a timer too.
  const request = useQuery({ queryKey: ["other", "identity", me.id], queryFn: () => api.identity(), refetchInterval: 30_000 });
  const client = useQueryClient();
  const approved = request.data?.status === "approved";
  useEffect(() => {
    // The badge, posting and bidding follow the profile, so read it again.
    if (approved && !me.profile.verified) void client.invalidateQueries({ queryKey: ["me"] });
  }, [approved, me.profile.verified, client]);
  return (
    <Screen title={t("verifyTitle")} subtitle={t("verifyIntro")} back="/profile" wideBack="/profile" className="max-w-2xl">
      <div className="max-md:pt-3">
      <Loaded query={request}>
        {(data) =>
          me.profile.verified || data?.status === "approved" ? (
            <div className="border-y border-line py-10 text-center"><Animation name="success" loop={false} className="h-36 w-36 overflow-hidden rounded-full" /><p className="mt-3 font-semibold text-success">{t("verifyApproved")}</p></div>
          ) : data?.status === "pending" ? (
            <div className="border-y border-line py-10 text-center"><Animation name="face" /><p className="font-semibold">{t("verifyPending")}</p></div>
          ) : (
            <>
              {data?.status === "rejected" && (
                <div className="mb-4 rounded bg-error/10 p-4 text-error">
                  <p className="font-semibold">{t("verifyRejected")}</p>
                  {data.reject_reason && <p>{t("verifyReason", { reason: data.reject_reason })}</p>}
                </div>
              )}
              <Form />
            </>
          )
        }
      </Loaded>
      </div>
    </Screen>
  );
}

function Form() {
  const { t } = useT();
  const showError = useShowError();
  const [selfie, setSelfie] = useState<File | null>(null);
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const send = useMutation({ mutationFn: () => api.submitIdentity(selfie!, front!, back!), onError: showError });
  const nid = [
    { label: "idFront", file: front, set: setFront },
    { label: "idBack", file: back, set: setBack },
  ] as const;
  const ready = !!(selfie && front && back);
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (ready) send.mutate(); }}>
      <div className="section">
        <p className="mb-1 flex items-center gap-2 text-base font-bold"><Icon name="scan_face" />{t("selfie")}</p>
        <p className="mb-2 text-sm text-muted">{t("selfieHint")}</p>
        <CameraCapture facing="user" file={selfie} onChange={setSelfie} />
      </div>
      {nid.map((row) => (
        <div key={row.label} className="section">
          <p className="mb-2 flex items-center gap-2 text-base font-bold"><Icon name="id_card" />{t(row.label)}</p>
          <CameraCapture facing="environment" file={row.file} onChange={row.set} />
          <label className="link mt-2 inline-block cursor-pointer text-sm focus-within:outline-2 focus-within:outline-brand">
            {t("uploadInstead")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { row.set(e.target.files?.[0] ?? null); e.target.value = ""; }} />
          </label>
        </div>
      ))}
      <p className="flex items-center gap-2 text-sm text-muted"><Icon name="lock" />{t("verifyPrivacy")}</p>
      <Button type="submit" className="w-full" busy={send.isPending} disabled={!ready}>{t("verifySubmit")}</Button>
    </form>
  );
}
