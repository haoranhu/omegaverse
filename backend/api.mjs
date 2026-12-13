// The site's own API. Routes (read_plan("backend-contract.md")):
//   POST /api/readings          cloud character reading (metered, needs a key)
//   GET  /api/readings/status   one reading's status
//   GET  /api/pay/plan          the caller's plan + the tiers for sale
//   GET  /api/pay/status        keys bound / mode / project / products
//   GET  /api/pay/checkout      Stripe Checkout for one tier
//   GET  /api/pay/return        where Checkout comes back, grants the plan
//   POST /api/pay/webhook       Stripe events (purchase, refund, cancel)
//   GET  /api/pay/portal        Stripe billing portal
//   GET  /api/auth/config       whether Google sign-in is ready
//   GET  /api/auth/google/start Google OAuth start
//   GET  /api/auth/google/callback
//   GET  /api/auth/me           the signed-in user, 401 without a session
//   POST /api/auth/logout
//   POST /api/_site/contact     the contact form
//   POST /api/_site/events      the kit's measurement events
import { PLANS, planById, MONTHLY_RESET } from "./plans.mjs";
import { ensureSchema } from "./schema.mjs";

const SESSION_COOKIE = "shipsite_session";
const STATE_COOKIE = "shipsite_oauth_state";
const SESSION_MS = 30 * 24 * 3600 * 1000;
const JSON_TYPE = "application/json; charset=utf-8";

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": JSON_TYPE, "cache-control": "no-store", ...extra },
  });
}

function htmlPage(title, body, status = 200) {
  const doc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title}</title><style>body{margin:0;background:#F6F1E7;color:#22302B;font:16px/1.6 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}main{max-width:34rem;margin:0 auto;padding:3rem 1.25rem}a{color:#1B4038;font-weight:600}p{color:#3C4A45}</style></head><body><main><h1>${title}</h1>${body}<p><a href="/">回测验页</a> · <a href="/pricing/">价格</a></p></main></body></html>`;
  return new Response(doc, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function nowIso() {
  return new Date().toISOString();
}

function newId(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
}

function parseCookies(request) {
  const out = {};
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at < 0) continue;
    out[part.slice(0, at).trim()] = decodeURIComponent(part.slice(at + 1).trim());
  }
  return out;
}

function cookie(name, value, { maxAge, path = "/", sameSite = "Lax", secure = true } = {}) {
  const bits = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (typeof maxAge === "number") bits.push(`Max-Age=${maxAge}`);
  if (secure) bits.push("Secure");
  bits.push("HttpOnly");
  return bits.join("; ");
}

function originOf(request, env) {
  const url = new URL(request.url);
  const configured = String(env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (url.hostname === "localhost" || /^[\d.]+$/.test(url.hostname)) return url.origin;
  if (env.SHIPSITE_ENVIRONMENT === "production" && configured) return configured.replace(/\/$/, "");
  return url.origin;
}

function isBrowserNavigation(request) {
  if (request.headers.get("x-requested-with") === "fetch") return false;
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html");
}

function monthStartIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

function nextMonthIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

// ---------- users and sessions ----------

async function currentUser(request, env) {
  if (!env.DB) return null;
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const row = await env.DB.prepare(
    `select u.id, u.email, u.name, u.picture, s.expires_at from shipsite_sessions s
       join shipsite_users u on u.id = s.user_id where s.token = ?`,
  ).bind(token).first();
  if (!row) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    await env.DB.prepare("delete from shipsite_sessions where token = ?").bind(token).run();
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, picture: row.picture };
}

async function createSession(env, userId) {
  const token = newId("s").replace("s_", "") + crypto.randomUUID().replace(/-/g, "");
  const expires = new Date(Date.now() + SESSION_MS).toISOString();
  await env.DB.prepare("insert into shipsite_sessions (token, user_id, created_at, expires_at) values (?,?,?,?)")
    .bind(token, userId, nowIso(), expires).run();
  return token;
}

// ---------- plan and credits ----------

