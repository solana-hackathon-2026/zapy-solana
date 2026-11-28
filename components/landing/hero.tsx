"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { ZapyCoin, ZapyMark } from "@/components/brand";
import { cx } from "@/lib/ui/cx";
import { PillLink } from "./pill-link";

type FloatingProps = {
  children: ReactNode;
  className: string;
  /** How many pixels it follows the mouse. Different depths give the parallax. */
  depth: number;
  /** Seconds before this object starts floating, so they do not move together. */
  delay: number;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  /** Reduced motion: no floating. The mouse values never change then either. */
  still: boolean;
};

/** A decorative object: the outer layer follows the mouse, the inner one floats forever. */
function Floating({ children, className, depth, delay, pointerX, pointerY, still }: FloatingProps) {
  const x = useTransform(pointerX, (value) => value * depth);
  const y = useTransform(pointerY, (value) => value * depth);
  return (
    // Same style on server and client: the server cannot know about reduced motion.
    <motion.div className={cx("absolute", className)} style={{ x, y }}>
      <motion.div
        animate={still ? undefined : { x: [0, 6, 0], y: [0, -14, 0] }}
        transition={{ duration: 6, delay, repeat: Infinity, ease: "easeInOut" }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

function Chip({ title, value }: { title: string; value: string }) {
  return (
    <span className="flex items-center gap-3 rounded-card bg-bg px-4 py-3 text-left text-fg shadow-[0_16px_32px_-16px_var(--glass-shadow)]">
      <ZapyMark />
      <span className="flex flex-col">
        <span className="text-xs text-fg-muted">{title}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </span>
    </span>
  );
}

export function Hero() {
  const reduced = useReducedMotion() ?? false;
  // Mouse position from -1 to 1 inside the hero, smoothed with a spring.
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pointerX = useSpring(rawX, { stiffness: 80, damping: 20 });
  const pointerY = useSpring(rawY, { stiffness: 80, damping: 20 });

  function follow(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    rawX.set(((event.clientX - box.left) / box.width) * 2 - 1);
    rawY.set(((event.clientY - box.top) / box.height) * 2 - 1);
  }

  const shared = { pointerX, pointerY, still: reduced };

  return (
    <section
      aria-labelledby="hero-title"
      onPointerMove={follow}
      className="relative flex min-h-[36rem] flex-col items-center justify-center gap-6 overflow-hidden rounded-card bg-linear-to-br from-accent-from to-accent-to px-4 py-16 text-center text-on-accent md:min-h-[44rem]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
        <Floating className="top-16 left-12" depth={18} delay={0} {...shared}>
          <Chip title="Your wallet" value="80%" />
        </Floating>
        <Floating className="right-12 bottom-20" depth={26} delay={1.5} {...shared}>
          <Chip title="Tax wallet" value="20%" />
        </Floating>
        <Floating className="top-20 right-24" depth={36} delay={0.8} {...shared}>
          <ZapyCoin />
        </Floating>
        <Floating className="bottom-24 left-28" depth={12} delay={2.4} {...shared}>
          <ZapyCoin className="size-16" />
        </Floating>
      </div>

      <p className="relative rounded-full border border-current/40 px-4 py-1 text-sm font-semibold">
        Prototype on Solana devnet
      </p>
      <h1
        id="hero-title"
        className="relative max-w-3xl text-[clamp(2.5rem,7vw,5rem)] leading-[1.05] font-semibold tracking-tight text-balance"
      >
        Get paid from abroad, with your tax share already set aside
      </h1>
      <p className="relative max-w-xl text-xl">
        Zapy is invoicing for freelancers: your client pays in USDC on Solana, with no intermediary in the payment.
      </p>
      {/* Solid page color: readable on the gradient in light and dark. */}
      <PillLink href="/pay/demo" size="lg" variant="secondary" className="relative bg-bg! px-8">
        Try the demo payment
      </PillLink>
      <p className="relative text-sm font-semibold">Test money only. Never use real funds.</p>
    </section>
  );
}
