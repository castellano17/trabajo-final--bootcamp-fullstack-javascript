import { logger } from "@/lib/logger";
import { queryEmbeddingTimeoutInMs } from "@/lib/places/config";
import { embeddingsFunction, embeddingDimensions } from "@/lib/search/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const letterPattern = /\p{L}/u;

function isEmbedding(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === embeddingDimensions &&
    value.every((component) => typeof component === "number")
  );
}

export async function requestQueryEmbedding(
  searchText: string,
): Promise<string | null> {
  if (!letterPattern.test(searchText)) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.functions.invoke<{
    embedding: unknown;
  }>(embeddingsFunction, {
    body: { query: searchText },
    timeout: queryEmbeddingTimeoutInMs,
  });
  if (error || !isEmbedding(data?.embedding)) {
    logger.warn("search.embedding_failed", {
      reason: error?.name ?? "invalid_response",
    });
    return null;
  }
  return JSON.stringify(data.embedding);
}
