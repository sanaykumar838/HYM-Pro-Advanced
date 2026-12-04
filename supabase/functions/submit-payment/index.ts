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
  if (!authHeader) return json({ error: "Sign-in required" }, 401);

  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Invalid session" }, 401);

  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const planId = String(input.plan_id ?? "");
  const method = String(input.payment_method ?? "");
  const sender = String(input.sender_number ?? "").trim();
  const trx = String(input.transaction_id ?? "").trim();

  if (!/^[a-z0-9_-]{2,40}$/i.test(planId)) return json({ error: "Invalid plan" }, 400);
  if (!["bkash", "nagad"].includes(method)) return json({ error: "Unsupported payment method" }, 400);
  if (!/^[0-9+ -]{8,20}$/.test(sender)) return json({ error: "Invalid sender number" }, 400);
  if (!/^[a-zA-Z0-9-]{4,100}$/.test(trx)) return json({ error: "Invalid transaction ID" }, 400);

  const admin = createClient(url, service);
  const { data: plan } = await admin.from("subscription_plans").select("id").eq("id", planId).eq("active", true).maybeSingle();
  if (!plan) return json({ error: "Plan unavailable" }, 404);

  const { data, error } = await admin.from("payment_submissions").insert({
    user_id: user.id, plan_id: planId, payment_method: method,
    sender_number: sender, transaction_id: trx
  }).select("id, plan_id, status, created_at").single();

  if (error) {
    if (error.code === "23505") return json({ error: "This transaction ID has already been submitted" }, 409);
    return json({ error: "Could not submit payment request" }, 400);
  }
  return json({ submission: data }, 201);
});
