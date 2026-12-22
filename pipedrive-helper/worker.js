/* HRA Dashboard → Pipedrive helper (Cloudflare Worker).
   Creates a NEW company (organization) and its contacts (persons) in Pipedrive, owned by Ryan or John.
   It never edits or deletes anything that already exists in Pipedrive.
   The Pipedrive key lives only here, as the secret PIPEDRIVE_TOKEN. Setup: see SETUP.md.

   Settings (Worker → Settings → Variables and Secrets):
     FIREBASE_PROJECT_ID  hra-dashboard-d8fa9
     DASHBOARD_ORIGIN     https://hrasystemsadmin.github.io
     ALLOWED_DOMAIN       hunterrecruitment.net
     SUPER_EMAILS         people who may pick the owner (Super J admin)
     OWNER_EMAILS         people who create companies owned by themselves (Ryan, John)
     PIPEDRIVE_TOKEN      (secret) API key of a Pipedrive admin
*/
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "", cors = corsHeaders(env, origin);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      if (req.method !== "POST") throw fail(405, "method", "Not allowed.");
      if (!list(env.DASHBOARD_ORIGIN).includes(origin.toLowerCase())) throw fail(403, "origin", "Only the HRA Dashboard can use this.");
      if (!env.PIPEDRIVE_TOKEN) throw fail(500, "setup", "The Pipedrive key isn't set up in Cloudflare yet.");
      const idToken = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const user = await verifyIdToken(idToken, env);
      if (!user) throw fail(401, "signin", "Please sign in to the dashboard again.");
      const isSuper = list(env.SUPER_EMAILS).includes(user.email), isOwner = list(env.OWNER_EMAILS).includes(user.email);
      if (!isSuper && !isOwner) throw fail(403, "access", "You can't create Pipedrive companies.");
      if (!isSuper && !(await shared(idToken, env))) throw fail(403, "access", "New client company isn't turned on for you yet.");
      const path = new URL(req.url).pathname.replace(/\/+$/, "");
      const body = await req.json().catch(() => ({}));
      if (path === "/check") return json({ ok: true, who: user.email }, 200, cors);
      if (path === "/company") return json(await createCompany(body, user, isSuper, env), 200, cors);
      throw fail(404, "path", "Not found.");
    } catch (e) {
      console.log("error", e?.code || e?.message);
      return json({ error: e?.code || "server", message: e?.publicMessage || "Something went wrong. Please try again." }, e?.status || 500, cors);
    }
  }
};