async function planState(env, user) {
  const anonymous = !user;
  if (anonymous) {
    return { tier: "free", billing_period: null, remaining: 0, reset_at: null, anonymous: true, subscription: false, monthly_limit: 0, monthly_used: 0, credits: 0 };
  }
  const orders = await env.DB.prepare(
    "select tier, created_at, status from shipsite_orders where (user_id = ? or email = ?) and status = 'paid' order by created_at desc",
  ).bind(user.id, user.email).all();
  const rows = orders.results || [];
  let tier = "free";
  let subscription = false;
  for (const row of rows) {
    const plan = planById(row.tier);
    if (!plan) continue;
    if (plan.billing_period === "month" || plan.billing_period === "year") {
      const span = plan.billing_period === "year" ? 365 : 31;
      if (Date.parse(row.created_at) + span * 86400000 > Date.now()) {
        tier = plan.id;
        subscription = true;
        break;
      }
    }
  }
  const plan = planById(tier);
  const monthlyLimit = plan?.limits?.metered_units_per_month ?? 0;
  const usedRow = await env.DB.prepare(
    "select count(*) as n from shipsite_readings where user_id = ? and created_at >= ? and status = 'complete'",
  ).bind(user.id, monthStartIso()).first();
  const monthlyUsed = usedRow?.n ?? 0;
  const creditRow = await env.DB.prepare(
    "select coalesce(sum(units),0) as n from shipsite_credits where user_id = ? and units > 0",
  ).bind(user.id).first();
  const credits = creditRow?.n ?? 0;
  const remaining = Math.max(0, monthlyLimit - monthlyUsed) + credits;
  return {
    tier: subscription || credits > 0 ? (subscription ? tier : "pack-50") : "free",
    billing_period: subscription ? plan?.billing_period ?? null : null,
    remaining,
    reset_at: subscription ? nextMonthIso() : null,
    anonymous: false,
    subscription,
    monthly_limit: monthlyLimit,
    monthly_used: monthlyUsed,
    credits,
  };
}

// ---------- sign-in ----------

async function authConfig(env) {
  return { sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), methods: ["google"] };
}

async function googleStart(request, env) {
  const config = await authConfig(env);
  if (!config.sign_in_ready) return json({ error: "sign_in_unavailable", ...config }, 503);
  const url = new URL(request.url);
  const returnTo = url.searchParams.get("returnTo") || "/";
  const state = crypto.randomUUID().replace(/-/g, "");
  const redirectUri = `${originOf(request, env)}/api/auth/google/callback`;
  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("prompt", "select_account");
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "set-cookie": cookie(STATE_COOKIE, JSON.stringify({ state, returnTo }), { maxAge: 600, sameSite: "Lax" }),
      "cache-control": "no-store",
    },
  });
}

async function googleCallback(request, env) {
  const config = await authConfig(env);
  if (!config.sign_in_ready) return json({ error: "sign_in_unavailable", ...config }, 503);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  let stored = null;
  try { stored = JSON.parse(parseCookies(request)[STATE_COOKIE] || "null"); } catch { stored = null; }
  if (!code || !stored || stored.state !== state) {
    return htmlPage("登录没有完成", "<p>这次登录的链接无效或已过期，请重新回到站点再点一次登录。</p>", 400);
  }
  const redirectUri = `${originOf(request, env)}/api/auth/google/callback`;
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const tokenBody = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenBody.access_token) return htmlPage("登录没有完成", "<p>Google 这一次没有返回可用的凭据，请再试一次。</p>", 502);
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${tokenBody.access_token}` },
  });
  const profile = await profileResponse.json().catch(() => ({}));
  if (!profileResponse.ok || !profile.email) return htmlPage("登录没有完成", "<p>读不到你的 Google 账号信息，请再试一次。</p>", 502);
  const existing = await env.DB.prepare("select id from shipsite_users where email = ?").bind(profile.email).first();
  const userId = existing?.id || newId("u");
  if (existing) {
    await env.DB.prepare("update shipsite_users set name = ?, picture = ?, last_seen_at = ? where id = ?")
      .bind(profile.name || null, profile.picture || null, nowIso(), userId).run();
  } else {
    await env.DB.prepare("insert into shipsite_users (id, email, name, picture, created_at, last_seen_at) values (?,?,?,?,?,?)")
      .bind(userId, profile.email, profile.name || null, profile.picture || null, nowIso(), nowIso()).run();
  }
  const session = await createSession(env, userId);
  const back = typeof stored.returnTo === "string" && stored.returnTo.startsWith("/") ? stored.returnTo : "/";
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${originOf(request, env)}${back}`,
      "set-cookie": cookie(SESSION_COOKIE, session, { maxAge: SESSION_MS / 1000 }),
      "cache-control": "no-store",
    },
  });
}

