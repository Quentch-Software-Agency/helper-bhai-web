"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useSettings, useShowError, useT } from "@/components/providers";
import { HeaderAction, RequireAuth, Screen } from "@/components/shell/shell";
import { Animation, Icon } from "@/components/ui";
import { api } from "@/lib/api";
import type { Me } from "@/lib/api/types";
import { Chat, supportItems } from "./chat";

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
    <Screen
      title={t("supportTitle")}
      subtitle={t("supportIntro")}
      back="/profile"
      className="max-w-3xl max-md:!px-0 max-md:!py-0"
      actions={whatsapp && <HeaderAction external icon="whatsapp" label={t("whatsappChat")} href={`https://wa.me/${whatsapp.replace("+", "")}`} />}
      wideActions={
        whatsapp && (
          <a className="btn btn-secondary btn-sm" href={`https://wa.me/${whatsapp.replace("+", "")}`} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" className="text-success" />{t("whatsappChat")}
          </a>
        )
      }
    >
      <section className="card flex h-[62dvh] min-h-96 flex-col overflow-hidden max-md:h-[calc(100dvh-129px-env(safe-area-inset-top))] max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:pb-[env(safe-area-inset-bottom)] max-md:shadow-none">
        {!messages.length && (
          <div className="m-auto p-6 text-center"><Animation name="chat" /><p className="text-muted">{t("supportEmpty")}</p></div>
        )}
        <div className={`flex min-h-0 flex-col ${messages.length ? "flex-1" : ""}`}>
          <Chat messages={supportItems(messages, false, t("supportTeam"))} placeholder={t("supportPlaceholder")} busy={send.isPending} onSend={(body) => send.mutateAsync(body)} />
        </div>
      </section>
    </Screen>
  );
}
