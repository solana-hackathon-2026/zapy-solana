import { InvoiceListArt, NewInvoiceArt, VoiceArt } from "@/components/landing/art/panel";
import { ScanArt, SignArt, VerifiedArt } from "@/components/landing/art/payments";
import { AtomicArt, ShareArt, SplitArt } from "@/components/landing/art/taxes";
import { BuiltWith } from "@/components/landing/built-with";
import { Cta } from "@/components/landing/cta";
import { FeatureSection, type Feature } from "@/components/landing/feature-section";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { Navbar } from "@/components/landing/navbar";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { SideBolt } from "@/components/landing/side-bolt";
import { SocialProof } from "@/components/landing/social-proof";
import { LandingMotion } from "@/components/landing/landing-motion";

// Keep these texts true: they tell visitors what they are really trying.
const FEATURES: Feature[] = [
  {
    id: "payments",
    title: ["Get", "paid"],
    text: "Your client scans a Solana Pay code and pays in USDC on devnet. Tested with Solflare and Phantom. The exchange rate is simulated.",
    link: { href: "/pay/demo", label: "demo payment" },
    cards: [
      {
        id: "scan",
        title: ["Your client", "scans a code"],
        tone: "mint",
        media: { type: "art", art: <ScanArt />, label: "A phone scanning a payment code for 1.10 USDC" },
      },
      {
        id: "sign",
        title: ["They sign", "just once"],
        tone: "pink",
        media: { type: "art", art: <SignArt />, label: "A phone approving 1.10 USDC split into 0.88 and 0.22" },
      },
      {
        id: "check",
        title: ["Checked", "on chain"],
        tone: "violet",
        media: { type: "art", art: <VerifiedArt />, label: "A receipt marked as paid on Solana devnet" },
      },
    ],
  },
  {
    id: "taxes",
    title: ["Tax set", "aside"],
    text: "The same transaction sends your part to one wallet and the tax share to another: 20% in the demo. The tax folder shows what was set aside, with example data for now.",
    link: { href: "/pay/demo", label: "the split in the demo payment" },
    cards: [
      {
        id: "split",
        title: ["One payment,", "two wallets"],
        tone: "tax",
        media: { type: "art", art: <SplitArt />, label: "1.10 USDC splitting into 0.88 for your wallet and 0.22 for the tax wallet" },
      },
      {
        id: "share",
        title: ["20% for", "your taxes"],
        tone: "mint",
        media: { type: "art", art: <ShareArt />, label: "A ring showing 80% for you and 20% set aside for taxes" },
      },
      {
        id: "atomic",
        title: ["Both arrive", "or neither"],
        tone: "pink",
        media: { type: "art", art: <AtomicArt />, label: "Either both transfers arrive or nothing moves" },
      },
    ],
  },
  {
    id: "panel",
    title: ["Your", "panel"],
    text: "Look around the demo panel, or sign in with a code sent to your phone to use invoices and voice reminders. Invoices still show example data and are not saved, and voice audio is simulated on the published site.",
    link: { href: "/demo", label: "the demo panel" },
    cards: [
      {
        id: "invoices",
        title: ["Invoices", "with status"],
        tone: "violet",
        media: { type: "art", art: <InvoiceListArt />, label: "A list of sample invoices, each with its status" },
      },
      {
        id: "new",
        title: ["A form for", "new invoices"],
        tone: "mint",
        media: { type: "art", art: <NewInvoiceArt />, label: "A form to create an invoice" },
      },
      {
        id: "voice",
        title: ["Reminders in", "their language"],
        tone: "pink",
        media: { type: "art", art: <VoiceArt />, label: "A voice reminder with a choice of language and a play button" },
      },
    ],
  },
];

export default function Home() {
  return (
    <LandingMotion>
      <SmoothScroll />
      <Navbar />
      {/* The top padding leaves room for the fixed navbar. */}
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 pt-20 md:px-6 md:pt-24">
        <SideBolt />
        <main className="flex flex-col gap-24 md:gap-40">
          <div className="flex flex-col gap-8">
            <Hero />
            <BuiltWith />
          </div>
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
