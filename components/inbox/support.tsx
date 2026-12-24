"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useSettings, useShowError, useT } from "@/components/providers";
import { RequireAuth } from "@/components/shell/shell";
import { Animation, Icon, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import { Chat } from "./chat";

export function SupportPage() {
  return <RequireAuth>{(me) => <Support me={me} />}</RequireAuth>;
}

function Support({ me }: { me: Me }) {
  const { t } = useT();
  const showError = useShowError();
  const whatsapp = useSettings().data?.support_whatsapp;
  const conversation = useQuery({ queryKey: ["support", "mine", me.id], queryFn: () => api.conversation() }).data;
  const messages = useQuery({ queryKey: ["support", "messages", conversation?.id], queryFn: () => api.messages(conversation!.id), enabled: !!conversation }).data ?? [];
  const send = useMutation({ mutationFn: (body: string) => api.sendSupport(body), onError: showError });
  const unread = conversation?.user_unread ?? 0;
  useEffect(() => {
    if (unread) void api.markSupportRead().catch(() => {});
  }, [unread]);

  return (
    <div className="shell max-w-3xl py-8">
      <PageHeader title={t("supportTitle")} subtitle={t("supportIntro")}>
        {whatsapp && (
          <a className="btn btn-secondary btn-sm" href={`https://wa.me/${whatsapp.replace("+", "")}`} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" className="text-success" />{t("whatsappChat")}
          </a>
        )}
      </PageHeader>
      <section className="card flex h-[62dvh] min-h-96 flex-col overflow-hidden">
        {!messages.length && (
          <div className="m-auto p-6 text-center"><Animation name="chat" /><p className="text-muted">{t("supportEmpty")}</p></div>
        )}
        <div className={`flex min-h-0 flex-col ${messages.length ? "flex-1" : ""}`}>
          <Chat messages={messages} busy={send.isPending} onSend={(body) => send.mutateAsync(body)} />
        </div>
      </section>
    </div>
  );
}