// ---------- contact and events ----------

async function contact(request, env) {
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  let name = "";
  let email = "";
  let message = "";
  let path = "";
  try {
    const type = request.headers.get("content-type") || "";
    if (type.includes("application/json")) {
      const body = await request.json();
      name = String(body.name ?? "");
      email = String(body.email ?? "");
      message = String(body.message ?? "");
      path = String(body.path ?? "");
    } else {
      const form = await request.formData();
      name = String(form.get("name") ?? "");
      email = String(form.get("email") ?? "");
      message = String(form.get("message") ?? "");
      path = String(form.get("path") ?? "");
    }
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  email = email.trim();
  message = message.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: "email_invalid" }, 400);
  if (message.length < 4) return json({ ok: false, error: "message_too_short" }, 400);
  // The contract the owner's inbox reads: id "msg_" + 16 hex, the page the
  // message was sent from, and one JSON payload holding name, email and
  // message (owner-accounts.md). path falls back to the referer when the form
  // sends none, so a row is never left without the page it came from.
  if (!path || path.startsWith("/api/")) {
    try { path = new URL(request.headers.get("referer") || "", request.url).pathname; } catch { path = ""; }
  }
  if (!path || path.startsWith("/api/")) path = "/contact/";
  const contactId = `msg_${[...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  const payload = JSON.stringify({ name: name.slice(0, 120), email: email.slice(0, 200), message: message.slice(0, 4000) });
  await env.DB.prepare("insert into shipsite_contact_messages (id, name, email, message, path, user_agent, payload, created_at) values (?,?,?,?,?,?,?,?)")
    .bind(contactId, name.slice(0, 120) || null, email.slice(0, 200), message.slice(0, 4000), path.slice(0, 300) || "/contact/",
      (request.headers.get("user-agent") || "").slice(0, 300), payload, nowIso()).run();
  return json({ ok: true, stored: true, id: contactId });
}

async function events(request, env) {
  if (!env.DB) return json({ ok: true, stored: false });
  let body = {};
  try { body = await request.json(); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  const list = Array.isArray(body) ? body : [body];
  let stored = false;
  for (const item of list.slice(0, 20)) {
    const name = String(item?.name ?? "").slice(0, 60);
    if (!name) continue;
    try {
      await env.DB.prepare("insert into shipsite_events (id, name, path, props, created_at) values (?,?,?,?,?)")
        .bind(newId("e"), name, String(item?.path ?? "").slice(0, 300), JSON.stringify(item?.props ?? {}).slice(0, 4000), nowIso()).run();
      stored = true;
    } catch (error) {
      // Analytics is best effort: a store that cannot take the row must never
      // turn the visitor's page request into an error.
      console.warn(`events insert failed: ${error?.message ?? error}`);
    }
  }
  return json({ ok: true, stored });
}

// ---------- payments ----------

function stripeKey(env) {
  return env.STRIPE_SECRET_KEY || env.PAYMENT_SECRET_KEY || "";
}

function stripeMode(env) {
  const key = stripeKey(env);
  return key.startsWith("sk_live_") || key.startsWith("rk_live_") ? "live" : "test";
}

async function stripe(env, path, params) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${stripeKey(env)}`,
      "content-type": "application/x-www-form-urlencoded",
      "stripe-version": "2024-06-20",
    },
    body: params.toString(),
  });
  const body = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, body };
}

function productsFor(env) {
  const ids = {};
  for (const plan of PLANS) if (plan.checkout === "enabled") ids[plan.id] = `price_data:${plan.id}`;
  return ids;
}

