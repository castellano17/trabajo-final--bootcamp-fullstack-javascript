import { describe, expect, it } from "vitest";
import { z } from "zod";

import { reportReasonText } from "@/lib/reports/reasons";
import { reportFormSchema } from "@/lib/reports/schemas";

function fieldErrorsOf(input: Record<string, unknown>) {
  const result = reportFormSchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("reportFormSchema", () => {
  it("sending without a reason, or with Otro and no text, shows a message next to the field", () => {
    expect(fieldErrorsOf({ details: "" }).reason).toEqual(["Elige un motivo."]);
    expect(fieldErrorsOf({ reason: "other", details: "   " }).details).toEqual([
      "Cuéntanos el motivo.",
    ]);
    expect(fieldErrorsOf({ reason: "spam", details: "" })).toEqual({});
  });

  it("rejects a detail longer than 480 characters", () => {
    expect(
      fieldErrorsOf({ reason: "other", details: "a".repeat(481) }).details,
    ).toBeDefined();
    expect(
      fieldErrorsOf({ reason: "other", details: "a".repeat(480) }),
    ).toEqual({});
  });
});

describe("reportReasonText", () => {
  it("saves Otro as 'Otro: <text>' and the other reasons as their label", () => {
    expect(reportReasonText({ reason: "spam", details: "" })).toBe(
      "Spam o publicidad",
    );
    expect(
      reportReasonText({ reason: "other", details: "Copia otra reseña" }),
    ).toBe("Otro: Copia otra reseña");
  });
});
