// Example tax set-aside scenarios for the tax folder demo. Simplified on purpose: a starting
// point to talk to an accountant, not tax advice. Rates are the usual ones in 2026.

export type TaxCountry = "ES" | "US" | "FR";

export type TaxScenario = {
  country: TaxCountry;
  flag: string;
  name: string;
  /** Who the example freelancer is. */
  profile: string;
  /** Share of every payment Zapy sends to the tax wallet. */
  setAsidePercent: number;
  /** What the set-aside is meant to cover. */
  covers: string[];
  /** When the money is usually due. */
  deadlines: string;
};

export const TAX_SCENARIOS: Record<TaxCountry, TaxScenario> = {
  ES: {
    country: "ES",
    flag: "🇪🇸",
    name: "Spain",
    profile: "Autónomo (self-employed) invoicing services",
    setAsidePercent: 20,
    covers: [
      "IRPF income tax: 20% of quarterly profit via Modelo 130, or 15% (7% in the first years) withheld by Spanish business clients",
      "IVA (VAT) 21% on Spanish clients, declared with Modelo 303. EU business clients: reverse charge, no IVA added",
      "Social security (cuota de autónomos) is a separate monthly payment and is not included",
    ],
    deadlines: "Quarterly: 20 April, 20 July, 20 October and 30 January",
  },
  US: {
    country: "US",
    flag: "🇺🇸",
    name: "United States",
    profile: "Sole proprietor (self-employed) filing Schedule C",
    setAsidePercent: 30,
    covers: [
      "Self-employment tax: 15.3% (Social Security and Medicare) on 92.35% of net earnings",
      "Federal income tax at your bracket, plus state income tax where it applies",
      "Paid ahead as quarterly estimated taxes with Form 1040-ES",
    ],
    deadlines: "Quarterly estimates: 15 April, 15 June, 15 September and 15 January",
  },
  FR: {
    country: "FR",
    flag: "🇫🇷",
    name: "France",
    profile: "Micro-entrepreneur (auto-entrepreneur) selling services",
    setAsidePercent: 25,
    covers: [
      "URSSAF social contributions: a flat share of turnover, about 21% to 26% depending on the activity",
      "Optional versement libératoire: income tax paid at 1.7% to 2.2% of turnover with each declaration",
      "No VAT below the franchise threshold (franchise en base de TVA)",
    ],
    deadlines: "Turnover declared to URSSAF every month or every quarter",
  },
};

export const TAX_COUNTRIES = Object.keys(TAX_SCENARIOS) as TaxCountry[];

export function taxScenario(country: string | undefined): TaxScenario {
  return TAX_SCENARIOS[(country?.toUpperCase() as TaxCountry) ?? "ES"] ?? TAX_SCENARIOS.ES;
}