async function checkout(request, env) {
  const url = new URL(request.url);
  const planId = url.searchParams.get("plan") || "";
  const plan = planById(planId);
  if (!plan || plan.checkout !== "enabled") return htmlPage("这个方案暂时不能购买", "<p>请回到价格页选择一个在售的方案。</p>", 404);
  if (env.PUBLIC_SALES === "off") return htmlPage("销售已暂停", "<p>本站暂时不接新的订阅与购买。</p>", 503);
  if (!stripeKey(env)) return htmlPage("支付还没有接通", "<p>结账暂时不可用，请稍后再试或通过联系页告诉我们。</p>", 503);
  const origin = originOf(request, env);
  const params = new URLSearchParams();
  params.set("mode", plan.billing_period === "none" ? "payment" : "subscription");
  params.set("success_url", `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin}/pricing/?canceled=1`);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(Math.round(plan.price_usd * 100)));
  params.set("line_items[0][price_data][product_data][name]", `Omegaverse测试 · ${plan.name}`);
  if (plan.billing_period === "month" || plan.billing_period === "year") {
    params.set("line_items[0][price_data][recurring][interval]", plan.billing_period === "year" ? "year" : "month");
    params.set("subscription_data[metadata][shipsite_tier_id]", plan.id);
    params.set("subscription_data[metadata][shipsite_project_id]", String(env.SHIPSITE_PROJECT_ID || ""));
  }
  params.set("metadata[shipsite_tier_id]", plan.id);
  params.set("metadata[shipsite_project_id]", String(env.SHIPSITE_PROJECT_ID || ""));
  params.set("metadata[plan_id]", plan.id);
  params.set("allow_promotion_codes", "true");
  const user = await currentUser(request, env);
  if (user?.email) params.set("customer_email", user.email);
  const result = await stripe(env, "checkout/sessions", params);
  if (!result.ok || !result.body?.url) {
    console.warn(`checkout-failed: ${result.status} ${result.body?.error?.message ?? ""}`);
    return htmlPage("结账暂时不可用", "<p>支付平台这一次没有创建成功，请稍后再试。</p>", 502);
  }
  await recordOrder(env, {
    user, plan, amount: plan.price_usd, provider: "stripe",
    providerRef: result.body.id, status: "pending",
  });
  return new Response(null, { status: 302, headers: { Location: result.body.url, "cache-control": "no-store" } });
}

async function recordOrder(env, { user, plan, amount, provider, providerRef, status, email }) {
  if (!env.DB) return;
  const existing = await env.DB.prepare("select id from shipsite_orders where provider_ref = ?").bind(providerRef).first();
  if (existing) {
    await env.DB.prepare("update shipsite_orders set status = ? where id = ?").bind(status, existing.id).run();
    return;
  }
  await env.DB.prepare(
    "insert into shipsite_orders (id, user_id, email, tier, amount_usd, provider, provider_ref, status, created_at) values (?,?,?,?,?,?,?,?,?)",
  ).bind(newId("o"), user?.id ?? null, user?.email ?? email ?? null, plan.id, amount, provider, providerRef, status, nowIso()).run();
}

async function grantPlan(env, { planId, email, amount, providerRef, provider }) {
  if (!env.DB) return;
  const plan = planById(planId);
  if (!plan) return;
  const user = email ? await env.DB.prepare("select id from shipsite_users where email = ?").bind(email).first() : null;
  const existing = await env.DB.prepare("select id from shipsite_orders where provider_ref = ?").bind(providerRef).first();
  if (existing) {
    await env.DB.prepare("update shipsite_orders set status = 'paid' where id = ?").bind(existing.id).run();
  } else {
    await env.DB.prepare(
      "insert into shipsite_orders (id, user_id, email, tier, amount_usd, provider, provider_ref, status, created_at) values (?,?,?,?,?,?,?,'paid',?)",
    ).bind(newId("o"), user?.id ?? null, email ?? null, plan.id, amount, provider, providerRef, nowIso()).run();
  }
  if (plan.credit_pack) {
    await env.DB.prepare("insert into shipsite_credits (id, user_id, email, units, order_ref, created_at) values (?,?,?,?,?,?)")
      .bind(newId("cr"), user?.id ?? null, email ?? null, plan.limits.metered_units_per_month, providerRef, nowIso()).run();
  }
  await recordPurchaseEvent(env, plan, amount);
}

