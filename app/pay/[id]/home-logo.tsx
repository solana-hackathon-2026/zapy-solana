import Link from "next/link";
import { ZapyLogo } from "@/components/brand";

/** The way back to the landing page, for a visitor who arrived here to pay. */
export function HomeLogo() {
  return (
    <Link href="/" aria-label="Zapy home page" className="inline-flex min-h-touch items-center rounded-button">
      {/* The tagline is left out on phones, where it would wrap. */}
      <ZapyLogo tagline="Secure payment" className="[&>span:nth-of-type(2)]:hidden sm:[&>span:nth-of-type(2)]:inline" />
    </Link>
  );
}
