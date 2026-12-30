"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useShowError, useT } from "@/components/providers";
import { Button, Icon } from "@/components/ui";
import { api } from "@/lib/api";
import { isChatVideo } from "@/lib/api/images";
import { chatLimits, type Message } from "@/lib/api/types";
import { dateTime } from "@/lib/format";

export type ChatItem = {
  id: string | number; mine: boolean; body: string; created_at: string;
  /** Shown above the other side's messages. */
  from?: string;
  media?: { path: string; type: string } | null;
};

export const supportItems = (messages: Message[], staffView: boolean, team: string): ChatItem[] =>
  messages.map((m) => ({ id: m.id, body: m.body, created_at: m.created_at, mine: m.from_staff === staffView, from: m.from_staff ? team : undefined }));

export function Chat({ messages, onSend, busy, placeholder, attach, maxLength = 2000 }: {
  messages: ChatItem[]; onSend: (body: string, file: File | null) => Promise<unknown>; busy: boolean;
  placeholder: string; attach?: boolean; maxLength?: number;
}) {
  const { t, lang } = useT();
  const showError = useShowError();
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  const send = async () => {
    const text = body.trim();
    const sending = file;
    if ((!text && !sending) || busy) return;
    setBody("");
    setFile(null);
    await onSend(text, sending).catch(() => {
      setBody(text);
      setFile(sending);
    });
  };
  const choose = (chosen: File | undefined) => {
    if (!chosen) return;
    try {
      isChatVideo(chosen);
      setFile(chosen);
    } catch (error) {
      showError(error);
    }
  };
  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`bubble flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.mine ? "rounded-br-md bg-brand text-on-brand" : "rounded-bl-md bg-surface-alt"}`}>
              {!m.mine && m.from && <p className="text-[11px] font-bold text-brand-ink">{m.from}</p>}
              {m.media && <Media {...m.media} onLoad={() => m.id === messages.at(-1)?.id && end.current?.scrollIntoView({ block: "nearest" })} />}
              {m.body && <p className="break-words whitespace-pre-wrap">{m.body}</p>}
              <p className="mt-0.5 text-[11px] opacity-70">{dateTime(m.created_at, lang)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      {file && (
        <p className="flex items-center gap-2 border-t border-line px-4 pt-2 text-[12.5px]">
          <Icon name={file.type.startsWith("video/") ? "video" : "image"} className="text-brand" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <button type="button" className="grid h-8 w-8 place-items-center" onClick={() => setFile(null)} aria-label={t("chatRemoveFile")}><Icon name="close" /></button>
        </p>
      )}
      <form className={`flex gap-2 p-3 ${file ? "" : "border-t border-line"}`} onSubmit={(e) => { e.preventDefault(); void send(); }}>
        {attach && (
          <>
            <input ref={picker} type="file" hidden accept={["image/*", ...chatLimits.videoTypes].join(",")} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
            <Button type="button" variant="secondary" className="!w-12 !px-0" disabled={busy} onClick={() => picker.current?.click()} aria-label={t("chatAttach")}><Icon name="image" /></Button>
          </>
        )}
        <input className="input" maxLength={maxLength} value={body} onChange={(e) => setBody(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
        <Button type="submit" className="!w-12 !px-0" busy={busy} disabled={!body.trim() && !file} aria-label={t("send")}>{!busy && <Icon name="send" />}</Button>
      </form>
    </>
  );
}

/** A photo or video from the private chat bucket, through a short-lived address. */
function Media({ path, type, onLoad }: { path: string; type: string; onLoad: () => void }) {
  const { t } = useT();
  // Addresses last 10 minutes; its own query key so a new message does not reload it.
  const url = useQuery({ queryKey: ["media", path], queryFn: () => api.privateUrl("chat-media", path), staleTime: 8 * 60_000 }).data;
  if (!url) return <div className="skeleton mb-1 h-40 w-56" />;
  if (type === "video") return <video src={url} controls playsInline preload="metadata" onLoadedMetadata={onLoad} className="mb-1 max-h-72 w-full rounded-xl" />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} onLoad={onLoad} alt={t("chatPhoto")} className="mb-1 max-h-72 rounded-xl" />
    </a>
  );
}
