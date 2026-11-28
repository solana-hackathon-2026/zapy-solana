import QRCode from "qrcode";
import { ZapyMark } from "@/components/brand";
import { buttonStyles } from "@/components/ui";
import { getBaseUrl } from "@/lib/url";

/** The wallet button and the QR code of one payment link. */
export async function PayWays({ invoiceId, reference }: { invoiceId: string; reference: string }) {
  const api = new URL(`/api/pay/${encodeURIComponent(invoiceId)}?ref=${reference}`, await getBaseUrl());
  // Links with query parameters must be URL-encoded (Solana Pay spec).
  const link = `solana:${encodeURIComponent(api.toString())}`;
  // "H" error correction keeps the QR code readable with the logo covering its middle.
  const qr = await QRCode.toDataURL(link, { width: 320, margin: 1, errorCorrectionLevel: "H" });

  return (
    <>
      <h2 className="text-2xl font-bold">Pay in seconds</h2>
      {/* On a phone the button comes first: nobody can scan their own screen. */}
      <div className="flex w-full flex-col items-center gap-4 md:flex-col-reverse">
        <div className="flex w-full flex-col gap-3">
          <a href={link} className={buttonStyles({ size: "lg", className: "w-full" })}>
            Open in wallet app
          </a>
          {api.protocol !== "https:" && (
            <p className="text-sm text-danger">Wallets need a public HTTPS URL to use this QR code.</p>
          )}
        </div>
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-fg-muted md:hidden">Or scan this code from another device</p>
          <div className="relative rounded-card bg-white p-3 shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
            <img src={qr} alt="Solana Pay QR code" width={240} height={240} className="rounded-lg" />
            <ZapyMark className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 ring-4 ring-white" />
          </div>
          <p className="hidden text-fg-muted md:block">Scan with your phone&apos;s wallet</p>
        </div>
      </div>
      <p className="text-xs text-fg-muted">
        Settled on Solana. The network fee is usually under $0.01. If this freelancer has never been
        paid in USDC before, the payment also opens their USDC accounts, a one-off deposit of about
        0.002 SOL each.
      </p>
    </>
  );
}
