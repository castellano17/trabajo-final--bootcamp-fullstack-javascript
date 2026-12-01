import { describe, expect, it, vi } from "vitest";

import {
  createComment,
  reportReview,
} from "@/app/lugares/[slug]/resenas/[id]/actions";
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

const uniqueViolationCode = "23505";

const savedReportId = "40000000-0000-0000-0000-000000000001";

function supabaseForReports({
  insertError,
  notifyError,
}: {
  insertError: { code: string } | null;
  notifyError: { name: string } | null;
}) {
  const insert = vi.fn(() => ({
    select: () => ({
      single: async () => ({
        data: insertError ? null : { id: savedReportId },
        error: insertError,
      }),
    }),
  }));
  const invoke = vi.fn(async () => ({ data: null, error: notifyError }));
  const client = {
    auth: {
      getClaims: async () => ({
        data: { claims: { sub: "a0000000-0000-0000-0000-000000000001" } },
      }),
    },
    from: () => ({
      insert,
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: null }) }),
      }),
    }),
    functions: { invoke },
  };
  return { client, insert, invoke };
}

function useSupabase(client: unknown) {
  vi.mocked(createSupabaseServerClient).mockResolvedValue(
    client as Awaited<ReturnType<typeof createSupabaseServerClient>>,
  );
}

function spamReportFormData() {
  const formData = new FormData();
  formData.set("reason", "spam");
  formData.set("details", "");
  return formData;
}

describe("reportReview", () => {
  it("when you already reported the review from another tab, it says so and saves nothing new", async () => {
    const { client, insert, invoke } = supabaseForReports({
      insertError: { code: uniqueViolationCode },
      notifyError: null,
    });
    useSupabase(client);

    const result = await reportReview(
      reviewId,
      initialFormState,
      spamReportFormData(),
    );

    expect(result).toEqual({
      status: "error",
      message: "Ya denunciaste esta reseña.",
    });
    expect(insert).toHaveBeenCalledWith({
      review_id: reviewId,
      reported_by: "a0000000-0000-0000-0000-000000000001",
      reason: "Spam o publicidad",
    });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("when the notification function fails, the report is still saved with the same message and the failure is logged", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { client, insert, invoke } = supabaseForReports({
      insertError: null,
      notifyError: { name: "FunctionsFetchError" },
    });
    useSupabase(client);

    const result = await reportReview(
      reviewId,
      initialFormState,
      spamReportFormData(),
    );

    expect(insert).toHaveBeenCalledOnce();
    expect(invoke).toHaveBeenCalledWith("notify-moderators", {
      body: { reportId: savedReportId },
    });
    expect(result).toEqual({
      status: "success",
      message: "Gracias, un moderador la va a revisar.",
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('"event":"report.notify_failed"'),
    );
    warn.mockRestore();
  });
});
