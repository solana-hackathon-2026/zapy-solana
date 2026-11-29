import { Reveal } from "./reveal";

/** One large sentence about the product. No user numbers: there are none to report. */
export function SocialProof() {
  return (
    <section aria-label="In short" className="px-4 py-8">
      <Reveal>
        <p className="mx-auto max-w-4xl text-center text-[clamp(2rem,6vw,4rem)] leading-tight font-semibold tracking-tight text-balance">
          One signature. Two wallets. Checked on chain.
        </p>
      </Reveal>
    </section>
  );
}
