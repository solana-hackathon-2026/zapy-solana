"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ZapyCoin, ZapyMark } from "@/components/brand";
import { cx } from "@/lib/ui/cx";

const EDGE = [-3, -2, -1, 0, 1, 2, 3];
const FLIP_EVERY_MS = 2400;

/** The coin's original design and the currencies it can be paid in. */
export const COIN_FACES = [
  { ticker: "ZAPY", name: "Zapy" },
  { ticker: "SOL", name: "Solana" },
  { ticker: "USDC", name: "USD Coin" },
  { ticker: "EURC", name: "Euro Coin" },
  { ticker: "XLM", name: "Stellar" },
] as const;

/** The face on each side during and after a half turn. */
export function faceOnSide(side: 0 | 1, turns: number, settled: number): number {
  const count = COIN_FACES.length;
  if (side === turns % 2) return turns % count;
  return (turns === settled ? turns + 1 : settled) % count;
}

export function HeroScene({ received, tax }: { received: string; tax: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  function resetTilt() {
    setTilt({ x: 0, y: 0 });
  }

  function moveTilt(clientX: number, clientY: number) {
    const bounds = sceneRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setTilt({
      x: (clientX - bounds.left - bounds.width / 2) / bounds.width,
      y: (clientY - bounds.top - bounds.height / 2) / bounds.height,
    });
  }

  return (
    <div
      ref={sceneRef}
      onPointerMove={(event) => event.pointerType === "mouse" && moveTilt(event.clientX, event.clientY)}
      onPointerLeave={resetTilt}
      className="hero-scene flex flex-wrap items-center justify-center gap-3 py-2 md:justify-end"
    >
      <FloatingChip depth="10px" title="Received" detail={received} />
      <FloatingChip depth="14px" delay="-2s" title="Tax set aside" detail={tax} tax />
      <div
        style={{
          "--depth": "20px",
          transform: `translate3d(${tilt.x * -20}px, ${tilt.y * -20}px, 0)`,
        } as CSSProperties}
        className="parallax relative ml-2 grid place-items-center"
      >
        <span
          aria-hidden="true"
          className="coin-glow absolute size-[190%] animate-[breathe_8s_ease-in-out_infinite] rounded-full opacity-45"
        />
        <ZapCoin />
      </div>
    </div>
  );
}

function ZapCoin() {
  const [turns, setTurns] = useState(0);
  const [settled, setSettled] = useState(0);
  const [zap, setZap] = useState(0);
  const current = COIN_FACES[turns % COIN_FACES.length];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setTurns((n) => n + 1), FLIP_EVERY_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <button
      type="button"
      onPointerEnter={(event) => event.pointerType === "mouse" && setZap((n) => n + 1)}
      onClick={() => setZap((n) => n + 1)}
      aria-label={`Zap the coin (showing ${current.name})`}
      className="coin-stage relative grid size-18 cursor-pointer place-items-center rounded-full animate-[float_6s_ease-in-out_infinite] [animation-delay:-3s]"
    >
      <span className="block size-14 [transform-style:preserve-3d] sm:size-16">
        <span key={zap} className={cx("coin-body size-full", zap > 0 && "is-zapped")}>
          <span
            onTransitionEnd={(event) => {
              if (event.propertyName === "transform") setSettled(turns);
            }}
            style={{ transform: `rotateY(${turns * 180}deg)` }}
            className="coin-flip absolute inset-0"
          >
            {EDGE.map((z) => (
              <span
                key={z}
                aria-hidden="true"
                style={{ transform: `translateZ(${z}px)` }}
                className="absolute inset-0 rounded-full bg-[linear-gradient(90deg,#9c5a52,#f3c6b4,#9c5a52)]"
              />
            ))}
            {([0, 1] as const).map((side) => (
              <span
                key={side}
                className="coin-face absolute inset-0"
                style={{ transform: `${side ? "rotateY(180deg) " : ""}translateZ(4px)` }}
              >
                <CoinFace face={COIN_FACES[faceOnSide(side, turns, settled)]} />
              </span>
            ))}
          </span>
        </span>
      </span>
    </button>
  );
}

function CoinFace({ face }: { face: (typeof COIN_FACES)[number] }) {
  return (
    <ZapyCoin className="size-full">
      {face.ticker === "ZAPY" ? undefined : (
        <span className="font-display text-[0.68rem] leading-none tracking-tight text-[#6e3330] [text-shadow:0_1px_0_rgb(255_255_255/0.7)] sm:text-[0.78rem]">
          {face.ticker}
        </span>
      )}
    </ZapyCoin>
  );
}

function FloatingChip({
  title,
  detail,
  tax = false,
  depth,
  delay = "0s",
}: {
  title: string;
  detail: string;
  tax?: boolean;
  depth: string;
  delay?: string;
}) {
  return (
    <div style={{ "--depth": depth } as CSSProperties} className="parallax" aria-hidden="true">
      <div style={{ animationDelay: delay }} className="glass relative flex animate-[float_7s_ease-in-out_infinite] items-center gap-2 rounded-control px-3 py-2">
        <ZapyMark className={cx("size-7", tax && "from-[#7fe3ff] to-[#3ec7ff]")} />
        <span className="flex flex-col leading-tight">
          <span className="text-xs text-fg-muted">{title}</span>
          <span className={cx("text-sm font-bold tabular-nums", tax && "text-tax")}>{detail}</span>
        </span>
      </div>
    </div>
  );
}
