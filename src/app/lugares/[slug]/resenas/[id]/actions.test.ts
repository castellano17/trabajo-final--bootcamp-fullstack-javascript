import { describe, expect, it, vi } from "vitest";

import { createComment } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { initialFormState } from "@/lib/forms/form-state";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const reviewId = "9f769dcf-3487-4575-9fc2-04ca05ca867a";
const foreignKeyViolationCode = "23503";

function supabaseWhereTheReviewWasDeleted() {
  const insert = vi.fn(() => ({
    select: () => ({
      single: async () => ({
        data: null,
        error: { code: foreignKeyViolationCode },
      }),
    }),
  }));
  const client = {
    auth: {
      getClaims: async () => ({
        data: { claims: { sub: "a0000000-0000-0000-0000-000000000001" } },
      }),
    },
    from: () => ({ insert }),
  };
  return { client, insert };
}

function commentFormData(body: string) {
  const formData = new FormData();
  formData.set("body", body);
  return formData;
}

describe("createComment", () => {
  it("when the review is deleted while you write, submitting says it no longer accepts comments", async () => {
    const { client, insert } = supabaseWhereTheReviewWasDeleted();
    vi.mocked(createSupabaseServerClient).mockResolvedValue(
      client as unknown as Awaited<
        ReturnType<typeof createSupabaseServerClient>
      >,
    );

    const result = await createComment(
      reviewId,
      initialFormState,
      commentFormData("Coincido"),
    );

    expect(result).toEqual({
      status: "error",
      message: "Esta reseña ya no acepta comentarios.",
    });
    expect(insert).toHaveBeenCalledOnce();
  });
});
