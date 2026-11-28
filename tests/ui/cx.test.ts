import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ZapyBolt, ZapyMark } from "@/components/brand";
import { hasUtility } from "@/lib/ui/cx";

describe("hasUtility", () => {
  it("finds a utility at any breakpoint, and tells text colors from text sizes", () => {
    expect(hasUtility("absolute sm:size-24", "size-")).toBe(true);
    expect(hasUtility("absolute", "size-")).toBe(false);
    expect(hasUtility("text-sm font-bold", "text-")).toBe(false);
    expect(hasUtility("text-tax", "text-")).toBe(true);
  });
});

describe("brand overrides", () => {
  it("drops the default size and colors when the caller sets their own", () => {
    const mark = renderToStaticMarkup(createElement(ZapyMark, { className: "size-12 from-[#7fe3ff] to-[#3ec7ff]" }));
    expect(mark).not.toContain("size-10");
    expect(mark).not.toContain("from-brand-from");
    expect(mark).not.toContain("to-brand-to");
    const bolt = renderToStaticMarkup(createElement(ZapyBolt, { className: "size-8 text-fg" }));
    expect(bolt).not.toContain("size-7");
    expect(bolt).not.toContain("text-brand-to");
  });

  it("keeps the defaults otherwise", () => {
    expect(renderToStaticMarkup(createElement(ZapyMark))).toContain("size-10");
  });
});
