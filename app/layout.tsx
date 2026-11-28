import type { Metadata, Viewport } from "next";
import { ThemeSync } from "@/components/layout/theme-sync";
import { themeScript } from "@/lib/ui/theme";
import { Bungee } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zapy",
  description: "International invoices for freelancers, paid in USDC on Solana.",
};

// "cover" exposes the iPhone safe areas to env(safe-area-inset-*).
export const viewport: Viewport = {
  viewportFit: "cover",
};

// Bold display font for big titles (Home). Bungee is free (SIL Open Font License); Next.js serves it from our own domain.
const display = Bungee({ weight: "400", subsets: ["latin"], variable: "--font-bungee", display: "swap" });

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The head script sets data-theme before React loads.
    <html lang="en" className={`${display.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
