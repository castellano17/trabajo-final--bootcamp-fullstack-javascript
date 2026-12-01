import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const maxQueryLength = 100;
const embeddingSession = new Supabase.ai.Session("gte-small");

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const categoryLabels: Record<string, string> = {
  pastor: "Pastor",
  birria: "Birria",
  suadero: "Suadero",
  carnitas: "Carnitas",
  barbacoa: "Barbacoa",
  canasta: "Canasta",
  guisado: "Guisado",
  mariscos: "Mariscos",
  other: "Otro",
};

type PrivilegedClient = ReturnType<typeof privilegedClient>;

class EmbeddingsError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(reason);
  }
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function logEvent(event: string, context: Record<string, unknown>) {
  console.log(JSON.stringify({ event, ...context }));
}

function apiKeys(environmentVariable: string): string[] {
  const keys = JSON.parse(Deno.env.get(environmentVariable) ?? "{}");
  return Object.values(keys).filter(
    (key): key is string => typeof key === "string",
  );
}

function defaultKey(environmentVariable: string): string {
  const keys = JSON.parse(Deno.env.get(environmentVariable) ?? "{}");
  const key = keys["default"];
  if (typeof key !== "string") {
    throw new EmbeddingsError(500, "missing_api_key");
  }
  return key;
}

function supabaseUrl(): string {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) {
    throw new EmbeddingsError(500, "missing_supabase_url");
  }
  return url;
}

function privilegedClient() {
  return createClient(supabaseUrl(), defaultKey("SUPABASE_SECRET_KEYS"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function bearerToken(request: Request): string {
  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) {
    throw new EmbeddingsError(401, "missing_token");
  }
  return token;
}

async function verifySignedInCaller(request: Request): Promise<void> {
  const token = bearerToken(request);
  const client = createClient(
    supabaseUrl(),
    defaultKey("SUPABASE_PUBLISHABLE_KEYS"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims.sub) {
    throw new EmbeddingsError(401, "invalid_token");
  }
}

function sameText(left: string, right: string): boolean {
  const encoder = new TextEncoder();
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  let difference = leftBytes.length ^ rightBytes.length;
  for (let index = 0; index < leftBytes.length; index += 1) {
    difference |= leftBytes[index] ^ (rightBytes[index] ?? 0);
  }
  return difference === 0;
}

function verifySecretKeyCaller(request: Request): void {
  const token = bearerToken(request);
  const isSecretKey = apiKeys("SUPABASE_SECRET_KEYS").some((secretKey) =>
    sameText(secretKey, token),
  );
  if (!isSecretKey) {
    throw new EmbeddingsError(403, "secret_key_required");
  }
}

async function embed(text: string): Promise<number[]> {
  const embedding = await embeddingSession.run(text, {
    mean_pool: true,
    normalize: true,
  });
  return Array.from(embedding as ArrayLike<number>);
}

async function contentHash(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function placeDocument(place: {
  name: string;
  category: string;
  description: string;
}): string {
  return [place.name, categoryLabels[place.category] ?? "", place.description]
    .filter(Boolean)
    .join(". ");
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) {
    throw new EmbeddingsError(400, "invalid_body");
  }
  return body;
}

function readQuery(body: Record<string, unknown>): string {
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query || query.length > maxQueryLength) {
    throw new EmbeddingsError(400, "invalid_query");
  }
  return query;
}

function readId(value: unknown): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new EmbeddingsError(400, "invalid_id");
  }
  return value;
}

async function saveReviewEmbedding(
  client: PrivilegedClient,
  review: { id: string; body: string },
): Promise<void> {
  const { error } = await client.from("review_embeddings").upsert({
    review_id: review.id,
    embedding: JSON.stringify(await embed(review.body)),
    content_hash: await contentHash(review.body),
    embedded_at: new Date().toISOString(),
  });
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
}

