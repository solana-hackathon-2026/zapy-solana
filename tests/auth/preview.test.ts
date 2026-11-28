import { afterEach, describe, expect, it, vi } from "vitest";

const session = vi.fn();
const generate = vi.fn();
vi.mock("@/lib/auth/session", () => ({ getFreelancerId: session }));
vi.mock("@/lib/elevenlabs", () => ({ generateVoiceNote: generate, VoiceError: class extends Error {} }));
const { POST } = await import("@/app/api/reminders/preview/route");

const { MESSAGE_KINDS } = await import("@/lib/elevenlabs/reminder");
const { VOICE_IDS } = await import("@/lib/elevenlabs/voices");

const post = (body: unknown = {}) =>
  POST(new Request("https://zapy.test/api/reminders/preview", { method: "POST", body: JSON.stringify(body) }));

const valid = {
  clientName: "Ana",
  freelancerName: "Michella",
  invoiceNumber: "INV-1",
  amountEurCents: 12_000,
  dueDate: "2026-12-01",
  language: "es",
  kind: "reminder",
  reason: MESSAGE_KINDS.reminder[0],
  voiceId: VOICE_IDS[0],
  tone: "friendly",
  speed: 1,
};

describe("voice preview route", () => {
  afterEach(() => vi.clearAllMocks());

  it("gives visitors without a session the text only, never live audio (public demo)", async () => {
    session.mockResolvedValue(null);
    generate.mockResolvedValue({ mode: "simulated", audioBase64: null, simulatedReason: "demo" });
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(generate).toHaveBeenCalledWith(expect.any(String), expect.any(Object), { signedIn: false });
  });

  it("never gives live audio to the demo, even with a session", async () => {
    session.mockResolvedValue("user-1");
    generate.mockResolvedValue({ mode: "simulated", audioBase64: null, simulatedReason: "demo" });
    expect((await post({ ...valid, demo: true })).status).toBe(200);
    expect(session).not.toHaveBeenCalled();
    expect(generate).toHaveBeenCalledWith(expect.any(String), expect.any(Object), { signedIn: false });
  });

  it("goes on to check the input for a signed-in freelancer", async () => {
    session.mockResolvedValue("user-1");
    expect((await post()).status).toBe(400);
  });
});
