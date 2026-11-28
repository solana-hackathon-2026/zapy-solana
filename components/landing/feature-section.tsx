"use client";

import { motion } from "motion/react";
import { ZapyMark } from "@/components/brand";
import { CardDeck, type DeckCard } from "./card-deck";
import { Arrow, PillLink } from "./pill-link";
import { Reveal } from "./reveal";

export type Feature = {
  id: string;
  /** The icon sits between the two parts of the title. */
  title: [string, string];
  /** Says what really works and what is simulated. */
  text: string;
  link: { href: string; label: string };
  cards: DeckCard[];
};

export function FeatureSection({ id, title, text, link, cards }: Feature) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      // overflow-x-clip: a thrown card never creates a horizontal scrollbar.
      className="flex scroll-mt-4 flex-col items-center gap-8 overflow-x-clip text-center md:scroll-mt-20"
    >
      <Reveal className="flex flex-col items-center gap-6">
        <h2
          id={`${id}-title`}
          className="max-w-5xl text-[clamp(3.5rem,10vw,7.5rem)] leading-none font-semibold tracking-tight text-balance break-words"
        >
          {title[0]}{" "}
          {/* The icon wiggles once when the title appears. */}
          <motion.span
            aria-hidden="true"
            className="inline-block align-middle"
            whileInView={{ rotate: [0, -14, 12, -8, 4, 0] }}
            viewport={{ once: true, amount: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <ZapyMark className="size-[0.7em]" />
          </motion.span>{" "}
          {title[1]}
        </h2>
        <p className="max-w-xl text-xl text-fg-muted">{text}</p>
        <PillLink href={link.href} variant="secondary" size="lg">
          See more<span className="sr-only">: {link.label}</span> <Arrow />
        </PillLink>
      </Reveal>
      <CardDeck cards={cards} label={title.join(" ")} />
    </section>
  );
}
