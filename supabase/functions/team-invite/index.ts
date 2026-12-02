// Blue — دعوة عضو جديد للفريق من لوحة التحكم مباشرة
// المالك يكتب البريد والصلاحيات → نرسل له دعوة Supabase (رابط لتعيين كلمة المرور)
// ثم نضيفه لجدول الفريق بنفس دالة team_add (التي تتحقق أن الطالب مالك).
// النشر: supabase functions deploy team-invite --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SITE = "https://blue-network.sa/admin/";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: role } = await asUser.rpc("my_role");
  if (role !== "owner") return json({ error: "not_allowed" }, 403);

  let b: { email?: string; role?: string; perms?: string[] };
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const email = (b.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "bad_email" }, 400);
  const r = b.role === "owner" ? "owner" : "editor";
  const perms = Array.isArray(b.perms) ? b.perms : [];

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const inv = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: SITE });
  if (inv.error) {
    const m = inv.error.message || "";
    console.error("invite", inv.error.status, m);
    const code = /rate limit/i.test(m) ? "rate_limit" : /already|registered|exists/i.test(m) ? "exists" : "invite";
    if (code !== "exists") return json({ error: code, detail: m.slice(0, 200) }, 502);
  }

  const { data: res, error } = await asUser.rpc("team_add", { p_email: email, p_role: r, p_perms: perms });
  if (error) return json({ error: "team", detail: error.message }, 500);
  return json({ result: res, invited: !inv.error });
});
