import type { Metadata, Viewport } from "next";
import { ThemeSync } from "@/components/layout/theme-sync";
import { themeScript } from "@/lib/ui/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zapy",
  description: "International invoices for freelancers, paid in USDC on Solana.",
};

// "cover" exposes the iPhone safe areas to env(safe-area-inset-*).
export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The head script sets data-theme before React loads.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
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
