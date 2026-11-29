// Choices of the client form. Names are built on the server and passed to the browser, so both
// render the same text.
import { fullPhone } from "@/app/login/phone";
import { LANGUAGES, type Language } from "@/lib/elevenlabs/reminder";

/** The European Union, its closest neighbours, North America and Latin America. */
export const COUNTRY_CODES = [
  ...["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GR", "HR", "HU"],
  ...["IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK"],
  ...["AD", "CH", "GB", "IS", "NO"],
  ...["CA", "US"],
  ...["AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "MX"],
  ...["NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"],
];

const DIAL_CODES: Record<string, string> = {
  AT: "43", BE: "32", BG: "359", CY: "357", CZ: "420", DE: "49", DK: "45", EE: "372", ES: "34",
  FI: "358", FR: "33", GR: "30", HR: "385", HU: "36", IE: "353", IT: "39", LT: "370", LU: "352",
  LV: "371", MT: "356", NL: "31", PL: "48", PT: "351", RO: "40", SE: "46", SI: "386", SK: "421",
  AD: "376", CH: "41", GB: "44", IS: "354", NO: "47",
  CA: "1", US: "1",
  AR: "54", BO: "591", BR: "55", CL: "56", CO: "57", CR: "506", CU: "53", DO: "1", EC: "593",
  GT: "502", HN: "504", MX: "52", NI: "505", PA: "507", PE: "51", PR: "1", PY: "595", SV: "503",
  UY: "598", VE: "58",
};

/** The two letters as regional indicators. Windows shows the letters instead of a flag. */
const flag = (country: string) => String.fromCodePoint(...[...country].map((letter) => letter.charCodeAt(0) + 127397));

/** Short, so the closed selector stays narrow: "🇪🇸 +34 ES". */
export const dialLabel = (country: string) => `${flag(country)} +${DIAL_CODES[country]} ${country}`;

/**
 * The phone to save: the country code and what was typed, or "" when nothing was typed. A number
 * with its own code (`+34…` or `0034…`) wins. Outside Italy, the leading 0 of a national number
 * is not dialled from abroad.
 */
export function clientPhone(country: string, typed: string): string {
  const number = typed.trim();
  if (!number) return "";
  const national = country === "IT" || number.startsWith("00") ? number : number.replace(/^0/, "");
  return fullPhone(`+${DIAL_CODES[country]}`, national);
}

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
};

const regions = new Intl.DisplayNames(["en"], { type: "region" });

export const countryName = (code: string) => regions.of(code) ?? code;

export const languageName = (code: Language) => LANGUAGE_NAMES[code] ?? code;

/** Ordered by name. */
export const countryOptions = () =>
  COUNTRY_CODES.map((value) => ({ value, label: countryName(value) })).sort((a, b) =>
    a.label.localeCompare(b.label, "en"),
  );

export const languageOptions = () => LANGUAGES.map((value) => ({ value, label: languageName(value) }));
