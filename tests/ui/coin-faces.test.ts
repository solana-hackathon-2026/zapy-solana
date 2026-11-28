import { describe, expect, it } from "vitest";
import { COIN_FACES, faceOnSide } from "@/app/(freelancer)/dashboard/hero-scene";

describe("currency coin", () => {
  it("flips through Zapy and the four currencies", () => {
    expect(COIN_FACES.map((face) => face.ticker)).toEqual(["ZAPY", "SOL", "USDC", "EURC", "XLM"]);
  });

  it("shows the current face toward you and the next one on the back", () => {
    expect(faceOnSide(0, 0, 0)).toBe(0);
    expect(faceOnSide(1, 0, 0)).toBe(1);
  });

  it("keeps the old face on the far side until the flip finishes", () => {
    expect(faceOnSide(1, 1, 0)).toBe(1);
    expect(faceOnSide(0, 1, 0)).toBe(0);
    expect(faceOnSide(0, 1, 1)).toBe(2);
  });

  it("wraps around after the last face", () => {
    expect(faceOnSide(1, COIN_FACES.length, COIN_FACES.length)).toBe(0);
  });
});
