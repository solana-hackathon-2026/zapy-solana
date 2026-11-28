import { afterEach, describe, expect, it, vi } from "vitest";

const session = vi.fn();
const generate = vi.fn();
vi.mock("@/lib/auth/session", () => ({ getFreelancerId: session }));
vi.mock("@/lib/elevenlabs", () => ({ generateVoiceNote: generate, VoiceError: class extends Error {} }));
const { POST } = await import("@/app/api/reminders/preview/route");

const post = () =>
  POST(new Request("https://zapy.test/api/reminders/preview", { method: "POST", body: "{}" }));

describe("voice preview route", () => {
  afterEach(() => vi.clearAllMocks());

  it("refuses visitors without a session before doing anything", async () => {
    session.mockResolvedValue(null);
    const response = await post();
    expect(response.status).toBe(401);
    expect(generate).not.toHaveBeenCalled();
  });

  it("goes on to check the input for a signed-in freelancer", async () => {
    session.mockResolvedValue("user-1");
    expect((await post()).status).toBe(400);
  });
});