async function recordPurchaseEvent(env, plan, amount) {
  if (!env.DB) return;
  await env.DB.prepare("insert into shipsite_events (id, name, path, props, created_at) values (?,?,?,?,?)")
    .bind(newId("e"), "purchase", "/api/pay/webhook", JSON.stringify({ tier: plan.id, amount_usd: amount }), nowIso()).run();
}

async function payReturn(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  if (!sessionId || !stripeKey(env)) return htmlPage("付款结果未知", "<p>没有找到这次的付款记录。</p>", 400);
  const params = new URLSearchParams();
  const result = await (async () => {
    const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`, {
      headers: { authorization: `Bearer ${stripeKey(env)}`, "stripe-version": "2024-06-20" },
    });
    return { ok: response.ok, status: response.status, body: await response.json().catch(() => ({})) };
  })();
  params.set("unused", "1");
  if (!result.ok || !result.body?.id) return htmlPage("付款结果未知", "<p>支付平台这一次没有返回这次的付款记录，请稍后再看账户，或通过联系页告诉我们。</p>", 502);
  const paid = result.body.payment_status === "paid" || result.body.status === "complete";
  const planId = result.body.metadata?.shipsite_tier_id || result.body.metadata?.plan_id || "";
  const email = result.body.customer_details?.email || result.body.customer_email || null;
  if (paid && planId) {
    await grantPlan(env, {
      planId,
      email,
      amount: (result.body.amount_total ?? 0) / 100,
      providerRef: sessionId,
      provider: "stripe",
    });
  }
  return new Response(null, {
    status: 302,
    headers: { Location: `${originOf(request, env)}/?paid=${paid ? "1" : "0"}#tool`, "cache-control": "no-store" },
  });
}

async function verifyStripeSignature(payload, header, secret) {
  if (!header || !secret) return false;
  const parts = {};
  for (const piece of header.split(",")) {
    const at = piece.indexOf("=");
    if (at < 0) continue;
    parts[piece.slice(0, at).trim()] = piece.slice(at + 1).trim();
  }
  if (!parts.t || !parts.v1) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${payload}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

async function webhook(request, env) {
  const payload = await request.text();
  const secret = env.STRIPE_WEBHOOK_SECRET || env.PAYMENT_WEBHOOK_SECRET || "";
  if (!secret) return json({ ok: false, error: "webhook_secret_missing" }, 503);
  if (!(await verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret))) {
    return json({ ok: false, error: "signature_invalid" }, 400);
  }
  let event = {};
  try { event = JSON.parse(payload); } catch { return json({ ok: false, error: "bad_json" }, 400); }
  const type = event.type || "";
  const object = event.data?.object ?? {};
  try {
    if (type === "checkout.session.completed") {
      const planId = object.metadata?.shipsite_tier_id || object.metadata?.plan_id;
      if (planId && object.payment_status !== "unpaid") {
        await grantPlan(env, {
          planId,
          email: object.customer_details?.email || object.customer_email || null,
          amount: (object.amount_total ?? 0) / 100,
          providerRef: object.id,
          provider: "stripe",
        });
      }
    } else if (type === "customer.subscription.deleted") {
      if (env.DB && object.metadata?.shipsite_tier_id) {
        await env.DB.prepare("update shipsite_orders set status = 'canceled' where provider_ref = ? and tier = ?")
          .bind(object.id, object.metadata.shipsite_tier_id).run();
      }
    } else if (type === "charge.refunded" || type === "refund.created") {
      if (env.DB) {
        const ref = object.payment_intent || object.charge || object.id;
        await env.DB.prepare("insert into shipsite_events (id, name, path, props, created_at) values (?,?,?,?,?)")
          .bind(newId("e"), "refund", "/api/pay/webhook", JSON.stringify({ amount_usd: (object.amount_refunded ?? object.amount ?? 0) / 100, ref }), nowIso()).run();
      }
    }
  } catch (error) {
    console.warn(`webhook-handle-failed: ${error?.message ?? error}`);
    return json({ ok: false, error: "handler_failed" }, 500);
  }
  return json({ ok: true });
}

