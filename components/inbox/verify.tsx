"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useShowError, useT } from "@/components/providers";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { Animation, Button, Icon, Loaded, PhotoPicker } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";

export function VerifyPage() {
  return <RequireAuth>{(me) => <Verify me={me} />}</RequireAuth>;
}

function Verify({ me }: { me: Me }) {
  const { t } = useT();
  // Identity checks are not in the live feed, so check on a timer too.
  const request = useQuery({ queryKey: ["other", "identity", me.id], queryFn: () => api.identity(), refetchInterval: 30_000 });
  return (
    <Screen title={t("verifyTitle")} subtitle={t("verifyIntro")} back="/profile" wideBack="/profile" className="max-w-2xl">
      <div className="max-md:pt-3">
      <Loaded query={request}>
        {(data) =>
          me.profile.verified || data?.status === "approved" ? (
            <div className="card p-8 text-center"><Animation name="success" loop={false} /><p className="font-semibold text-success">{t("verifyApproved")}</p></div>
          ) : data?.status === "pending" ? (
            <div className="card p-8 text-center"><Animation name="face" /><p className="font-semibold">{t("verifyPending")}</p></div>
          ) : (
            <>
              {data?.status === "rejected" && (
                <div className="mb-4 rounded-2xl bg-error/10 p-4 text-error">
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
  const [selfie, setSelfie] = useState<File[]>([]);
  const [front, setFront] = useState<File[]>([]);
  const [back, setBack] = useState<File[]>([]);
  const send = useMutation({ mutationFn: () => api.submitIdentity(selfie[0], front[0], back[0] ?? null), onError: showError });
  const rows = [
    { label: "selfie", icon: "scan_face", files: selfie, set: setSelfie, capture: "user" },
    { label: "idFront", icon: "id_card", files: front, set: setFront, capture: undefined },
    { label: "idBack", icon: "id_card", files: back, set: setBack, capture: undefined },
  ] as const;
  return (
    <form className="card space-y-5 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); if (selfie[0] && front[0]) send.mutate(); }}>
      {rows.map((row) => (
        <div key={row.label}>
          <p className="mb-2 flex items-center gap-2 font-semibold">
            <Icon name={row.icon} />{t(row.label)}
            {row.label === "idBack" && <span className="text-[12.5px] font-normal text-muted">({t("optional")})</span>}
          </p>
          <PhotoPicker files={row.files} onChange={row.set} max={1} capture={row.capture} />
        </div>
      ))}
      <p className="flex items-center gap-2 text-[13px] text-muted"><Icon name="lock" />{t("verifyPrivacy")}</p>
      <Button type="submit" className="w-full" busy={send.isPending} disabled={!selfie[0] || !front[0]}>{t("verifySubmit")}</Button>
    </form>
  );
}
