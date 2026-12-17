/* ==========================================================================
   Pipedrive → Firestore sync (READ ONLY) for the Proposal Pro Forma autofill.

   Runs in GitHub Actions (see .github/workflows/pipedrive-sync.yml), the same way
   the Workable sync does. It only READS Pipedrive (GET requests). It never creates,
   changes or deletes anything in Pipedrive.

   What it reads: open and won deals, with their organization, contact person, owner,
   stage, and these fields (matched by name, on the deal or its organization):
     Type of Service · Contract Type · Business Type · Client Folder · Company Name for Contract
     Contract Start Date · Invoice Months / Minimum Months · Assigned Sales Rep
     Assigned HRA Recruiting Manager · Company Code

   Where it writes: Firestore "pipedrive/meta" and "pipedrive/part_0", "part_1"… (about 800 deals
   per document). A part is only written when something in it changed, to save free-tier writes.

   Environment (GitHub repository secrets):
     PIPEDRIVE_API_TOKEN        the personal API token (Aaron's account)
     PIPEDRIVE_DOMAIN           optional: the company name in the Pipedrive address (read from the account if missing)
     FIREBASE_SERVICE_ACCOUNT   the service-account JSON from Firebase (already set for Workable)

   Modes:
     node pipedrive-sync/sync.mjs             read Pipedrive and save to Firestore
     node pipedrive-sync/sync.mjs --inspect   list which fields were found (no deal data)
     node pipedrive-sync/sync.mjs --dry-run   read everything and print counts, save nothing
   ========================================================================== */

import crypto from "node:crypto";

const INSPECT = process.argv.includes("--inspect");
const DRY = process.argv.includes("--dry-run");
const TOKEN = (process.env.PIPEDRIVE_API_TOKEN || "").trim();
let DOMAIN = (process.env.PIPEDRIVE_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\.pipedrive\.com.*$/, "").replace(/\/.*$/, "");
const MAX_CALLS = Number(process.env.PIPEDRIVE_MAX_REQUESTS || 300) || 300;
// Without PIPEDRIVE_DOMAIN, the general Pipedrive address is used and the company address is read from the token's account.
const BASE = (process.env.PIPEDRIVE_API_BASE || (DOMAIN ? `https://${DOMAIN}.pipedrive.com/api/v1` : "https://api.pipedrive.com/v1")).replace(/\/$/, "");   // override only for local testing
const PART_SIZE = 800;

function fail(msg) { console.error("✖ " + msg); process.exit(1); }
if (!TOKEN) fail("Add the PIPEDRIVE_API_TOKEN secret.");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/* ---------- Pipedrive API: GET only, polite pace ---------- */
let calls = 0, slowDowns = 0;
async function get(path, params = {}) {
  if (calls >= MAX_CALLS) throw new Error(`Stopped at the safety cap of ${MAX_CALLS} requests.`);
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("api_token", TOKEN);   // never printed
  for (let attempt = 0; attempt < 4; attempt++) {
    calls++;
    const res = await fetch(url, { method: "GET", headers: { Accept: "application/json" } });
    if (res.status === 429) { slowDowns++; await sleep(2000 * (attempt + 1)); continue; }
    if (res.status === 401) fail("Pipedrive said the token is not valid (401). Check PIPEDRIVE_API_TOKEN.");
    if (res.status === 404 && path === "/users/me") fail("Pipedrive address not found. Check PIPEDRIVE_DOMAIN (or delete that secret).");
    if (!res.ok) throw new Error(`Pipedrive ${path} answered ${res.status}`);
    const body = await res.json();
    await sleep(350);   // about 3 requests a second, far under Pipedrive's limits
    return body;
  }
  throw new Error(`Pipedrive kept asking to slow down on ${path}`);
}
async function getAll(path, params = {}) {
  const out = []; let start = 0;
  for (;;) {
    const b = await get(path, { ...params, start, limit: 500 });
    out.push(...(b.data || []));
    const pg = b.additional_data?.pagination;
    if (!pg?.more_items_in_collection) break;
    start = pg.next_start;
  }
  return out;
}

/* ---------- Fields we want, matched by their name in Pipedrive ---------- */
const WANT = {
  svc: ["Type of Service"],
  ctype: ["Contract Type"],
  biz: ["Business Type", "Type of Business"],
  folder: ["Client Folder"],
  company: ["Company Name for Contract"],
  start: ["Contract Start Date"],
  minM: ["Invoice Months / Minimum Months Required (Monthly Contract)", "Invoice Months", "Minimum Months"],
  sales: ["Assigned Sales Rep"],
  am: ["Assigned HRA Recruiting Manager"],
  code: ["Company Code"]
};
function pickFields(defs) {
  const found = {};
  for (const [k, names] of Object.entries(WANT)) {
    const wanted = names.map(norm);
    const d = defs.find((f) => wanted.includes(norm(f.name))) || defs.find((f) => wanted.some((w) => norm(f.name).startsWith(w)));
    if (d) found[k] = d;
  }
  return found;
}
function readValue(def, raw, users) {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "object") return raw.name || raw.value || "";
  const opts = def.options || [];
  if (def.field_type === "enum" && opts.length) return opts.find((o) => String(o.id) === String(raw))?.label || String(raw);
  if (def.field_type === "set" && opts.length) return String(raw).split(",").map((id) => opts.find((o) => String(o.id) === id.trim())?.label || id).join(", ");
  if (def.field_type === "user") return users.get(Number(raw)) || String(raw);
  return String(raw);
}

