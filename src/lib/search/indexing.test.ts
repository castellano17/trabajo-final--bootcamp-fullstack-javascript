import { beforeEach, describe, expect, it, vi } from "vitest";

import { logger } from "@/lib/logger";
import { requestIndexing } from "@/lib/search/indexing";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const reviewId = "c0000000-0000-0000-0000-000000000009";

function supabaseWithInvokeResult(result: { error: { name: string } | null }) {
  const invoke = vi.fn().mockResolvedValue({ data: null, ...result });
  vi.mocked(createSupabaseServerClient).mockResolvedValue({
    functions: { invoke },
  } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
  return invoke;
}

describe("requestIndexing", () => {
  beforeEach(() => {
    vi.mocked(logger.warn).mockClear();
  });

  it("does not break the save when the embeddings function fails, and logs search.index_failed", async () => {
    const invoke = supabaseWithInvokeResult({
      error: { name: "FunctionsHttpError" },
    });

    await expect(requestIndexing({ reviewId })).resolves.toBeUndefined();

    expect(invoke).toHaveBeenCalledWith("embeddings", { body: { reviewId } });
    expect(logger.warn).toHaveBeenCalledWith("search.index_failed", {
      reviewId,
      reason: "FunctionsHttpError",
    });
  });
});
