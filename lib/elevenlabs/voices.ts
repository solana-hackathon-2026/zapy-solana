// Voices and speeds the freelancer can pick. No server-only import, so the page can use it too.
// Add a voice: in ElevenLabs open Voices, pick one, "..." → Copy voice ID, and add a line here.
// Only voices in your own ElevenLabs account work. Some older voices were removed from new accounts.
// If one is missing, the app falls back to DEFAULT_VOICE_ID and says so on the page.
export const VOICES = [
  { id: "JBFqnCBsd6RMkjVDRZzb", label: "George (warm, calm)" },
  { id: "21m00Tcm4TlvDq8ikWAM", label: "Rachel (clear, neutral)" },
  { id: "IKne3meq5aSn9XLyUdCD", label: "Charlie (casual)" },
] as const;

export const DEFAULT_VOICE_ID = VOICES[0].id;

export type VoiceId = (typeof VOICES)[number]["id"];
export const VOICE_IDS = VOICES.map((v) => v.id) as [VoiceId, ...VoiceId[]];

// "Tone" changes how the voice is read, not the words.
// stability: higher = steadier and more serious, lower = more expressive.
// style: higher = more emotion. speed: 0.7 (slow) to 1.2 (fast), 1 is normal.
export const TONES = {
  friendly: { label: "Friendly", stability: 0.4, similarity_boost: 0.75, style: 0.3 },
  neutral: { label: "Neutral", stability: 0.6, similarity_boost: 0.75, style: 0 },
  firm: { label: "Firm", stability: 0.85, similarity_boost: 0.8, style: 0 },
} as const;

export type Tone = keyof typeof TONES;
export const TONE_KEYS = Object.keys(TONES) as [Tone, ...Tone[]];

export const MIN_SPEED = 0.7;
export const MAX_SPEED = 1.2;
