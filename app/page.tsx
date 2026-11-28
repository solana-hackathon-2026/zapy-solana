import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-8">
      <h1 className="text-3xl font-semibold">Zapy</h1>
      <p>
        International invoices for freelancers, paid in USDC on Solana with no intermediary in the
        payment, with a tax share set aside in the same transaction.
      </p>
      <Link className="underline" href="/pay/demo">
        Open the devnet demo invoice
      </Link>
    </main>
  );
}
