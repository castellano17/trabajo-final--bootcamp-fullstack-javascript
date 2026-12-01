import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class NotifyModeratorsError extends Error {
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

function defaultKey(environmentVariable: string): string {
  const keys = JSON.parse(Deno.env.get(environmentVariable) ?? "{}");
  const key = keys["default"];
  if (typeof key !== "string") {
    throw new NotifyModeratorsError(500, "missing_api_key");
  }
  return key;
}

function supabaseUrl(): string {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) {
    throw new NotifyModeratorsError(500, "missing_supabase_url");
  }
  return url;
}

async function readReportId(request: Request): Promise<string> {
  const body = await request.json().catch(() => null);
  const reportId = body?.reportId;
  if (typeof reportId !== "string" || !uuidPattern.test(reportId)) {
    throw new NotifyModeratorsError(400, "invalid_body");
  }
  return reportId;
}

function bearerToken(request: Request): string {
  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) {
    throw new NotifyModeratorsError(401, "missing_token");
  }
  return token;
}

function callerClient(token: string) {
  return createClient(supabaseUrl(), defaultKey("SUPABASE_PUBLISHABLE_KEYS"), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function privilegedClient() {
  return createClient(supabaseUrl(), defaultKey("SUPABASE_SECRET_KEYS"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function verifyCaller(
  client: ReturnType<typeof callerClient>,
  token: string,
): Promise<string> {
  const { data, error } = await client.auth.getClaims(token);
  const callerId = data?.claims.sub;
  if (error || !callerId) {
    throw new NotifyModeratorsError(401, "invalid_token");
  }
  return callerId;
}

async function ensurePendingOwnReport(
  client: ReturnType<typeof callerClient>,
  reportId: string,
  callerId: string,
): Promise<void> {
  const { data, error } = await client
    .from("reports")
    .select("id")
    .eq("id", reportId)
    .eq("reported_by", callerId)
    .eq("status", "pending")
    .maybeSingle();
  if (error) {
    throw new NotifyModeratorsError(500, error.code);
  }
  if (!data) {
    throw new NotifyModeratorsError(404, "report_not_found");
  }
}

async function notifyModerators(reportId: string): Promise<number> {
  const client = privilegedClient();
  const { data: moderators, error: moderatorsError } = await client
    .from("profiles")
    .select("id")
    .in("role", ["moderator", "admin"]);
  if (moderatorsError) {
    throw new NotifyModeratorsError(500, moderatorsError.code);
  }

  const { error } = await client.from("moderator_notifications").upsert(
    moderators.map((moderator) => ({
      recipient_id: moderator.id,
      report_id: reportId,
    })),
    { onConflict: "recipient_id,report_id", ignoreDuplicates: true },
  );
  if (error) {
    throw new NotifyModeratorsError(500, error.code);
  }
  return moderators.length;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "method_not_allowed" });
  }

  try {
    const reportId = await readReportId(request);
    const token = bearerToken(request);
    const client = callerClient(token);
    const callerId = await verifyCaller(client, token);
    await ensurePendingOwnReport(client, reportId, callerId);
    const notified = await notifyModerators(reportId);
    logEvent("moderation.report_notified", { reportId, recipients: notified });
    return jsonResponse(200, { notified });
  } catch (error) {
    const failure =
      error instanceof NotifyModeratorsError
        ? error
        : new NotifyModeratorsError(500, "unexpected_error");
    if (failure.status === 500) {
      logEvent("moderation.report_notify_failed", { reason: failure.reason });
    }
    return jsonResponse(failure.status, { error: failure.reason });
  }
});