async function portal(request, env) {
  const user = await currentUser(request, env);
  if (!user) return new Response(null, { status: 302, headers: { Location: "/pricing/" } });
  if (!stripeKey(env) || !env.DB) return htmlPage("订阅管理暂时不可用", "<p>订阅管理还没有接通，请通过联系页告诉我们，我们会帮你取消。</p>", 503);
  const order = await env.DB.prepare(
    "select provider_ref, tier from shipsite_orders where (user_id = ? or email = ?) and status = 'paid' order by created_at desc",
  ).bind(user.id, user.email).first();
  if (!order) return new Response(null, { status: 302, headers: { Location: "/pricing/" } });
  const params = new URLSearchParams();
  const sessionResponse = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order.provider_ref)}`, {
    headers: { authorization: `Bearer ${stripeKey(env)}`, "stripe-version": "2024-06-20" },
  });
  const session = await sessionResponse.json().catch(() => ({}));
  const customer = session?.customer;
  if (!sessionResponse.ok || !customer) return htmlPage("订阅管理暂时不可用", "<p>找不到这条订阅，请通过联系页告诉我们。</p>", 502);
  params.set("customer", String(customer));
  params.set("return_url", `${originOf(request, env)}/pricing/`);
  const result = await stripe(env, "billing_portal/sessions", params);
  if (!result.ok || !result.body?.url) return htmlPage("订阅管理暂时不可用", "<p>支付平台这一次没有返回管理页，请稍后再试。</p>", 502);
  return new Response(null, { status: 302, headers: { Location: result.body.url, "cache-control": "no-store" } });
}

// ---------- readings ----------

const READING_PROMPT = `你是一位熟悉 Omegaverse（ABO 设定）同人写作的中文写手。根据给出的等级、信息素与关系线，写一份可以直接放进人设稿的解读。只写 SFW 内容，不写露骨情节。`;

function readingBrief(answers, result) {
  return `等级：${result?.tier ?? ""}
