import { beforeEach, describe, expect, it, vi } from "vitest";

import { logger } from "@/lib/logger";
import { queryEmbeddingTimeoutInMs } from "@/lib/places/config";
import { requestQueryEmbedding } from "@/lib/search/query-embedding";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function supabaseWithInvokeResult(result: {
  data: unknown;
  error: { name: string } | null;
}) {
  const invoke = vi.fn().mockResolvedValue(result);
  vi.mocked(createSupabaseServerClient).mockResolvedValue({
    functions: { invoke },
  } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
  return invoke;
}

describe("requestQueryEmbedding", () => {
  beforeEach(() => {
    vi.mocked(logger.warn).mockClear();
    vi.mocked(createSupabaseServerClient).mockClear();
  });

  it("gives up after the time limit, so the search falls back to names and words, and logs search.embedding_failed", async () => {
    const invoke = supabaseWithInvokeResult({
      data: null,
      error: { name: "FunctionsFetchError" },
    });

    await expect(requestQueryEmbedding("caldo para mojar")).resolves.toBe(null);

    expect(invoke).toHaveBeenCalledWith("embeddings", {
      body: { query: "caldo para mojar" },
      timeout: queryEmbeddingTimeoutInMs,
    });
    expect(logger.warn).toHaveBeenCalledWith("search.embedding_failed", {
      reason: "FunctionsFetchError",
    });
  });

  it("returns the embedding as a vector literal", async () => {
    supabaseWithInvokeResult({
      data: { embedding: Array.from({ length: 384 }, () => 0.5) },
      error: null,
    });

    const embedding = await requestQueryEmbedding("caldo para mojar");

    expect(JSON.parse(embedding ?? "[]")).toHaveLength(384);
  });

  it("does not ask for an embedding when the search has no letters", async () => {
    const invoke = supabaseWithInvokeResult({ data: null, error: null });

    await expect(requestQueryEmbedding("%")).resolves.toBe(null);

    expect(invoke).not.toHaveBeenCalled();
  });
});
