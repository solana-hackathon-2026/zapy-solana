import { PillLink } from "./pill-link";
import { Reveal } from "./reveal";

const BLOCKS = [
  { title: "See a payment split itself", href: "/pay/demo", label: "Open the demo invoice", variant: "primary" },
  { title: "Look around the panel", href: "/dashboard", label: "Open the dashboard", variant: "secondary" },
] as const;

export function Cta() {
  return (
    <section aria-label="Try Zapy" className="grid gap-4 md:grid-cols-2">
      {BLOCKS.map((block, index) => (
        <Reveal
          key={block.href}
          delay={index * 0.1}
          className="glass relative flex flex-col items-center justify-between gap-8 rounded-card px-4 py-12 text-center"
        >
          <h2 className="text-[clamp(2rem,5vw,3.5rem)] leading-tight font-semibold tracking-tight text-balance">
            {block.title}
          </h2>
          <PillLink href={block.href} variant={block.variant} size="lg">
            {block.label}
          </PillLink>
        </Reveal>
      ))}
    </section>
  );
}
