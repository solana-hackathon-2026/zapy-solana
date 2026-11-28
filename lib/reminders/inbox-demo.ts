// Demo inbox until messages are stored (needs login and the database).
// Sent messages use the same sentences as the new message page; replies are written by hand.
import { messageText, type Language, type MessageKind, type Reason } from "@/lib/elevenlabs/reminder";

export type InboxMessage = {
  id: string;
  direction: "sent" | "received";
  /** What a sent message was about. Replies from the client have no kind. */
  kind: MessageKind | null;
  /** ISO date and time. */
  at: string;
  seconds: number;
  /** What was spoken, in the client's language. */
  text: string;
  /** The same message in the freelancer's language. */
  translation: string;
  /** Sent: whether the client played it. Received: whether you played it. */
  heard: boolean;
};

export type Conversation = {
  id: string;
  client: string;
  language: Language;
  languageLabel: string;
  invoiceNumber: string;
  messages: InboxMessage[];
};

const ME = "Michella";

function sent(
  id: string,
  at: string,
  seconds: number,
  heard: boolean,
  invoice: { client: string; language: Language; invoiceNumber: string; amountEurCents: number; dueDate: string },
  kind: MessageKind,
  reason: Reason,
): InboxMessage {
  const input = { ...invoice, clientName: invoice.client, freelancerName: ME, kind, reason };
  return {
    id,
    direction: "sent",
    kind,
    at,
    seconds,
    heard,
    text: messageText(input),
    translation: messageText({ ...input, language: "en" }),
  };
}

const anna = { client: "Anna", language: "es", invoiceNumber: "2026-014", amountEurCents: 25_000, dueDate: "2026-11-20" } as const;
const lukas = { client: "Lukas", language: "de", invoiceNumber: "2026-011", amountEurCents: 120_000, dueDate: "2026-11-30" } as const;
const giulia = { client: "Giulia", language: "it", invoiceNumber: "2026-016", amountEurCents: 48_000, dueDate: "2026-12-02" } as const;

export const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: "anna",
    client: anna.client,
    language: anna.language,
    languageLabel: "Español",
    invoiceNumber: anna.invoiceNumber,
    messages: [
      sent("a1", "2026-11-21T09:12:00", 14, true, anna, "reminder", "overdue"),
      {
        id: "a2",
        direction: "received",
        kind: null,
        at: "2026-11-21T10:40:00",
        seconds: 9,
        heard: true,
        text: "¡Hola Michella! Perdona el retraso. Te pago el viernes sin falta.",
        translation: "Hi Michella! Sorry for the delay. I'll pay you on Friday for sure.",
      },
      sent("a3", "2026-11-25T08:30:00", 16, true, anna, "claim", "partial"),
      {
        id: "a4",
        direction: "received",
        kind: null,
        at: "2026-11-27T18:05:00",
        seconds: 7,
        heard: false,
        text: "Uy, tienes razón. Te envío lo que falta hoy mismo.",
        translation: "Oops, you're right. I'm sending you the rest today.",
      },
    ],
  },
  {
    id: "lukas",
    client: lukas.client,
    language: lukas.language,
    languageLabel: "Deutsch",
    invoiceNumber: lukas.invoiceNumber,
    messages: [
      sent("l1", "2026-11-24T14:02:00", 15, true, lukas, "correction", "amount"),
      {
        id: "l2",
        direction: "received",
        kind: null,
        at: "2026-11-24T16:20:00",
        seconds: 6,
        heard: true,
        text: "Danke Michella, die neue Rechnung passt so.",
        translation: "Thanks Michella, the new invoice is fine like this.",
      },
    ],
  },
  {
    id: "giulia",
    client: giulia.client,
    language: giulia.language,
    languageLabel: "Italiano",
    invoiceNumber: giulia.invoiceNumber,
    messages: [sent("g1", "2026-11-28T09:00:00", 13, false, giulia, "reminder", "due_soon")],
  },
];

/** The newest message of a conversation. */
export const lastMessage = (conversation: Conversation) => conversation.messages[conversation.messages.length - 1];

/** Replies from the client you have not played yet. */
export const unheardReplies = (conversation: Conversation) =>
  conversation.messages.filter((m) => m.direction === "received" && !m.heard).length;
