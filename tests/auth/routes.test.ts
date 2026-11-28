import { readdirSync } from "node:fs";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clientIp, isSameOrigin, readField } from "@/lib/auth/request";
import { config, proxy } from "@/proxy";

const request = (headers: Record<string, string>, body?: string) =>
  new Request("https://zapy.test/api/auth/request-code", { method: "POST", headers, body });

describe("isSameOrigin", () => {
  it("accepts this site only", () => {
    const host = "zapy.test";
    expect(isSameOrigin(request({ host, origin: "https://zapy.test" }))).toBe(true);
    expect(isSameOrigin(request({ host, origin: "https://other.test" }))).toBe(false);
    expect(isSameOrigin(request({ host, origin: "null" }))).toBe(false);
    expect(isSameOrigin(request({ host }))).toBe(false);
  });
});

describe("request values", () => {
  it("reads the first forwarded address", () => {
    expect(clientIp(request({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(request({}))).toBe("unknown");
  });

  it("reads short text fields only", async () => {
    expect(await readField(request({}, '{"code":"123456"}'), "code")).toBe("123456");
    expect(await readField(request({}, '{"code":123456}'), "code")).toBeNull();
    expect(await readField(request({}, `{"code":"${"1".repeat(41)}"}`), "code")).toBeNull();
    expect(await readField(request({}, "not json"), "code")).toBeNull();
  });
});

describe("panel protection", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("covers every panel section", () => {
    const sections = readdirSync("app/(freelancer)", { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `/${entry.name}/:path*`);
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) expect(config.matcher).toContain(section);
  });

  it.each([
    ["without a session", "https://example.supabase.co"],
    ["without Supabase", ""],
  ])("sends visitors %s to the login page", async (_name, url) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", url && "sb_publishable_test");
    const response = await proxy(new NextRequest("https://zapy.test/dashboard"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://zapy.test/login");
  });
});
