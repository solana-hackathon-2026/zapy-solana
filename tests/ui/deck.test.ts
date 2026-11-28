import { describe, expect, it } from "vitest";
import { deckLayout, depthOf, throwDirection, wrap } from "@/lib/ui/deck";

describe("card deck", () => {
  it("moves the front card to the bottom", () => {
    expect([0, 1, 2, 3].map((i) => depthOf(i, 0, 4))).toEqual([0, 1, 2, 3]);
    expect([0, 1, 2, 3].map((i) => depthOf(i, 1, 4))).toEqual([3, 0, 1, 2]);
    expect(wrap(-1, 4)).toBe(3);
  });

  it("throws on distance or on a flick, in the drag direction", () => {
    expect(throwDirection(101, 0)).toBe(1);
    expect(throwDirection(-101, 0)).toBe(-1);
    expect(throwDirection(-40, -900)).toBe(-1);
    expect(throwDirection(100, 0)).toBeNull();
    expect(throwDirection(40, -900)).toBeNull();
    expect(throwDirection(0, 0)).toBeNull();
  });

  it.each([320, 343, 520, 900])("fits four cards in %i px", (available) => {
    const { cardWidth, peek } = deckLayout(available, 4);
    expect(cardWidth + peek * 3).toBeLessThanOrEqual(available + 0.001);
    expect(cardWidth).toBeLessThanOrEqual(437);
    expect(peek).toBeLessThanOrEqual(24);
  });

  it("uses the design size on wide screens", () => {
    expect(deckLayout(900, 4)).toEqual({ cardWidth: 437, peek: 24 });
  });
});
