import "server-only";
import { integrationMode } from "../integration";
import { DEFAULT_VOICE_ID, TONES, type Tone } from "./voices";

// Single entry point for reminder voice notes.
// Without ELEVENLABS_API_KEY it runs in simulated mode and returns no audio.

/** Why there is no live audio, or null when ElevenLabs is called. */
/** "demo": nobody is signed in, so the public demo gets the text and the browser voice only. */
export type SimulatedReason = "no_key" | "production" | "demo";

/**
 * Live audio spends ElevenLabs credits, so a production build (Vercel, or `npm run build` +
 * `npm start`) never calls ElevenLabs, even with a key. The preview route requires a session,
 * but anyone with a phone can get one: set a spend limit before removing this check (#15).
 */
export function simulatedReason(): SimulatedReason | null {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) return "production";
  return integrationMode("ELEVENLABS_API_KEY") === "live" ? null : "no_key";
}

export const mode = () => (simulatedReason() ? "simulated" : "live");

/** ElevenLabs normally answers in 2 to 5 seconds. */
const TIMEOUT_MS = 20_000;

// This model speaks many languages and detects the language from the text.
const MODEL_ID = "eleven_multilingual_v2";

/** A failed ElevenLabs call, with a reason that is safe to show in the page. */
export class VoiceError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly reason: string,
  ) {
    super(`ElevenLabs ${httpStatus}: ${reason}`);
  }
}

// ElevenLabs answers errors like {"detail":{"status":"invalid_api_key","message":"..."}}.
function readStatus(body: string): string {
  try {
    const detail = JSON.parse(body).detail;
    return String(detail?.status ?? detail?.[0]?.type ?? "unknown");
  } catch {
    return "unknown";
  }
}

export type VoiceOptions = { voiceId: string; tone: Tone; speed: number };

export type VoiceNote =
  | { mode: "live"; audioBase64: string; usedDefaultVoice: boolean }
  | { mode: "simulated"; audioBase64: null; simulatedReason: SimulatedReason };

export async function generateVoiceNote(
  text: string,
  options: VoiceOptions,
  { signedIn = true }: { signedIn?: boolean } = {},
): Promise<VoiceNote> {
  // Visitors without a session never spend ElevenLabs credits.
  const reason = signedIn ? simulatedReason() : "demo";
  if (reason) return { mode: "simulated", audioBase64: null, simulatedReason: reason };
  try {
    return { mode: "live", audioBase64: await speak(text, options), usedDefaultVoice: false };
  } catch (cause) {
    // The chosen voice is not in this ElevenLabs account: use the default voice instead.
    if (cause instanceof VoiceError && cause.reason === "voice_not_found" && options.voiceId !== DEFAULT_VOICE_ID) {
      const audio = await speak(text, { ...options, voiceId: DEFAULT_VOICE_ID });
      return { mode: "live", audioBase64: audio, usedDefaultVoice: true };
    }
    throw cause;
  }
}

async function speak(text: string, options: VoiceOptions): Promise<string> {
  const { stability, similarity_boost, style } = TONES[options.tone];
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${options.voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: MODEL_ID,
        voice_settings: { stability, similarity_boost, style, speed: options.speed },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    const body = await response.text();
    console.error(`ElevenLabs error ${response.status}: ${body}`);
    throw new VoiceError(response.status, readStatus(body));
  }
  return Buffer.from(await response.arrayBuffer()).toString("base64");
}