/* ---------------- Super J admin → "New client company (Pipedrive)": Show lets Ryan / John use it ---------------- */
async function shared(idToken, env) {   // read with their own sign-in, so the database rules apply too
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/staffing_edits/nco_share`, { headers: { Authorization: `Bearer ${idToken}` } });
    if (!r.ok) return false;
    return (await r.json()).fields?.on?.booleanValue === true;
  } catch { return false; }
}

/* ---------------- create the company and its contacts ---------------- */
const clean = (s, max = 500) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
async function createCompany(b, user, isSuper, env) {
  const name = clean(b.name, 200);
  if (name.length < 2) throw fail(400, "name", "Type the company name.");
  // owner: Ryan or John create it for themselves; Super J admin picks one of them
  const users = (await pd(env, "GET", "/users")).data || [];
  const active = users.filter((u) => u.active_flag !== false);
  const ownerEmails = list(env.OWNER_EMAILS);
  let ownerEmail = user.email;
  if (isSuper) { ownerEmail = String(b.ownerEmail || "").toLowerCase(); if (!ownerEmails.includes(ownerEmail)) throw fail(400, "owner", "Pick Ryan or John as the owner."); }
  const owner = active.find((u) => String(u.email || "").toLowerCase() === ownerEmail);
  if (!owner) throw fail(400, "owner", `There's no active Pipedrive user with the email ${ownerEmail}.`);
  // don't make a second copy of a company that's already in Pipedrive
  if (!b.force) {
    const found = ((await pd(env, "GET", `/organizations/search?term=${encodeURIComponent(name)}&fields=name&limit=5`)).data?.items || []).map((x) => x.item).filter(Boolean);
    // whole words only: "HM White" = "HM White Inc", "LB Steel" ⊂ "LB Steel Fabrication", but "Utech" ≠ "Butech Bliss"
    const words = (s) => String(s || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !["inc", "llc", "co", "corp", "corporation", "company", "ltd", "the"].includes(w));
    const a = words(name);
    const same = found.filter((o) => { const b = words(o.name); if (!a.length || !b.length) return false; const [sm, lg] = a.length <= b.length ? [a, b] : [b, a]; return sm.every((w) => lg.includes(w)); });
    if (same.length) return { dupes: same.map((o) => ({ id: o.id, name: o.name, owner: o.owner?.name || "", address: o.address || "" })) };
  }
  const address = [b.address, b.city, [b.state, b.zip].map((x) => clean(x, 20)).filter(Boolean).join(" ")].map((x) => clean(x, 200)).filter(Boolean).join(", ");
  const org = (await pd(env, "POST", "/organizations", { name, owner_id: owner.id, ...(address ? { address } : {}) })).data;
  const people = [];
  for (const c of (Array.isArray(b.contacts) ? b.contacts : []).slice(0, 10)) {
    const pn = clean(c.name, 200); if (!pn) continue;
    const em = clean(c.email, 200), ph = clean(c.phone, 60);
    const p = (await pd(env, "POST", "/persons", { name: pn, org_id: org.id, owner_id: owner.id, ...(em ? { email: [{ value: em, primary: true, label: "work" }] } : {}), ...(ph ? { phone: [{ value: ph, primary: true, label: "work" }] } : {}) })).data;
    people.push({ id: p.id, name: pn, title: clean(c.title, 200), linkedin: clean(c.linkedin, 300) });
  }
  // phone, website, contact titles and notes go into one note pinned to the company
  const lines = [];
  if (b.status) lines.push(`Status: ${clean(b.status, 40)}`);
  if (b.phone) lines.push(`Phone: ${clean(b.phone, 60)}`);
  if (b.website) lines.push(`Website: ${clean(b.website, 300)}`);
  if (b.linkedin) lines.push(`LinkedIn: ${clean(b.linkedin, 300)}`);
  for (const p of people) if (p.title || p.linkedin) lines.push(`${p.name}: ${[p.title, p.linkedin].filter(Boolean).join(" · ")}`);
  if (b.notes) lines.push("", clean(b.notes, 4000));
  lines.push("", `Added from the HRA Dashboard by ${user.email}`);
  await pd(env, "POST", "/notes", { org_id: org.id, content: lines.map((l) => esc(l)).join("<br>"), pinned_to_organization_flag: 1 }).catch(() => null);
  return { ok: true, orgId: org.id, owner: owner.name, ownerEmail, people: people.map((p) => ({ id: p.id, name: p.name })) };
}
async function pd(env, method, path, body) {
  const url = `https://api.pipedrive.com/v1${path}${path.includes("?") ? "&" : "?"}api_token=${encodeURIComponent(env.PIPEDRIVE_TOKEN)}`;
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json", Accept: "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw fail(502, "pipedrive", r.status === 401 ? "Pipedrive didn't accept the key. Check PIPEDRIVE_TOKEN in Cloudflare." : `Pipedrive said: ${clean(d.error || r.status, 200)}`);
  return d;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---------------- helpers ---------------- */
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
function corsHeaders(env, origin) {
  const allowed = (env.DASHBOARD_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  return { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "600", "Vary": "Origin" };
}
function fail(status, code, publicMessage) { const e = new Error(code); e.status = status; e.code = code; e.publicMessage = publicMessage; return e; }
const list = (s) => (s || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
const enc = new TextEncoder(), dec = new TextDecoder();
function b64urlToBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }

/* ---------------- dashboard sign-in (Firebase ID token) ---------------- */
let JWKS = null, JWKS_AT = 0;
async function verifyIdToken(token, env) {
  if (!token || token.split(".").length !== 3) return null;
  try {
    const [h, p, s] = token.split(".");
    const header = JSON.parse(dec.decode(b64urlToBytes(h))), claims = JSON.parse(dec.decode(b64urlToBytes(p)));
    if (header.alg !== "RS256" || !header.kid) return null;
    if (!JWKS || Date.now() - JWKS_AT > 3600e3) { const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"); JWKS = await r.json(); JWKS_AT = Date.now(); }
    const jwk = (JWKS.keys || []).find((k) => k.kid === header.kid); if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(s), enc.encode(`${h}.${p}`)))) return null;
    const now = Math.floor(Date.now() / 1000), proj = env.FIREBASE_PROJECT_ID;
    if (claims.aud !== proj || claims.iss !== `https://securetoken.google.com/${proj}`) return null;
    if (!(claims.exp > now) || claims.iat > now + 60 || !claims.sub || !claims.email) return null;
    const email = String(claims.email).toLowerCase(), domain = (env.ALLOWED_DOMAIN || "").toLowerCase();
    if (domain && !email.endsWith("@" + domain)) return null;
    return { uid: claims.sub, email };
  } catch { return null; }
}
