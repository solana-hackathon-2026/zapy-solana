import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { generateVoiceNote, simulatedReason } = await import("@/lib/elevenlabs");

const options = { voiceId: "x", tone: "friendly" as const, speed: 1 };

describe("live voice stays simulated in production to control spend", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("never calls ElevenLabs in a production build, even with a key", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    vi.stubEnv("NODE_ENV", "production");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    await expect(generateVoiceNote("Hi", options)).resolves.toEqual({
      mode: "simulated",
      audioBase64: null,
      simulatedReason: "production",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("treats every Vercel deployment as production", () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL", "1");
    expect(simulatedReason()).toBe("production");
  });

  it("runs live locally with a key, and simulated without one", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    expect(simulatedReason()).toBeNull();
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    expect(simulatedReason()).toBe("no_key");
  });

  it("never spends credits for a visitor without a session, even locally with a key", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("ELEVENLABS_API_KEY", "test");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    await expect(generateVoiceNote("Hi", options, { signedIn: false })).resolves.toEqual({
      mode: "simulated",
      audioBase64: null,
      simulatedReason: "demo",
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});
