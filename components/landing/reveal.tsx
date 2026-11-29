"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Fades its content in and lifts it 24px the first time it is on screen.
 * With reduced motion, MotionConfig on the page keeps only the fade.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}
