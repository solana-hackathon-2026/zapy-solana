// The rules of the card deck, kept apart from React and Motion so they are easy to test.

/** Card size at full width, from the design: 437 x 560. */
export const CARD_WIDTH = 437;
export const CARD_RATIO = "437 / 560";
/** How far each card behind peeks out to the right. */
export const PEEK = 24;
/** On narrow screens the front card takes this share of the available width. */
export const MOBILE_SHARE = 0.85;

/** A drag throws the card if it travels this far (px) or is flicked this fast (px/s). */
export const THROW_DISTANCE = 100;
export const THROW_VELOCITY = 500;

/** Always between 0 and count - 1, also for negative numbers. */
export const wrap = (index: number, count: number) => ((index % count) + count) % count;

/** 0 is the front card, count - 1 the one at the bottom. */
export const depthOf = (index: number, front: number, count: number) => wrap(index - front, count);

/** -1 (left) or 1 (right) when the drag should throw the card, otherwise null. */
export function throwDirection(offsetX: number, velocityX: number): -1 | 1 | null {
  if (Math.abs(offsetX) > THROW_DISTANCE) return offsetX > 0 ? 1 : -1;
  // A flick counts only in the direction the card was already moved.
  if (Math.abs(velocityX) > THROW_VELOCITY && Math.sign(velocityX) === Math.sign(offsetX)) {
    return velocityX > 0 ? 1 : -1;
  }
  return null;
}

/** Card width and peek that fit the whole deck inside `available` pixels. */
export function deckLayout(available: number, count: number): { cardWidth: number; peek: number } {
  const cardWidth = Math.min(CARD_WIDTH, available * MOBILE_SHARE);
  const peek = count > 1 ? Math.max(0, Math.min(PEEK, (available - cardWidth) / (count - 1))) : 0;
  return { cardWidth, peek };
}
