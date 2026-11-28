import { generateKeyPairSigner } from "@solana/kit";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { formatUnits, USDC_DECIMALS } from "@/lib/money";
import { getPaymentRequest } from "@/lib/payments";
import { getBaseUrl } from "@/lib/url";
import PaymentStatus from "./payment-status";

export default async function PayPage({ params, searchParams }: PageProps<"/pay/[id]">) {
  const { id } = await params;
  const { ref } = await searchParams;
  if (typeof ref !== "string") {
    // Only the address is used; the generated private key is discarded.
    const { address } = await generateKeyPairSigner();
    redirect(`/pay/${encodeURIComponent(id)}?ref=${address}`);
  }
  const payment = await getPaymentRequest(id, ref);
  if (!payment) notFound();

  const api = new URL(`/api/pay/${encodeURIComponent(id)}?ref=${ref}`, await getBaseUrl());
  // Links with query parameters must be URL-encoded (Solana Pay spec).
  const link = `solana:${encodeURIComponent(api.toString())}`;
  const qr = await QRCode.toDataURL(link, { width: 320, margin: 2 });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-6 text-center">
      <p className="rounded bg-amber-100 px-3 py-1 text-sm text-amber-900">
        Demo on Solana devnet{payment.simulatedRate ? " - simulated exchange rate" : ""}
      </p>
      <h1 className="text-2xl font-semibold">{payment.label}</h1>
      <p className="text-lg">
        {formatUnits(payment.eurCents, 2)} EUR = {formatUnits(payment.totalUnits, USDC_DECIMALS)} USDC
      </p>
      <p className="text-sm">
        {formatUnits(payment.mainUnits, USDC_DECIMALS)} to the freelancer,{" "}
        {formatUnits(payment.taxUnits, USDC_DECIMALS)} to the tax wallet
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
      <img src={qr} alt="Solana Pay QR code" width={320} height={320} />
      {api.protocol !== "https:" && (
        <p className="text-sm text-red-600">Wallets need a public HTTPS URL to use this QR code.</p>
      )}
      <PaymentStatus reference={ref} />
    </main>
  );
}
