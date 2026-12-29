"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useShowError, useT } from "@/components/providers";
import { RequireAuth, Screen, useChats } from "@/components/shell/shell";
import { Avatar, Empty, Icon, LinkButton, Loaded } from "@/components/ui";
import { api } from "@/lib/api";
import { chatLimits, type ChatSummary, type Me } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { Chat } from "./chat";

/** The other person in a chat, and how much of it I have not read. */
export function chatSide(chat: ChatSummary, me: string) {
  const poster = chat.poster_id === me;
  const other = poster ? chat.helper : chat.poster;
  return { otherId: poster ? chat.helper_id : chat.poster_id, name: other?.full_name ?? "", photo: other?.photo_path, unread: poster ? chat.poster_unread : chat.helper_unread };
}

export function MessagesPage() {
  return <RequireAuth>{(me) => <List me={me} />}</RequireAuth>;
}

function List({ me }: { me: Me }) {
  const { t } = useT();
  const query = useChats();
  return (
    <Screen title={t("chatTitle")} subtitle={t("chatSubtitle")} back="/" className="max-w-3xl">
      <Loaded query={query}>
        {(rows) =>
          rows.length ? (
            <ul className="card rows divide-y divide-line overflow-hidden">
              {rows.map((chat) => {
                const side = chatSide(chat, me.id);
                return (
                  <li key={chat.task_id}>
                    <Link href={`/messages/${chat.task_id}`} className="press flex items-center gap-3 p-4 hover:bg-surface-alt">
                      <Avatar name={side.name} src={api.photoUrl("avatars", side.photo)} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-semibold">{side.name}</span>
                          {chat.last_message_at && <span className="shrink-0 text-[11px] text-muted">{timeAgo(chat.last_message_at, t)}</span>}
                        </span>
                        <span className="block truncate text-[12.5px] text-muted">{chat.task.title}</span>
                        <span className={`block truncate text-[13px] ${side.unread ? "font-semibold" : "text-muted"}`}>
                          {chat.last_message ?? t(chat.last_message_at ? "chatMedia" : "chatEmptyThread")}
                        </span>
                      </span>
                      {side.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-on-brand">{Math.min(side.unread, 99)}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title={t("chatNoneTitle")} body={t("chatNoneBody")} />
          )
        }
      </Loaded>
    </Screen>
  );
}

export function ThreadPage() {
  return <RequireAuth>{(me) => <Thread me={me} />}</RequireAuth>;
}

function Thread({ me }: { me: Me }) {
  const { taskId } = useParams<{ taskId: string }>();
  const { t } = useT();
  const showError = useShowError();
  const chats = useChats();
  const chat = chats.data?.find((c) => c.task_id === taskId);
  const messages = useQuery({ queryKey: ["chat", "messages", taskId, me.id], queryFn: () => api.chatMessages(taskId), enabled: !!chat }).data ?? [];
  const send = useMutation({ mutationFn: (v: { body: string; file: File | null }) => api.sendChat(taskId, v.body, v.file), onError: showError });
  const side = chat && chatSide(chat, me.id);
  const unread = side?.unread ?? 0;
  useEffect(() => {
    if (unread) void api.markChatRead(taskId).catch(() => {});
  }, [taskId, unread]);

  return (
    <Screen title={side?.name ?? t("chatTitle")} subtitle={chat?.task.title} back="/messages" className="max-w-3xl max-md:!px-0 max-md:!py-0">
      <Loaded query={chats}>
        {() =>
          !chat || !side ? (
            <Empty title={t("chatNoneTitle")} body={t("chatNoneBody")}>
              <LinkButton href="/messages">{t("chatTitle")}</LinkButton>
            </Empty>
          ) : (
            <section className="card flex h-[65dvh] min-h-96 flex-col overflow-hidden max-md:h-[calc(100dvh-129px-env(safe-area-inset-top))] max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:pb-[env(safe-area-inset-bottom)] max-md:shadow-none">
              <header className="flex items-center gap-3 border-b border-line px-4 py-2 text-[12.5px]">
                <Icon name="lock" className="text-muted" />
                <span className="min-w-0 flex-1 text-muted">{t("chatPrivate", { name: side.name })}</span>
                <Link href={`/tasks/${taskId}`} className="link shrink-0 font-semibold">{t("chatViewTask")}</Link>
              </header>
              {chat.task.status === "cancelled" ? (
                <>
                  <p className="bg-surface-alt px-4 py-2 text-[13px]">{t("chatClosed")}</p>
                  <div className="flex min-h-0 flex-1 flex-col [&>form]:hidden">
                    <Chat messages={items(messages, me.id)} busy={false} placeholder={t("chatPlaceholder")} onSend={async () => {}} />
                  </div>
                </>
              ) : (
                <Chat messages={items(messages, me.id)} attach maxLength={chatLimits.body} placeholder={t("chatPlaceholder")} busy={send.isPending} onSend={(body, file) => send.mutateAsync({ body, file })} />
              )}
            </section>
          )
        }
      </Loaded>
    </Screen>
  );
}

const items = (messages: Awaited<ReturnType<typeof api.chatMessages>>, me: string) =>
  messages.map((m) => ({
    id: m.id, body: m.body, created_at: m.created_at, mine: m.sender_id === me,
    media: m.media_path && m.media_type ? { path: m.media_path, type: m.media_type } : null,
  }));
