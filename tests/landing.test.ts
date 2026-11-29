import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("landing page", () => {
  const html = renderToStaticMarkup(createElement(Home));

  it("explains the product and says it runs on devnet", () => {
    expect(html).toContain("Get paid from anywhere");
    expect(html).toContain("tax share is split off");
    expect(html).toContain("Solana devnet");
    // In the hero and in the footer.
    expect(html.match(/Powered by Solana/g)).toHaveLength(2);
    expect(html).toContain("Never use real funds");
  });

  it("links to the demo invoice, the demo panel and the login", () => {
    expect(html).toContain('href="/pay/demo"');
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/demo"');
  });
});