信息素：${(result?.scents ?? []).join("、") || "未定"}
匹配：${result?.match ?? "未定"}
作答要点：${JSON.stringify(answers).slice(0, 1200)}`;
}

async function createReading(request, env) {
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: "sign_in_required" }, 401);
  const state = await planState(env, user);
  if (state.remaining <= 0) return json({ ok: false, error: "no_credits", remaining: 0, tier: state.tier }, 402);
  const apiKey = env.LLM_API_KEY || "";
  let body = {};
  try { body = await request.json(); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  const answers = body.answers ?? null;
  const result = body.result ?? null;
  if (!answers || !result) return json({ ok: false, error: "bad_request" }, 400);
  const readingId = newId("r");
  const plan = planById(state.tier);
  const studio = (state.tier || "").startsWith("studio");
  await env.DB.prepare(
    "insert into shipsite_readings (id, user_id, email, answers, result, status, created_at, updated_at) values (?,?,?,?,?,'queued',?,?)",
  ).bind(readingId, user.id, user.email, JSON.stringify(answers).slice(0, 8000), JSON.stringify(result).slice(0, 4000), nowIso(), nowIso()).run();
  if (!apiKey) {
    await env.DB.prepare("update shipsite_readings set status = 'failed', error = 'api_key_missing', updated_at = ? where id = ?").bind(nowIso(), readingId).run();
    return json({ ok: false, error: "api_key_missing", reading_id: readingId }, 503);
  }
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: READING_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: readingBrief(answers, result) }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: studio ? 3000 : 1800 },
      }),
    });
    const data = await response.json().catch(() => ({}));
    const text = (data?.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("").trim();
    if (!response.ok || !text) {
      await env.DB.prepare("update shipsite_readings set status = 'failed', error = ?, updated_at = ? where id = ?")
        .bind(`upstream_${response.status}`, nowIso(), readingId).run();
      return json({ ok: false, error: "generation_failed", reading_id: readingId }, 502);
    }
    await env.DB.prepare("update shipsite_readings set status = 'complete', reading = ?, updated_at = ? where id = ?")
      .bind(text, nowIso(), readingId).run();
    if (!plan || plan.billing_period === "none") {
      // a credit-pack reading spends one bought credit
      await env.DB.prepare("update shipsite_credits set units = units - 1 where user_id = ? and units > 0 and id = (select id from shipsite_credits where user_id = ? and units > 0 limit 1)")
        .bind(user.id, user.id).run();
    }
    return json({ ok: true, reading_id: readingId, status: "complete", reading: text });
  } catch (error) {
    await env.DB.prepare("update shipsite_readings set status = 'failed', error = 'network', updated_at = ? where id = ?").bind(nowIso(), readingId).run();
    return json({ ok: false, error: "generation_failed", reading_id: readingId }, 502);
  }
}

async function readingStatus(request, env) {
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: "sign_in_required" }, 401);
  const id = new URL(request.url).searchParams.get("id") || "";
  const row = await env.DB.prepare("select id, status, reading, error, created_at from shipsite_readings where id = ? and user_id = ?")
    .bind(id, user.id).first();
  if (!row) return json({ ok: false, error: "not_found" }, 404);
  return json({ ok: true, reading_id: row.id, status: row.status, reading: row.reading ?? null, error: row.error ?? null, created_at: row.created_at });
}

// ---------- router ----------

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (!path.startsWith("/api/")) return null;
  const method = request.method.toUpperCase();
  // A local or freshly bound database may not have run migrations/ yet; the
  // schema is idempotent, so make sure it exists before any route reads it.
  if (env && env.DB) { try { await ensureSchema(env); } catch { /* routes report their own errors */ } }
  try {
    if (path === "/api/auth/config" && method === "GET") return json(await authConfig(env));
    if (path === "/api/auth/google/start" && method === "GET") return googleStart(request, env);
    if (path === "/api/auth/google/callback" && method === "GET") return googleCallback(request, env);
    if (path === "/api/auth/me" && method === "GET") {
      const user = await currentUser(request, env);
      if (!user) return json({ signedIn: false, error: "signed_out" }, 401);
      const state = await planState(env, user);
      return json({ signedIn: true, user: { email: user.email, name: user.name, picture: user.picture }, plan: state.tier, subscription: state.subscription, remaining: state.remaining });
    }
    if (path === "/api/auth/logout" && method === "POST") {
      const token = parseCookies(request)[SESSION_COOKIE];
      if (token && env.DB) await env.DB.prepare("delete from shipsite_sessions where token = ?").bind(token).run();
      const clear = [cookie(SESSION_COOKIE, "", { maxAge: 0 }), cookie(STATE_COOKIE, "", { maxAge: 0 })];
      if (isBrowserNavigation(request)) {
        return new Response(null, { status: 303, headers: { Location: "/", "set-cookie": clear.join(", ") } });
      }
      const headers = new Headers({ "content-type": JSON_TYPE, "cache-control": "no-store" });
      for (const value of clear) headers.append("set-cookie", value);
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }
    if (path === "/api/_site/contact" && (method === "POST" || path === "/api/contact")) return contact(request, env);
    if (path === "/api/contact" && method === "POST") return contact(request, env);
    if (path === "/api/_site/events" && method === "POST") return events(request, env);
    if (path === "/api/pay/plan" && method === "GET") {
      const user = await currentUser(request, env);
      const state = await planState(env, user);
      return json({
        ...state,
        project: String(env.SHIPSITE_PROJECT_ID || ""),
        mode: stripeMode(env),
        plans: PLANS,
        reset_rule: MONTHLY_RESET,
      });
    }
    if (path === "/api/pay/status" && method === "GET") {
      return json({ keysBound: Boolean(stripeKey(env)), mode: stripeMode(env), project: String(env.SHIPSITE_PROJECT_ID || ""), products: productsFor(env) });
    }
    if (path === "/api/pay/checkout" && method === "GET") return checkout(request, env);
    if (path === "/api/pay/return" && method === "GET") return payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return webhook(request, env);
    if (path === "/api/pay/portal" && method === "GET") return portal(request, env);
    if (path === "/api/readings" && method === "POST") return createReading(request, env);
    if (path === "/api/readings/status" && method === "GET") return readingStatus(request, env);
    return json({ ok: false, error: "not_found" }, 404);
  } catch (error) {
    console.warn(`api-error:${path}: ${error?.stack ?? error?.message ?? error}`);
    return json({ ok: false, error: "server_error" }, 500);
  }
}
