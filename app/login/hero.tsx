import { FloatingChip, ZapyCoin } from "@/components/brand";

// Wide curved ribbons in the brand colors, behind the headline.
const RIBBONS = [
  { d: "M-80 640C140 520 250 260 700 -40", color: "var(--brand-to)", width: 110 },
  { d: "M-60 790C260 660 380 380 760 180", color: "var(--brand-from)", width: 90 },
  { d: "M40 880C330 790 520 600 780 470", color: "var(--blob-violet)", width: 120 },
  { d: "M-90 360C80 300 160 140 240 -90", color: "var(--blob-violet)", width: 44 },
  { d: "M-40 230C240 200 520 330 760 760", color: "var(--brand-from)", width: 14 },
];

/** The dark block of the sign-in page. It stays dark in both themes. */
export function LoginHero() {
  return (
    <div
      data-theme="dark"
      className="relative isolate flex h-full min-h-52 flex-col items-center justify-center overflow-hidden rounded-card border border-line bg-bg p-4 text-center text-fg lg:p-12"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 700 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="absolute inset-0 -z-20 size-full"
      >
        {RIBBONS.map((ribbon) => (
          <path key={ribbon.d} d={ribbon.d} stroke={ribbon.color} strokeWidth={ribbon.width} opacity="0.55" />
        ))}
      </svg>
      {/* Darkens the middle so the headline stays readable over the ribbons. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_45%_at_50%_50%,rgb(7_7_12/0.88),rgb(7_7_12/0.35))]"
      />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <FloatingChip
          className="top-[12%] left-[8%] hidden [--tilt:-6deg] lg:flex"
          title="Invoice"
          detail="Paid in USDC"
        />
        <FloatingChip
          className="bottom-[16%] left-[14%] hidden [--tilt:4deg] [animation-delay:-3s] lg:flex"
          title="Tax set aside"
          detail="Same payment"
          tax
        />
        <div className="absolute top-3 right-3 animate-[float_6s_ease-in-out_infinite] [--tilt:12deg] lg:top-[14%] lg:right-[12%]">
          <ZapyCoin className="size-12 lg:size-28" />
        </div>
        <div className="absolute right-[18%] bottom-[18%] hidden animate-[float_8s_ease-in-out_infinite] [--tilt:-14deg] [animation-delay:-2s] lg:block">
          <ZapyCoin className="size-16" />
        </div>
      </div>

      <p className="relative text-[2.5rem] leading-none font-bold tracking-tight text-balance lg:text-[clamp(3.5rem,5.5vw,5.5rem)]">
        Get paid in seconds.
      </p>
      <p className="relative mt-3 max-w-md text-sm text-fg-muted lg:mt-6 lg:text-xl">
        Send a link, get paid in USDC on Solana, and set your tax share aside in the same payment.
      </p>
    </div>
  );
}
