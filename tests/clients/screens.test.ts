import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { ClientList } = await import("@/app/(freelancer)/clients/client-list");
const { ClientForm } = await import("@/app/(freelancer)/clients/new/client-form");
const { default: Loading } = await import("@/app/(freelancer)/clients/loading");
const { default: ClientsError } = await import("@/app/(freelancer)/clients/error");
const { COUNTRY_CODES, clientPhone, countryOptions, dialLabel, languageOptions } = await import("@/lib/clients/options");
const { clientSchema, isCountryCode } = await import("@/lib/clients/schema");
const { LANGUAGES } = await import("@/lib/elevenlabs/reminder");

const client = clientSchema.parse({ name: "Acme Studio", country: "ES", language: "es" });
const list = (clients: Parameters<typeof ClientList>[0]["clients"]) =>
  renderToStaticMarkup(createElement(ClientList, { clients, newHref: "/clients/new" }));

describe("client list", () => {
  it("invites to add the first client when there is none", () => {
    const html = list([]);
    expect(html).toContain("No clients yet");
    expect(html).not.toContain("<table");
    expect(html.match(/href="\/clients\/new"/g)).toHaveLength(1);
  });

  it("shows each client with readable country and language names", () => {
    const html = list([{ ...client, id: "1", createdAt: "" }]);
    expect(html).toContain("Acme Studio");
    expect(html).toContain("Spain");
    expect(html).toContain("Spanish");
    expect(html).toContain("Not set");
    expect(html.match(/href="\/clients\/new"/g)).toHaveLength(1);
  });
});

describe("client form", () => {
  const html = renderToStaticMarkup(
    createElement(ClientForm, {
      countries: countryOptions(),
      languages: languageOptions(),
      create: vi.fn(),
      doneHref: "/clients",
    }),
  );

  it("has one control for every field the server accepts", () => {
    for (const name of Object.keys(clientSchema.shape)) expect(html, name).toContain(`name="${name}"`);
  });

  it("starts on Spain and English", () => {
    expect(html).toMatch(/<option value="ES"[^>]*selected=""/);
    expect(html).toMatch(/<option value="en"[^>]*selected=""/);
  });
});

describe("client form choices", () => {
  it("offers only countries the server accepts, once each", () => {
    expect(COUNTRY_CODES.filter((code) => !isCountryCode(code))).toEqual([]);
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
  });

  it("offers every language of the voice messages, with a name", () => {
    expect(languageOptions().map((option) => option.value)).toEqual([...LANGUAGES]);
    for (const { value, label } of languageOptions()) expect(label).not.toBe(value);
  });
});

describe("client phone", () => {
  it("has a flag and a code for every country", () => {
    expect(dialLabel("ES")).toBe("🇪🇸 +34 ES");
    for (const code of COUNTRY_CODES) expect(dialLabel(code), code).toMatch(/ \+\d{1,3} /);
  });

  it.each([
    ["ES", "600 000 000", "+34600000000"],
    ["ES", "+49 30 12345678", "+493012345678"],
    ["ES", "0049 30 12345678", "+493012345678"],
    ["FR", "06 12 34 56 78", "+33612345678"],
    ["IT", "06 1234 5678", "+390612345678"],
  ])("saves %s %s as %s", (country, typed, saved) => {
    expect(clientSchema.parse({ name: "A", country: "ES", phone: clientPhone(country, typed) }).phone).toBe(saved);
  });

  it("stays empty when nothing is typed", () => {
    expect(clientPhone("ES", "  ")).toBe("");
  });
});

describe("client states", () => {
  it("announces loading", () => {
    const html = renderToStaticMarkup(createElement(Loading));
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading clients");
  });

  it("offers to retry after an error, without showing its details", () => {
    const html = renderToStaticMarkup(createElement(ClientsError, { error: new Error("secret"), retry: () => {} }));
    expect(html).toContain("Try again");
    expect(html).not.toContain("secret");
  });
});
