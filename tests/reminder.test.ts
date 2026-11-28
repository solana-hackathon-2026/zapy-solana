import { describe, expect, it } from "vitest";
import { messageText, reminderText, toLanguage } from "@/lib/elevenlabs/reminder";

const base = {
  clientName: "Anna",
  freelancerName: "Michella",
  invoiceNumber: "2026-014",
  amountEurCents: 25_000,
  dueDate: "2026-11-20",
};

describe("reminder text", () => {
  it("is written in the client's language", () => {
    expect(reminderText({ ...base, language: "es" })).toContain("Hola Anna");
    expect(reminderText({ ...base, language: "fr" })).toContain("Bonjour Anna");
    expect(reminderText({ ...base, language: "en" })).toContain("invoice 2026-014");
  });

  it("falls back to English for unknown languages", () => {
    expect(toLanguage("ja")).toBe("en");
    expect(toLanguage("es-MX")).toBe("es");
  });

  it("includes the amount and the due date", () => {
    const text = reminderText({ ...base, language: "en" });
    expect(text).toContain("€250.00");
    expect(text).toContain("November 20, 2026");
  });
});

describe("voice message kinds", () => {
  const all = ["en", "es", "fr", "de", "it", "pt"];
  const kinds = {
    reminder: ["due_soon", "overdue"],
    correction: ["amount", "details", "description"],
    claim: ["not_received", "partial", "duplicate"],
  } as const;

  it("has a sentence for every kind, reason and language", () => {
    for (const language of all) {
      for (const [kind, reasons] of Object.entries(kinds)) {
        for (const reason of reasons) {
          const text = messageText({ ...base, language, kind: kind as "claim", reason: reason as "partial" });
          expect(text).toContain("Anna");
          expect(text).toContain("2026-014");
          expect(text).not.toContain("undefined");
        }
      }
    }
  });

  it("writes a correction and a claim in the client's language", () => {
    expect(messageText({ ...base, language: "es", kind: "correction", reason: "amount" })).toContain("He corregido la factura 2026-014 porque el importe era incorrecto.");
    expect(messageText({ ...base, language: "fr", kind: "claim", reason: "not_received" })).toContain("Je n'ai pas encore reçu le paiement.");
  });

  it("ignores a reason that belongs to another kind", () => {
    expect(messageText({ ...base, language: "en", kind: "reminder", reason: "partial" })).toContain("was due on");
  });
});
