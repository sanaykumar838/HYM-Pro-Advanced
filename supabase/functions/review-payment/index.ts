import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Admin sign-in required" }, 401);

  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Invalid session" }, 401);

  const db = createClient(url, service);
  const { data: adminRole } = await db.from("hym_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!adminRole) return json({ error: "Admin access denied" }, 403);

  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const submissionId = String(input.submission_id ?? "");
  const decision = String(input.decision ?? "");
  const note = String(input.note ?? "").slice(0, 500);
  if (!/^[0-9a-f-]{36}$/i.test(submissionId) || !["approve", "reject"].includes(decision)) {
    return json({ error: "Invalid review request" }, 400);
  }

  const { data: submission } = await db.from("payment_submissions")
    .select("id,user_id,plan_id,status").eq("id", submissionId).maybeSingle();
  if (!submission || submission.status !== "pending") return json({ error: "Pending request not found" }, 404);

  if (decision === "reject") {
    const { error } = await db.from("payment_submissions").update({
      status: "rejected", admin_note: note || null, reviewed_by: user.id, reviewed_at: new Date().toISOString()
    }).eq("id", submissionId).eq("status", "pending");
    if (error) return json({ error: "Could not reject request" }, 400);
    return json({ status: "rejected" });
  }

  const { data: plan } = await db.from("subscription_plans")
    .select("duration_days").eq("id", submission.plan_id).maybeSingle();
  if (!plan) return json({ error: "Plan not found" }, 404);

  const { data: existing } = await db.from("hym_subscriptions")
    .select("expires_at").eq("user_id", submission.user_id).eq("status", "active")
    .gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false }).limit(1).maybeSingle();

  const start = existing ? new Date(existing.expires_at) : new Date();
  const expiry = new Date(start.getTime() + Number(plan.duration_days) * 86400000);
  const { error: subError } = await db.from("hym_subscriptions").insert({
    user_id: submission.user_id, plan_id: submission.plan_id,
    payment_submission_id: submission.id, starts_at: start.toISOString(),
    expires_at: expiry.toISOString(), status: "active"
  });
  if (subError) return json({ error: "Could not activate subscription" }, 400);

  const { error: updateError } = await db.from("payment_submissions").update({
    status: "approved", admin_note: note || null, reviewed_by: user.id, reviewed_at: new Date().toISOString()
  }).eq("id", submissionId).eq("status", "pending");
  if (updateError) return json({ error: "Subscription created but request status update failed; contact support" }, 500);

  return json({ status: "approved", expires_at: expiry.toISOString() });
});
