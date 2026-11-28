"use client";

import { useState } from "react";
import { ZapyMark } from "@/components/brand";
import { Badge, Button, ButtonLink, GlassCard } from "@/components/ui";
import type { MessageKind } from "@/lib/elevenlabs/reminder";
import {
  DEMO_CONVERSATIONS,
  lastMessage,
  unheardReplies,
  type Conversation,
  type InboxMessage,
} from "@/lib/reminders/inbox-demo";
import { cx } from "@/lib/ui/cx";

type Filter = "all" | "sent" | "received";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sent", label: "Sent" },
  { value: "received", label: "Received" },
];
const KIND_LABELS: Record<MessageKind, string> = {
  reminder: "Payment reminder",
  correction: "Corrected invoice",
  claim: "Payment claim",
};

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
const duration = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;

/** `canWrite` is false in the public demo, where no new message can be created. */
export function Inbox({ canWrite = true }: { canWrite?: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState(DEMO_CONVERSATIONS[0].id);
  const open = DEMO_CONVERSATIONS.find((c) => c.id === openId) ?? DEMO_CONVERSATIONS[0];
  const shown = open.messages.filter((m) => filter === "all" || m.direction === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Show" className="glass relative flex gap-1 rounded-full p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cx(
                "min-h-touch rounded-full px-4 text-sm transition",
                filter === f.value ? "glass-raised font-semibold" : "font-medium text-fg-muted hover:bg-hover",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Badge tone="warning">Demo messages</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <GlassCard as="section" aria-label="Clients" className="self-start p-2 md:p-2">
          <ul className="flex flex-col gap-1">
            {DEMO_CONVERSATIONS.map((conversation) => (
              <li key={conversation.id}>
                <ConversationButton
                  conversation={conversation}
                  open={conversation.id === open.id}
                  onOpen={() => setOpenId(conversation.id)}
                />
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard as="section" aria-labelledby="thread-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="thread-title" className="text-xl font-semibold">
                {open.client}
              </h2>
              <p className="text-sm text-fg-muted">
                Invoice {open.invoiceNumber} · speaks {open.languageLabel}
              </p>
            </div>
            {canWrite ? (
              <ButtonLink href="/reminders" size="md">
                New voice message
              </ButtonLink>
            ) : (
              <Button disabled>New voice message</Button>
            )}
          </div>
          {shown.length === 0 ? (
            <p className="py-8 text-center text-fg-muted">
              No {filter === "sent" ? "sent messages" : "replies"} with {open.client} yet.
            </p>
          ) : (
            <ol className="flex flex-col gap-3">
              {shown.map((message) => (
                <Bubble key={message.id} message={message} client={open.client} />
              ))}
            </ol>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

function ConversationButton({
  conversation,
  open,
  onOpen,
}: {
  conversation: Conversation;
  open: boolean;
  onOpen: () => void;
}) {
  const last = lastMessage(conversation);
  const unheard = unheardReplies(conversation);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={open}
      className={cx(
        "flex w-full items-center gap-3 rounded-control border px-3 py-2 text-left transition",
        open ? "glass-raised border-accent" : "border-transparent hover:bg-hover",
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-accent-from to-accent-to font-bold text-on-accent"
      >
        {conversation.client[0]}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold">{conversation.client}</span>
          <span className="text-xs text-fg-muted">{time(last.at)}</span>
        </span>
        <span className="truncate text-sm text-fg-muted">
          {last.direction === "sent" ? "You: " : ""}
          {last.translation}
        </span>
      </span>
      {unheard > 0 && (
        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-bg">
          {unheard}
          <span className="sr-only"> new {unheard === 1 ? "reply" : "replies"}</span>
        </span>
      )}
    </button>
  );
}

function Bubble({ message, client }: { message: InboxMessage; client: string }) {
  const mine = message.direction === "sent";
  return (
    <li className={cx("flex", mine ? "justify-end" : "justify-start")}>
      <article
        className={cx(
          "relative flex max-w-[34rem] flex-col gap-2 rounded-card px-4 py-3",
          mine
            ? "rounded-br-md bg-linear-to-br from-accent-from/30 to-accent-to/30 shadow-[inset_0_1px_0_var(--glass-edge)]"
            : "glass rounded-bl-md",
        )}
      >
        <header className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <span className="font-semibold text-fg">{mine ? `You → ${client}` : `${client} → you`}</span>
          <span>{mine && message.kind ? KIND_LABELS[message.kind] : "Voice reply"}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={message.at}>{time(message.at)}</time>
        </header>
        <Waveform id={message.id} seconds={message.seconds} mine={mine} />
        <p className="italic">“{message.text}”</p>
        <p className="text-sm text-fg-muted">
          <span className="font-semibold">In your language:</span> {message.translation}
        </p>
        <p className="text-xs text-fg-muted">
          {mine ? (message.heard ? "Played by client" : "Not played yet") : message.heard ? "Played" : "New"}
        </p>
      </article>
    </li>
  );
}

/** A decorative waveform; the demo has no recordings yet, so it does not play. */
function Waveform({ id, seconds, mine }: { id: string; seconds: number; mine: boolean }) {
  const seed = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const bars = Array.from({ length: 28 }, (_, i) => 30 + ((seed * (i + 3) * 37) % 70));
  return (
    <div className="flex items-center gap-3">
      {mine ? (
        <ZapyMark className="size-8 shrink-0" />
      ) : (
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-hover">
          {/* A microphone: the client recorded this. */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </span>
      )}
      <span aria-hidden="true" className="flex h-7 flex-1 items-center gap-0.5">
        {bars.map((height, i) => (
          <span
            key={i}
            style={{ height: `${height}%` }}
            className={cx("w-1 rounded-full", mine ? "bg-fg/45" : "bg-accent/60")}
          />
        ))}
      </span>
      <span className="text-xs text-fg-muted tabular-nums">
        <span className="sr-only">Voice note, </span>
        {duration(seconds)}
      </span>
    </div>
  );
}
