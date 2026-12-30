"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useShowError, useT, useToast } from "@/components/providers";
import { Badge, Button, Field, Icon, Modal, PhotoPicker, Textarea } from "@/components/ui";
import { PrivateImages } from "@/components/ui/private-images";
import { api } from "@/lib/api";
import type { Me, Task } from "@/lib/api/types";
import { dateTime } from "@/lib/format";

/** The dispute on a task, for its poster and helper. */
export function DisputePanel({ task, me }: { task: Task; me: Me }) {
  const { t, lang } = useT();
  // Disputes are not in the live feed, so check on a timer too.
  const dispute = useQuery({ queryKey: ["other", "dispute", task.id], queryFn: () => api.dispute(task.id), enabled: !!task.helper_id, refetchInterval: 30_000 }).data;
  const [form, setForm] = useState<"open" | "respond" | null>(null);
  const canOpen = !task.disputed && !!task.helper_id && (task.status === "assigned" || task.status === "in_progress");
  if (!dispute && !canOpen) return null;
  const opener = dispute?.opened_by === task.poster_id ? task.poster?.full_name : task.helper?.full_name;

  return (
    <>
      {dispute && (
        <section className={`card space-y-4 p-5 sm:p-7 ${dispute.status === "open" ? "border-error/40" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="scale" />{t(dispute.status === "open" ? "disputeActive" : "disputeOutcome")}</h2>
            <Badge tone={dispute.status === "open" ? "error" : "success"}>{t(`dispute_${dispute.status}`)}</Badge>
          </div>
          {dispute.status === "open" && <p className="text-muted">{t("disputeFrozen")}</p>}
          <div>
            <p className="text-[12.5px] text-muted">{t("disputeBy", { name: opener ?? "" })} · {dateTime(dispute.created_at, lang)}</p>
            <p className="break-words whitespace-pre-line">{dispute.reason}</p>
            <PrivateImages bucket="dispute-evidence" paths={dispute.evidence} />
          </div>
          {dispute.response && (
            <div className="rounded-xl bg-surface-alt p-4">
              <p className="text-[12.5px] font-semibold text-muted">{t("disputeResponse")}</p>
              <p className="break-words whitespace-pre-line">{dispute.response}</p>
              <PrivateImages bucket="dispute-evidence" paths={dispute.response_evidence} />
            </div>
          )}
          {dispute.admin_note && <p><span className="font-semibold">{t("adminNote")}:</span> {dispute.admin_note}</p>}
          {dispute.status === "open" && !dispute.response && dispute.opened_by !== me.id && <Button onClick={() => setForm("respond")}>{t("disputeRespond")}</Button>}
        </section>
      )}
      {canOpen && (
        <button type="button" onClick={() => setForm("open")} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-error">
          <Icon name="flag" />{t("reportProblem")}
        </button>
      )}
      {form && <DisputeForm taskId={task.id} disputeId={form === "respond" ? dispute!.id : null} onClose={() => setForm(null)} />}
    </>
  );
}

function DisputeForm({ taskId, disputeId, onClose }: { taskId: string; disputeId: string | null; onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const valid = disputeId ? text.trim().length > 0 : text.trim().length >= 10;
  const send = useMutation({
    mutationFn: () => (disputeId ? api.respondDispute(disputeId, text, files) : api.openDispute(taskId, text, files)),
    onSuccess: () => {
      toast(t(disputeId ? "disputeResponded" : "disputeSent"));
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open onClose={onClose} title={t(disputeId ? "disputeRespond" : "disputeTitle")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) send.mutate(); }}>
        {!disputeId && <p className="text-muted">{t("disputeBody")}</p>}
        <Field label={t(disputeId ? "disputeResponse" : "disputeReason")} hint={disputeId ? undefined : t("disputeReasonError")}>
          <Textarea maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("evidence")}</span>
          <PhotoPicker files={files} onChange={setFiles} max={5} />
        </div>
        <Button type="submit" className="w-full" busy={send.isPending} disabled={!valid}>{t(disputeId ? "send" : "disputeSubmit")}</Button>
      </form>
    </Modal>
  );
}
