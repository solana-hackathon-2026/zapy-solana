import { Cta } from "@/components/landing/cta";
import { FeatureSection, type Feature } from "@/components/landing/feature-section";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { Navbar } from "@/components/landing/navbar";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { SocialProof } from "@/components/landing/social-proof";
import { LandingMotion } from "@/components/landing/landing-motion";

// Keep these texts true: they tell visitors what they are really trying.
const FEATURES: Feature[] = [
  {
    id: "payments",
    title: ["Get", "paid"],
    text: "Your client scans a Solana Pay code and pays in USDC on devnet. Tested with Solflare; Phantom on iPhone does not work yet. The exchange rate is simulated.",
    link: { href: "/pay/demo", label: "demo payment" },
    cards: [
      { id: "scan", title: ["Your client", "scans a code"], tone: "mint" },
      { id: "sign", title: ["They sign", "just once"], tone: "pink" },
      { id: "check", title: ["Checked", "on chain"], tone: "violet" },
    ],
  },
  {
    id: "taxes",
    title: ["Tax set", "aside"],
    text: "The same transaction sends your part to one wallet and the tax share to another: 20% in the demo. The tax folder is not built yet.",
    link: { href: "/pay/demo", label: "the split in the demo payment" },
    cards: [
      { id: "split", title: ["One payment,", "two wallets"], tone: "tax" },
      { id: "share", title: ["20% for", "your taxes"], tone: "mint" },
      { id: "atomic", title: ["Both arrive", "or neither"], tone: "pink" },
    ],
  },
  {
    id: "panel",
    title: ["Your", "panel"],
    text: "Sign in with a code sent to your phone to see invoices and voice reminders. Invoices still show example data and are not saved.",
    link: { href: "/login", label: "log in to the panel" },
    cards: [
      { id: "invoices", title: ["Invoices", "with status"], tone: "violet" },
      { id: "new", title: ["A form for", "new invoices"], tone: "mint" },
      { id: "voice", title: ["Reminders in", "their language"], tone: "pink" },
    ],
  },
];

export default function Home() {
  return (
    <LandingMotion>
      <SmoothScroll />
      <Navbar />
      {/* The top padding leaves room for the fixed navbar. */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 pt-20 md:px-6 md:pt-24">
        <main className="flex flex-col gap-24 md:gap-40">
          <Hero />
          {FEATURES.map((feature) => (
            <FeatureSection key={feature.id} {...feature} />
          ))}
          <SocialProof />
          <Cta />
        </main>
        <Footer />
      </div>
    </LandingMotion>
  );
}
