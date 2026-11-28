import { describe, expect, it } from "vitest";
import { deckLayout, depthOf, isSpreadAt, ROW_GAP, rowLayout, throwDirection, wrap } from "@/lib/ui/deck";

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

  it("spreads only around the middle of the screen", () => {
    expect([0, 0.2, 0.5, 0.8, 1].map(isSpreadAt)).toEqual([false, false, true, false, false]);
  });

  it.each([720, 1104])("lays three cards side by side inside %i px, centred on the stack", (available) => {
    const layout = deckLayout(available, 3);
    const row = rowLayout(available, layout, 3)!;
    const shown = layout.cardWidth * row.scale;
    // Visible left edges: scaling keeps the right edge, so add back the lost width.
    const lefts = row.x.map((x) => x + layout.cardWidth - shown);
    const stackWidth = layout.cardWidth + layout.peek * 2;
    expect(lefts[1] - lefts[0]).toBeCloseTo(shown + ROW_GAP);
    expect(lefts[2] + shown - lefts[0]).toBeLessThanOrEqual(available + 0.001);
    expect((lefts[0] + lefts[2] + shown) / 2).toBeCloseTo(stackWidth / 2);
  });

  it("stays stacked on a phone", () => {
    expect(rowLayout(351, deckLayout(351, 3), 3)).toBeNull();
  });

  it("uses the design size on wide screens", () => {
    expect(deckLayout(900, 4)).toEqual({ cardWidth: 437, peek: 24 });
  });
});