async function savePlaceEmbedding(
  client: PrivilegedClient,
  place: { id: string; name: string; category: string; description: string },
): Promise<void> {
  const document = placeDocument(place);
  const { error } = await client.from("place_embeddings").upsert({
    place_id: place.id,
    embedding: JSON.stringify(await embed(document)),
    content_hash: await contentHash(document),
    embedded_at: new Date().toISOString(),
  });
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
}

async function indexReview(reviewId: string): Promise<void> {
  const client = privilegedClient();
  const { data: review, error } = await client
    .from("reviews")
    .select("id, body")
    .eq("id", reviewId)
    .maybeSingle();
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
  if (!review) {
    throw new EmbeddingsError(404, "review_not_found");
  }
  await saveReviewEmbedding(client, review);
}

async function indexPlace(placeId: string): Promise<void> {
  const client = privilegedClient();
  const { data: place, error } = await client
    .from("places")
    .select("id, name, category, description")
    .eq("id", placeId)
    .maybeSingle();
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
  if (!place) {
    throw new EmbeddingsError(404, "place_not_found");
  }
  await savePlaceEmbedding(client, place);
}

async function storedHashes(
  client: PrivilegedClient,
  table: "review_embeddings" | "place_embeddings",
  idColumn: "review_id" | "place_id",
): Promise<Map<string, string>> {
  const { data, error } = await client
    .from(table)
    .select(`${idColumn}, content_hash`);
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
  return new Map(
    (data as Record<string, string>[]).map((row) => [
      row[idColumn],
      row.content_hash,
    ]),
  );
}

async function backfillReviews(client: PrivilegedClient): Promise<number> {
  const { data: reviews, error } = await client
    .from("reviews")
    .select("id, body");
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
  const hashes = await storedHashes(client, "review_embeddings", "review_id");
  let indexed = 0;
  for (const review of reviews) {
    if (hashes.get(review.id) !== (await contentHash(review.body))) {
      await saveReviewEmbedding(client, review);
      indexed += 1;
    }
  }
  return indexed;
}

async function backfillPlaces(client: PrivilegedClient): Promise<number> {
  const { data: places, error } = await client
    .from("places")
    .select("id, name, category, description");
  if (error) {
    throw new EmbeddingsError(500, error.code);
  }
  const hashes = await storedHashes(client, "place_embeddings", "place_id");
  let indexed = 0;
  for (const place of places) {
    if (hashes.get(place.id) !== (await contentHash(placeDocument(place)))) {
      await savePlaceEmbedding(client, place);
      indexed += 1;
    }
  }
  return indexed;
}

async function handle(
  request: Request,
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if ("query" in body) {
    return { embedding: await embed(readQuery(body)) };
  }
  if ("reviewId" in body) {
    const reviewId = readId(body.reviewId);
    await verifySignedInCaller(request);
    await indexReview(reviewId);
    logEvent("search.review_indexed", { reviewId });
    return { indexed: true };
  }
  if ("placeId" in body) {
    const placeId = readId(body.placeId);
    await verifySignedInCaller(request);
    await indexPlace(placeId);
    logEvent("search.place_indexed", { placeId });
    return { indexed: true };
  }
  if (body.backfill === true) {
    verifySecretKeyCaller(request);
    const client = privilegedClient();
    const counts = {
      reviews: await backfillReviews(client),
      places: await backfillPlaces(client),
    };
    logEvent("search.backfilled", counts);
    return counts;
  }
  throw new EmbeddingsError(400, "invalid_body");
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "method_not_allowed" });
  }

  try {
    return jsonResponse(200, await handle(request, await readBody(request)));
  } catch (error) {
    const failure =
      error instanceof EmbeddingsError
        ? error
        : new EmbeddingsError(500, "unexpected_error");
    if (failure.status === 500) {
      logEvent("search.embeddings_failed", { reason: failure.reason });
    }
    return jsonResponse(failure.status, { error: failure.reason });
  }
});
