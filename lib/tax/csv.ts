import { formatUnits, RATE_SCALE, USDC_DECIMALS } from "../money";

export type TaxRow = {
  paidAt: string;
  client: string;
  country: string;
  eurCents: bigint;
  rateE8: bigint;
  usdcUnits: bigint;
  signature: string;
};

/** Quotes a field and neutralises spreadsheet formulas. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Summary for the accountant. It is not a tax return or tax advice. */
export function toCsv(rows: TaxRow[]): string {
  const header = ["date", "client", "country", "amount_eur", "usdc_per_eur", "amount_usdc", "signature"];
  const lines = rows.map((row) =>
    [
      row.paidAt,
      row.client,
      row.country,
      formatUnits(row.eurCents, 2),
      formatUnits(row.rateE8, RATE_SCALE.toString().length - 1),
      formatUnits(row.usdcUnits, USDC_DECIMALS),
      row.signature,
    ]
      .map(cell)
      .join(","),
  );
  return [header.join(","), ...lines].join("\r\n") + "\r\n";
}