/* ---------- Firestore ---------- */
let _db = null;
async function firestore() {
  if (_db) return _db;
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!sa) fail("Set the FIREBASE_SERVICE_ACCOUNT secret.");
  const { initializeApp, cert, getApps } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(sa)) });
  _db = getFirestore();
  return _db;
}

/* ---------- run ---------- */
const t0 = Date.now();
try {
  const me = await get("/users/me");   // checks the token; also tells us the company address
  if (!DOMAIN) DOMAIN = String(me.data?.company_domain || "").trim();
  if (!DOMAIN) console.log("Note: couldn't read the company address, so deal links will be missing. Add the PIPEDRIVE_DOMAIN secret to fix that.");
  const [dealDefs, orgDefs, usersRaw, stages, pipes] = await Promise.all([getAll("/dealFields"), getAll("/organizationFields"), getAll("/users"), getAll("/stages"), getAll("/pipelines")]);
  const users = new Map(usersRaw.map((u) => [Number(u.id), u.name]));
  const stageName = new Map(stages.map((s) => [Number(s.id), s.name]));
  const pipeName = new Map(pipes.map((p) => [Number(p.id), p.name]));
  const onDeal = pickFields(dealDefs), onOrg = pickFields(orgDefs);
  const fromOrg = Object.keys(WANT).filter((k) => !onDeal[k] && onOrg[k]);
  const missing = Object.keys(WANT).filter((k) => !onDeal[k] && !onOrg[k]);

  console.log("Fields found in Pipedrive:");
  for (const [k, names] of Object.entries(WANT)) console.log(`  ${names[0]}: ${onDeal[k] ? "deal field" : onOrg[k] ? "organization field" : "NOT FOUND"}`);
  if (INSPECT) {
    console.log(`\n${dealDefs.length} deal fields, ${orgDefs.length} organization fields, ${pipes.length} pipelines, ${users.size} users.`);
    console.log(`Requests used: ${calls}. Nothing was saved.`);
    process.exit(0);
  }

  const deals = [...await getAll("/deals", { status: "open" }), ...await getAll("/deals", { status: "won" })];
  let orgs = new Map();
  orgs = new Map((await getAll("/organizations")).map((o) => [Number(o.id), o]));   // always read: the Staffing desk needs Ryan's and John's companies, even with no deal

  const rows = deals.map((d) => {
    const orgId = Number(d.org_id?.value || d.org_id || 0) || 0;
    const org = orgs.get(orgId) || {};
    const f = {};
    for (const k of Object.keys(WANT)) {
      if (onDeal[k]) f[k] = readValue(onDeal[k], d[onDeal[k].key], users);
      else if (onOrg[k]) f[k] = readValue(onOrg[k], org[onOrg[k].key], users);
    }
    const p = d.person_id || {};
    const email = Array.isArray(p.email) ? (p.email.find((e) => e.primary) || p.email[0])?.value || "" : "";
    const phone = Array.isArray(p.phone) ? (p.phone.find((e) => e.primary) || p.phone[0])?.value || "" : "";
    return {
      id: Number(d.id), t: d.title || "", org: d.org_id?.name || d.org_name || "", orgId,
      person: p.name || d.person_name || "", email, phone,
      owner: d.user_id?.name || d.owner_name || users.get(Number(d.user_id)) || "",
      stage: stageName.get(Number(d.stage_id)) || "", pipe: pipeName.get(Number(d.pipeline_id)) || "",
      status: d.status || "", value: Number(d.value) || 0, cur: d.currency || "",
      upd: String(d.update_time || "").slice(0, 10), f
    };
  }).sort((a, b) => b.upd.localeCompare(a.upd) || b.id - a.id);

  const parts = [];
  for (let i = 0; i < rows.length; i += PART_SIZE) parts.push(rows.slice(i, i + PART_SIZE));
  console.log(`\nDeals read: ${rows.length} (${deals.filter((d) => d.status === "open").length} open, ${deals.filter((d) => d.status === "won").length} won) in ${parts.length} part(s).`);

  // Staffing desk: only Ryan's and John's clients, so they never see the RPO deals.
  // A company counts when its owner (or Assigned Sales Rep) is Ryan or John, even with no deal yet.
  // A deal counts when its owner, its Assigned Sales Rep, or its company's owner is Ryan or John.
  const staff = (process.env.STAFFING_SALES || "Ryan Szymanski,John Shea").split(",").map((n) => n.trim().toLowerCase().split(/\s+/)).filter((w) => w[0]);
  const isStaff = (name) => {   // loose: "Ryan Szymanski", "Ryan S.", "Szymanski", "ryan" all count
    const w = String(name || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
    if (!w.length) return false;
    return staff.some((s) => { const last = s[s.length - 1]; return (s.length > 1 && w.includes(last)) || (w[0] === s[0] && (w.length === 1 || (s.length > 1 && last.startsWith(w[1])))); });
  };
  const ownerName = (o) => o?.owner_id?.name || o?.owner_name || users.get(Number(o?.owner_id?.value ?? o?.owner_id)) || "";
  const salesOf = (o) => (onOrg.sales ? readValue(onOrg.sales, o[onOrg.sales.key], users) : "");
  const staffOrgs = [...orgs.values()].filter((o) => isStaff(ownerName(o)) || isStaff(salesOf(o))).map((o) => ({
    id: Number(o.id), name: o.name || "", owner: ownerName(o), sales: salesOf(o),
    city: o.address_locality || "", state: o.address_admin_area_level_1 || "", addr: o.address || o.address_formatted_address || "",
    upd: String(o.update_time || o.add_time || "").slice(0, 10)
  })).sort((a, b) => a.name.localeCompare(b.name));
  // their contacts (people at each of Ryan's and John's companies), so the desk shows who to call
  for (const o of staffOrgs.slice(0, 60)) {
    try {
      const ppl = await getAll(`/organizations/${o.id}/persons`);
      const pick = (arr) => (Array.isArray(arr) ? (arr.find((e) => e.primary) || arr[0])?.value || "" : "");
      o.people = ppl.slice(0, 25).map((pp) => ({ name: pp.name || "", title: pp.job_title || "", email: pick(pp.email), phone: pick(pp.phone) })).filter((pp) => pp.name);
    } catch (e) { o.people = []; console.log(`  Couldn't read contacts for ${o.name}: ${e.message}`); }
  }
  const staffOrgIds = new Set(staffOrgs.map((o) => o.id));
  const staffRows = rows.filter((r) => isStaff(r.f?.sales) || isStaff(r.owner) || staffOrgIds.has(r.orgId));
  const sawSales = {}; for (const o of orgs.values()) { const n = ownerName(o) || "(no owner)"; sawSales[n] = (sawSales[n] || 0) + 1; }
  console.log(`Company owners seen in Pipedrive: ${Object.entries(sawSales).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, c]) => `${n} (${c})`).join(", ")}`);
  console.log(`Staffing desk companies: ${staffOrgs.length}${staffOrgs.length ? " (" + staffOrgs.map((o) => o.name).join(", ") + ")" : ""}`);
  for (const o of staffOrgs) { const ds = staffRows.filter((r) => r.orgId === o.id); console.log(`  ${o.name}: owner "${o.owner || "none"}", sales rep "${o.sales || "none"}", deals: ${ds.length ? ds.map((r) => r.status).join(", ") : "none"}, contacts: ${(o.people || []).length}`); }
  if (DRY) {
    console.log("Preview only: nothing was saved.");
  } else {
    const db = await firestore();
    const metaRef = db.collection("pipedrive").doc("meta");
    const old = (await metaRef.get()).data() || {};
    const oldHashes = old.hashes || {};
    const hashes = {}; let written = 0, same = 0;
    for (let i = 0; i < parts.length; i++) {
      const h = crypto.createHash("sha1").update(JSON.stringify(parts[i])).digest("hex");
      hashes["part_" + i] = h;
      if (oldHashes["part_" + i] === h) { same++; continue; }
      await db.collection("pipedrive").doc("part_" + i).set({ deals: parts[i], savedAt: new Date().toISOString() });
      written++;
    }
    for (const k of Object.keys(oldHashes)) if (!hashes[k]) await db.collection("pipedrive").doc(k).delete();   // fewer parts than last time
    const sHash = crypto.createHash("sha1").update(JSON.stringify([staffRows, staffOrgs])).digest("hex");
    if (old.staffHash !== sHash) { await db.collection("staffing").doc("pipedrive").set({ deals: staffRows, orgs: staffOrgs, domain: DOMAIN, savedAt: new Date().toISOString() }); console.log(`Staffing desk: ${staffOrgs.length} companies, ${staffRows.length} deals for Ryan and John (saved).`); }
    else console.log(`Staffing desk: ${staffOrgs.length} companies, ${staffRows.length} deals for Ryan and John (unchanged).`);
    await metaRef.set({ staffHash: sHash, domain: DOMAIN, count: rows.length, parts: parts.length, hashes, lastRun: new Date().toISOString(), missing, requestedBy: process.env.GITHUB_EVENT_NAME === "workflow_dispatch" ? "manual run" : "schedule" });
    console.log(`Saved: ${written} part(s) changed, ${same} unchanged (skipped, no writes).`);
  }
  console.log(`\n──────── Safety report ────────\nPipedrive requests used: ${calls} (cap ${MAX_CALLS})\nSlow-down answers from Pipedrive: ${slowDowns}\nTime taken: ${Math.round((Date.now() - t0) / 1000)} s\nChanges made in Pipedrive: none (this sync only reads)\n${missing.length ? `Fields not found: ${missing.map((k) => WANT[k][0]).join(", ")}\n` : ""}───────────────────────────────`);
} catch (e) {
  fail(e.message || String(e));
}
