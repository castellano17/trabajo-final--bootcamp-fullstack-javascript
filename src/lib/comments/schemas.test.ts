import { describe, expect, it } from "vitest";
import { z } from "zod";

import { commentFormSchema } from "@/lib/comments/schemas";

function bodyErrorsOf(body: string) {
  const result = commentFormSchema.safeParse({ body });
  return result.success
    ? undefined
    : z.flattenError(result.error).fieldErrors.body;
}

describe("commentFormSchema", () => {
  it("an empty, blank or longer than 1000 characters comment shows a message next to the field", () => {
    expect(bodyErrorsOf("")).toEqual(["Escribe tu comentario."]);
    expect(bodyErrorsOf("   ")).toEqual(["Escribe tu comentario."]);
    expect(bodyErrorsOf("a".repeat(1001))).toEqual([
      "El comentario no puede superar los 1000 caracteres.",
    ]);
    expect(bodyErrorsOf("a".repeat(1000))).toBeUndefined();
    expect(commentFormSchema.parse({ body: "  Coincido  " })).toEqual({
      body: "Coincido",
    });
  });
});
