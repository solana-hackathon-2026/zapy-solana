import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SmsNotice } from "@/components/layout/sms-notice";
import type { SmsStatus } from "@/lib/vonage/config";

const render = (status: SmsStatus) => renderToStaticMarkup(createElement(SmsNotice, { status }));

describe("SmsNotice", () => {
  it("says nothing when messages are live", () => {
    expect(render("live")).toBe("");
  });

  it.each(["simulated", "unavailable"] as const)("says messages are simulated (%s)", (status) => {
    expect(render(status)).toContain("Text messages are simulated");
  });

  it("keeps the test mode visible when compact", () => {
    const html = renderToStaticMarkup(
      createElement(SmsNotice, { status: "simulated", compact: true }),
    );
    expect(html).toContain("Text messages are simulated");
  });

  it("warns when the setup is wrong", () => {
    expect(render("misconfigured")).toContain("not set up correctly");
  });
});

describe("SmsNotice, compact", () => {
  const compact = (status: SmsStatus) => renderToStaticMarkup(createElement(SmsNotice, { status, compact: true }));

  it("fits in brackets in the title bar and keeps the full sentence for screen readers", () => {
    const html = compact("unavailable");
    expect(html).toContain("(Text messages simulated)");
    expect(html).toContain("phone verification is turned off");
    expect(compact("misconfigured")).toContain("(Text messages not set up)");
    expect(compact("live")).toBe("");
  });
});
