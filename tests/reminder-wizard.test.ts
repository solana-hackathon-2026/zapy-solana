import { describe, expect, it } from "vitest";
import {
  ALL_DONE,
  CREATE_STEP,
  detailsProblem,
  furthestWithoutPreview,
  nextStep,
  REASON_STEP,
} from "@/lib/reminders/wizard";

const DETAILS = { clientName: "Anna", freelancerName: "Michella", invoiceNumber: "2026-014", amount: "250", dueDate: "2026-11-20" };

describe("nextStep", () => {
  it("walks forward one step at a time on the first pass", () => {
    expect(nextStep(0, 0, { hasReason: true, hasPreview: false })).toBe(1);
    expect(nextStep(2, 2, { hasReason: true, hasPreview: false })).toBe(3);
  });

  // Review blocker 1: generate, edit an earlier step, Continue. Generate must stay reachable.
  it("reopens the create step after an edit threw the preview away", () => {
    const furthest = furthestWithoutPreview(ALL_DONE);
    expect(nextStep(2, furthest, { hasReason: true, hasPreview: false })).toBe(CREATE_STEP);
    // Even with a stale furthest value, it never folds everything without a preview.
    expect(nextStep(2, ALL_DONE, { hasReason: true, hasPreview: false })).toBe(CREATE_STEP);
  });

  it("folds everything again when the preview is still valid", () => {
    expect(nextStep(2, ALL_DONE, { hasReason: true, hasPreview: true })).toBe(ALL_DONE);
  });

  // Review blocker 2: a new message type must make you pick its reason.
  it("never skips the reason step while no reason is picked", () => {
    expect(nextStep(0, ALL_DONE, { hasReason: false, hasPreview: false })).toBe(REASON_STEP);
    expect(nextStep(3, CREATE_STEP, { hasReason: false, hasPreview: false })).toBe(REASON_STEP);
  });
});

describe("detailsProblem", () => {
  it("accepts normal details", () => {
    expect(detailsProblem(DETAILS)).toBeNull();
  });

  it("matches the limits of the preview API", () => {
    expect(detailsProblem({ ...DETAILS, clientName: "a".repeat(61) })).toMatch(/60/);
    expect(detailsProblem({ ...DETAILS, invoiceNumber: "1".repeat(31) })).toMatch(/30/);
    expect(detailsProblem({ ...DETAILS, amount: "0.001" })).toMatch(/more than 0/);
    expect(detailsProblem({ ...DETAILS, amount: "1000000.01" })).toMatch(/1,000,000/);
    expect(detailsProblem({ ...DETAILS, dueDate: "" })).toMatch(/due date/);
    expect(detailsProblem({ ...DETAILS, clientName: "  " })).toMatch(/every field/);
  });
});
