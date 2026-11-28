import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { generateVoiceNote } = await import("@/lib/elevenlabs");
const { DEFAULT_VOICE_ID } = await import("@/lib/elevenlabs/voices");

const notFound = () =>
  new Response(JSON.stringify({ detail: { status: "voice_not_found" } }), { status: 404 });
const audio = () => new Response(new Uint8Array([1, 2, 3]), { status: 200 });

describe("voice fallback", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the default voice when the chosen one is not in the account", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    const fetch = vi.fn().mockResolvedValueOnce(notFound()).mockResolvedValueOnce(audio());
    vi.stubGlobal("fetch", fetch);

    const note = await generateVoiceNote("Hi", { voiceId: "missing", tone: "friendly", speed: 1 });

    expect(note).toEqual({ mode: "live", audioBase64: "AQID", usedDefaultVoice: true });
    expect(fetch.mock.calls[1][0]).toContain(DEFAULT_VOICE_ID);
  });

  it("does not retry other errors", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetch);

    await expect(generateVoiceNote("Hi", { voiceId: "x", tone: "friendly", speed: 1 })).rejects.toThrow("401");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
