import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type LiveConfig, cancelLive, checkLive, startLive } from "@/lib/vonage/live";

const config: LiveConfig = {
  mode: "live",
  applicationId: "app-id",
  privateKey: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey,
};

function answer(status: number, body: object | null = null) {
  const fetch = vi.fn().mockResolvedValue(
    new Response(body && JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe("startLive", () => {
  it("asks for a 6 digit SMS code that lasts 5 minutes", async () => {
    const fetch = answer(202, { request_id: "abc" });
    expect(await startLive(config, "+34600000000")).toEqual({ requestId: "abc" });

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("https://api.nexmo.com/v2/verify/");
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toMatch(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/);
    expect(JSON.parse(options.body)).toEqual({
      brand: "Zapy",
      code_length: 6,
      channel_timeout: 300,
      workflow: [{ channel: "sms", to: "34600000000" }],
    });
  });

  it.each([
    [402, "no-balance"],
    [409, "conflict"],
    [422, "invalid-number"],
    [429, "rate-limited"],
    [401, "service"],
    [500, "service"],
  ])("maps HTTP %i to %s without repeating the response", async (status, kind) => {
    answer(status, { detail: "number 34600000000 rejected" });
    const error = await startLive(config, "+34600000000").catch((cause) => cause);
    expect(error).toMatchObject({ kind, status });
    expect(`${error.message} ${error.stack} ${JSON.stringify(error)}`).not.toContain("34600000000");
  });

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(startLive(config, "+34600000000")).rejects.toMatchObject({ kind: "service" });
  });

  it("rejects an answer without a request id", async () => {
    answer(202, {});
    await expect(startLive(config, "+34600000000")).rejects.toMatchObject({ kind: "service" });
  });
});

describe("checkLive", () => {
  it.each([
    [200, "ok"],
    [400, "wrong"],
    [404, "expired"],
    [410, "expired"],
  ])("maps HTTP %i to %s", async (status, result) => {
    const fetch = answer(status, {});
    expect(await checkLive(config, "abc", "123456")).toBe(result);
    expect(fetch.mock.calls[0][0]).toBe("https://api.nexmo.com/v2/verify/abc");
  });

  it("does not treat a service failure as a wrong code", async () => {
    answer(500);
    await expect(checkLive(config, "abc", "123456")).rejects.toMatchObject({ kind: "service" });
  });
});

describe("cancelLive", () => {
  it("says whether Vonage cancelled the request", async () => {
    const fetch = answer(204);
    expect(await cancelLive(config, "abc")).toBe(true);
    expect(fetch.mock.calls[0][1].method).toBe("DELETE");

    answer(403);
    expect(await cancelLive(config, "abc")).toBe(false);
  });
});
