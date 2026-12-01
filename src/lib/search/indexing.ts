import { after } from "next/server";

import { logger } from "@/lib/logger";
import { embeddingsFunction } from "@/lib/search/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type IndexingTarget = { reviewId: string } | { placeId: string };

export async function requestIndexing(target: IndexingTarget): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.functions.invoke(embeddingsFunction, {
    body: target,
  });
  if (error) {
    logger.warn("search.index_failed", { ...target, reason: error.name });
  }
}

export function scheduleReviewIndexing(reviewId: string): void {
  after(() => requestIndexing({ reviewId }));
}

export function schedulePlaceIndexing(placeId: string): void {
  after(() => requestIndexing({ placeId }));
}
