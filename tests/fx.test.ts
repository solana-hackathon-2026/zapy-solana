import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRate, isSimulatedSource, parseRateE8, SIMULATED_RATE } from "@/lib/fx";
import { demoInvoiceAmounts } from "@/lib/payments";

vi.mock("server-only", () => ({}));

const request = vi.fn<typeof fetch>();
const answer = (usdc: unknown, status = 200) =>
  request.mockResolvedValue(Response.json({ data: { currency: "EUR", rates: { USDC: usdc } } }, { status }));

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parsing a rate", () => {
  it.each([
    ["1.0931351114997814", 109_313_511n],
    ["1.1", 110_000_000n],
    ["2", 200_000_000n],
    ["0.00000001", 1n],
  ])("reads %s exactly", (text, expected) => {
    expect(parseRateE8(text)).toBe(expected);
  });

  it.each(["", "abc", "-1.1", "1,1", "1e3", "1.", " 1.1", 1.1, null, undefined])("refuses %o", (value) => {
    expect(parseRateE8(value)).toBeNull();
  });
});

describe("the EUR to USDC rate", () => {
  it("returns the real rate with its source", async () => {
    answer("1.0931351114997814");
    const rate = await getRate();
    expect(rate).toEqual({ rateE8: 109_313_511n, source: "coinbase", simulated: false });
    expect(isSimulatedSource(rate.source)).toBe(false);
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining("currency=EUR"),
      expect.objectContaining({ cache: "no-store", signal: expect.any(AbortSignal) }),
    );
  });

  it.each([
    ["an error status", () => answer("1.09", 500)],
    ["a network error", () => request.mockRejectedValue(new TypeError("fetch failed"))],
    ["a body that is not JSON", () => request.mockResolvedValue(new Response("<html>"))],
    ["an empty body", () => request.mockResolvedValue(Response.json(null))],
    ["no USDC rate", () => answer(undefined)],
    ["a rate that is too low", () => answer("0.5")],
    ["a rate that is too high", () => answer("109.31")],
  ])("falls back to the simulated rate on %s", async (_name, arrange) => {
    arrange();
    const rate = await getRate();
    expect(rate).toEqual(SIMULATED_RATE);
    expect(isSimulatedSource(rate.source)).toBe(true);
  });

  it("is never asked for by the demo invoice, whose amount must not move", async () => {
    answer("1.0931351114997814");
    expect(await demoInvoiceAmounts()).toMatchObject({ rateE8: 110_000_000n, simulatedRate: true });
    expect(request).not.toHaveBeenCalled();
  });
});
