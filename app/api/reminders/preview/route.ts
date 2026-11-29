import { z } from "zod";
import { getFreelancerId } from "@/lib/auth/session";
import { generateVoiceNote, VoiceError } from "@/lib/elevenlabs";
import { ALL_REASONS, isReasonOf, KIND_KEYS, LANGUAGES, messageText } from "@/lib/elevenlabs/reminder";
import { MAX_SPEED, MIN_SPEED, TONE_KEYS, VOICE_IDS } from "@/lib/elevenlabs/voices";

// Builds a voice message preview (reminder, correction or claim). It never sends anything: the freelancer reviews it first.
// The sentences are written in advance, but client name, your name and invoice number are short
// free text that gets spoken, so only a signed-in freelancer gets live ElevenLabs audio. Without a
// session (the public demo, #44) the route still answers with the text in simulated mode, and the
// page reads it with the browser's own voice: no key is used and no credits are spent.
// Live audio is still off in production (see simulatedReason in lib/elevenlabs).
const Body = z.object({
  clientName: z.string().trim().min(1).max(60),
  freelancerName: z.string().trim().min(1).max(60),
  invoiceNumber: z.string().trim().min(1).max(30),
  amountEurCents: z.number().int().positive().max(100_000_000),
  dueDate: z.iso.date(),
  language: z.enum(LANGUAGES),
  /** The freelancer's own language, to check what the message says. */
  ownLanguage: z.enum(LANGUAGES).default("en"),
  kind: z.enum(KIND_KEYS).default("reminder"),
  reason: z.enum(ALL_REASONS),
  voiceId: z.enum(VOICE_IDS),
  tone: z.enum(TONE_KEYS),
  speed: z.number().min(MIN_SPEED).max(MAX_SPEED),
  /** Sent by the public demo: never live audio, even if the visitor has a session. */
  demo: z.boolean().default(false),
}).refine((body) => isReasonOf(body.kind, body.reason), { path: ["reason"] });

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ code: "INVALID_INPUT" }, { status: 400 });
  }

  const { voiceId, tone, speed, ownLanguage, demo, ...message } = parsed.data;
  const text = messageText(message);
  // Same message in the freelancer's language, so they know exactly what the client hears.
  const translation = ownLanguage === message.language ? null : messageText({ ...message, language: ownLanguage });
  const signedIn = !demo && Boolean(await getFreelancerId());
  try {
    const note = await generateVoiceNote(text, { voiceId, tone, speed }, { signedIn });
    return Response.json({ text, translation, ...note }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Voice note failed", cause);
    // Only the HTTP status and ElevenLabs' short reason go to the page, never the key.
    const httpStatus = cause instanceof VoiceError ? cause.httpStatus : null;
    const reason =
      cause instanceof VoiceError
        ? cause.reason
        : cause instanceof Error && cause.name === "TimeoutError"
          ? "timeout"
          : "network_error";
    return Response.json({ code: "VOICE_UNAVAILABLE", httpStatus, reason, text }, { status: 502 });
  }
}
