"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ZapyMark } from "@/components/brand";
import { cx } from "@/lib/ui/cx";
import {
  CARD_RATIO,
  CARD_WIDTH,
  deckLayout,
  depthOf,
  isSpreadAt,
  PEEK,
  rowLayout,
  throwDirection,
  wrap,
} from "@/lib/ui/deck";

/** Background and text colors, both taken from styles/tokens.css. Readable in light and dark. */
const TONES = {
  mint: "bg-accent-from text-on-accent",
  pink: "bg-accent-to text-on-accent",
  tax: "bg-tax text-bg",
  violet: "bg-info text-bg",
};

export type DeckCard = {
  id: string;
  /** Two short lines. */
  title: [string, string];
  tone: keyof typeof TONES;
  /** Illustration, image or looping video at the bottom. Without it a placeholder is drawn. */
  media?:
    | { type: "art"; art: ReactNode; label: string }
    | { type: "image"; src: string; alt: string }
    | { type: "video"; src: string; label: string };
};

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;
/** Delay between cards when they are dealt, in seconds. */
const STAGGER = 0.08;

export function CardDeck({ cards, label }: { cards: DeckCard[]; label: string }) {
  const count = cards.length;
  const [front, setFront] = useState(0);
  // The card flying out right now, and to which side.
  const [leaving, setLeaving] = useState<-1 | 1 | null>(null);
  const [layout, setLayout] = useState({ cardWidth: CARD_WIDTH, peek: PEEK });
  const [available, setAvailable] = useState(0);
  // True while the deck is around the middle of the screen.
  const [middle, setMiddle] = useState(false);
  const reduced = useReducedMotion() ?? false;

  // Deal the cards the first time the deck is on screen.
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [dealt, setDealt] = useState(false);
  useEffect(() => {
    if (!inView) return;
    // After the last card landed, later moves have no stagger delay.
    const timer = setTimeout(() => setDealt(true), count * STAGGER * 1000 + 600);
    return () => clearTimeout(timer);
  }, [inView, count]);

  // Fit the card width and the peek to the space available (phones).
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setAvailable(entry.contentRect.width);
      setLayout(deckLayout(entry.contentRect.width, count));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [count]);

  // Scroll position of the deck: 0 when it enters from below, 1 when it has left at the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (progress) => setMiddle(isSpreadAt(progress)));

  // Side by side in the middle of the screen, stacked before and after. Never on narrow
  // screens, and not with reduced motion.
  const row = middle && !reduced ? rowLayout(available, layout, count) : null;

  /** Sends the front card away to one side; it comes back at the bottom of the deck. */
  function next(direction: -1 | 1 = -1) {
    if (leaving !== null || row) return;
    if (reduced) setFront((current) => wrap(current + 1, count));
    else setLeaving(direction);
  }
  function landed() {
    setFront((current) => wrap(current + 1, count));
    setLeaving(null);
  }
  function show(index: number) {
    if (leaving === null && !row) setFront(wrap(index, count));
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") next();
    else if (event.key === "ArrowLeft") show(front - 1);
    else return;
    event.preventDefault();
  }

  const { cardWidth, peek } = layout;
  const stackWidth = cardWidth + peek * (count - 1);

  return (
    <div ref={ref} className="flex w-full flex-col items-center gap-6">
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`${label}. Use the left and right arrow keys.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative rounded-3xl"
        // The cards are absolute, so the stack reserves their space here.
        style={{ width: stackWidth, aspectRatio: `${stackWidth} / ${(cardWidth * 560) / 437}` }}
      >
        {cards.map((card, index) => (
          <Card
            key={card.id}
            card={card}
            depth={depthOf(index, front, count)}
            position={`${index + 1} of ${count}`}
            width={cardWidth}
            peek={peek}
            // Before dealing, every card waits in the middle of the stack.
            centerX={(peek * (count - 1)) / 2}
            inView={inView}
            dealt={dealt}
            reduced={reduced}
            leaving={leaving}
            // In the row, the front card goes first.
            slot={row && { x: row.x[depthOf(index, front, count)], scale: row.scale }}
            onThrow={next}
            onLanded={landed}
          />
        ))}
      </div>

      {/* Dots: 44px touch targets around a small mark. */}
      <div className={cx("flex transition-opacity", row && "invisible opacity-0")}>
        {cards.map((card, index) => (
          <button
            key={card.id}
            type="button"
            onClick={() => show(index)}
            aria-label={`Show card ${index + 1}: ${card.title.join(" ")}`}
            aria-current={index === front ? "true" : undefined}
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full"
          >
            <span
              className={cx("h-2 rounded-full transition-all", index === front ? "w-6 bg-accent" : "w-2 bg-control-line")}
            />
          </button>
        ))}
      </div>

      {/* Tells screen readers which card is in front now. */}
      <p aria-live="polite" className="sr-only">
        Card {front + 1} of {count}: {cards[front].title.join(" ")}
      </p>
    </div>
  );
}

type CardProps = {
  card: DeckCard;
  depth: number;
  position: string;
  width: number;
  peek: number;
  centerX: number;
  inView: boolean;
  dealt: boolean;
  reduced: boolean;
  leaving: -1 | 1 | null;
  /** Position and size in the row, or null while stacked. */
  slot: { x: number; scale: number } | null;
  onThrow: (direction: -1 | 1) => void;
  onLanded: () => void;
};

function Card(props: CardProps) {
  const { card, depth, width, peek, centerX, inView, dealt, reduced, leaving, slot } = props;
  const isFront = depth === 0;
  const draggable = isFront && leaving === null && !slot;
  const flying = isFront && leaving !== null;
  // x is a motion value because both the drag and the animations move it.
  const x = useMotionValue(centerX);
  const rest = slot ? slot.x : inView ? depth * peek : centerX;
  const delay = dealt ? 0 : depth * STAGGER;

  // Latest callback without restarting the animation below.
  const onLanded = useRef(props.onLanded);
  useEffect(() => {
    onLanded.current = props.onLanded;
  });

  useEffect(() => {
    if (flying) {
      const controls = animate(x, leaving * width * 1.15, { duration: 0.25, ease: "easeIn" });
      controls.then(() => onLanded.current());
      return () => controls.stop();
    }
    // Reduced motion: jump into place. The fade below is the only effect.
    const controls = animate(x, rest, reduced ? { duration: 0 } : { ...SPRING, delay });
    return () => controls.stop();
  }, [flying, leaving, rest, width, reduced, delay, x]);

  return (
    <motion.article
      aria-label={`${props.position}: ${card.title.join(" ")}`}
      aria-hidden={!isFront && !slot}
      className={cx(
        "absolute top-0 left-0 flex flex-col gap-6 overflow-hidden rounded-3xl p-6 text-left select-none md:p-8",
        "shadow-[0_16px_32px_-20px_var(--glass-shadow)] transition-shadow",
        draggable && "cursor-ew-resize hover:shadow-[0_32px_56px_-20px_var(--glass-shadow)]",
        !isFront && !slot && "pointer-events-none",
        TONES[card.tone],
      )}
      // originX 1 keeps the right edge in place while scaling, so each card peeks exactly `peek` px.
      style={{ x, width, aspectRatio: CARD_RATIO, zIndex: 10 - depth, originX: 1 }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{
        opacity: inView ? 1 : 0,
        scale: slot ? slot.scale : reduced || inView ? 1 - depth * 0.05 : 0.9,
        rotate: flying ? leaving * 10 : 0,
        filter: `brightness(${slot ? 1 : 1 - depth * 0.1})`,
      }}
      transition={reduced ? { duration: 0, opacity: { duration: 0.3 } } : { ...SPRING, delay }}
      whileHover={isFront && !reduced ? { y: -4 } : undefined}
      drag={draggable ? "x" : false}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const direction = throwDirection(info.offset.x, info.velocity.x);
        if (direction) {
          props.onThrow(direction);
          // With reduced motion nothing flies, so put the dragged card back where it belongs.
          if (reduced) x.set(rest);
        } else animate(x, rest, reduced ? { duration: 0 } : SPRING);
      }}
    >
      <h3 className="text-3xl font-semibold">
        <span className="block">{card.title[0]}</span>
        <span className="block">{card.title[1]}</span>
      </h3>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-card">
        <Media media={card.media} playing={!reduced} />
      </div>
    </motion.article>
  );
}

function Media({ media, playing }: { media: DeckCard["media"]; playing: boolean }): ReactNode {
  if (media?.type === "art") {
    return (
      <div role="img" aria-label={media.label} className="flex size-full items-center justify-center bg-current/5 p-3">
        {media.art}
      </div>
    );
  }
  if (media?.type === "video") {
    return (
      <video
        src={media.src}
        aria-label={media.label}
        className="size-full object-cover"
        autoPlay={playing}
        loop
        muted
        playsInline
      />
    );
  }
  if (media) {
    // eslint-disable-next-line @next/next/no-img-element -- sizes are unknown until real assets exist
    return <img src={media.src} alt={media.alt} draggable={false} className="size-full object-cover" />;
  }
  // Placeholder: the card's own text color at low strength, plus the Zapy mark.
  return (
    <div aria-hidden="true" className="flex size-full items-center justify-center border-2 border-dashed border-current/30 bg-current/5">
      <ZapyMark className="size-16" />
    </div>
  );
}
