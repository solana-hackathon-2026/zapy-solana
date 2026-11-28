import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaymentView, type PaymentViewProps } from "@/app/pay/[id]/payment-view";
import type { PaymentSummary } from "@/lib/solana/verify";

const render = (state: PaymentSummary) =>
  renderToStaticMarkup(
    createElement(
      PaymentView,
      { state, amount: "1.100000 USDC" } as PaymentViewProps,
      createElement("a", { href: "solana:pay" }, "Open in wallet app"),
    ),
  );

describe("PaymentView", () => {
  it("offers the ways to pay while waiting", () => {
    expect(render({ status: "pending" })).toContain("solana:pay");
  });

  it("confirms a payment and removes the ways to pay", () => {
    const html = render({ status: "paid", signature: "abc" });
    expect(html).toContain("Payment complete");
    expect(html).toContain("1.100000 USDC");
    expect(html).toContain("/tx/abc?cluster=devnet");
    expect(html).toContain('href="/"');
    expect(html).toContain("Back to Zapy");
    expect(html).not.toContain("solana:pay");
  });

  it("asks not to pay again while in review", () => {
    const html = render({ status: "review", signature: "abc", code: "TAX_AMOUNT_MISMATCH" });
    expect(html).toContain("Do not pay again");
    expect(html).not.toContain("solana:pay");
  });
});
