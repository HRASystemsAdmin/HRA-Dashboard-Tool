/* ==========================================================================
   Staffing desk · suggested leads from federal contract awards (USAspending.gov → Firestore)

   USAspending.gov is the U.S. government's official spending site. Its data is public, and the API is free
   with no account or key. This only READS it: one search per state, nothing is sent anywhere else.

   What it saves (Firestore staffing/awards): new contract awards performed in the chosen states and
   industries, above a minimum amount. Company names and amounts only (no people). The desk shows them
   in Hot tips → "Suggested leads", where Ryan adds one as a hot tip or dismisses it.

   Environment:  FIREBASE_SERVICE_ACCOUNT (the same secret the other syncs use)
   Optional:     AWARDS_STATES  (default "MI,OH")
                 AWARDS_MIN     (default 1000000 = $1M)
                 AWARDS_DAYS    (default 30: awards with activity in the last 30 days)
                 AWARDS_NAICS   (default construction, metal & machinery manufacturing, engineering, warehousing & freight)
                 AWARDS_MAX     (default 25 new suggestions per run)

   Modes:  node awards-sync/sync.mjs             read and save
           node awards-sync/sync.mjs --dry-run   read and print what it found, save nothing
   ========================================================================== */
import crypto from "node:crypto";

const DRY = process.argv.includes("--dry-run");
const BASE = (process.env.AWARDS_API_BASE || "https://api.usaspending.gov/api/v2").replace(/\/$/, "");   // override only for local testing
const STATES = (process.env.AWARDS_STATES || "MI,OH").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
const MIN = Number(process.env.AWARDS_MIN || 1_000_000) || 1_000_000;
const DAYS = Number(process.env.AWARDS_DAYS || 30) || 30;
const MAX_NEW = Number(process.env.AWARDS_MAX || 25) || 25;
// USAspending only accepts industry (NAICS) codes that are 2, 4 or 6 digits long.
const NAICS = (process.env.AWARDS_NAICS || "23,3323,3328,3332,3334,3339,5413,4931,4885").split(",").map((s) => s.trim()).filter((c) => /^(\d{2}|\d{4}|\d{6})$/.test(c));
const NAICS_NAMES = { "23": "Construction", "3323": "Structural metal", "3328": "Metal coating & finishing", "3332": "Industrial machinery", "3334": "HVAC equipment", "3339": "Other machinery", "5413": "Engineering & architecture", "4931": "Warehousing", "4885": "Freight & logistics" };
const KEEP_DAYS = 60, MAX_CALLS = 40;

function fail(msg) { console.error("✖ " + msg); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const day = (d) => d.toISOString().slice(0, 10);
let calls = 0;

async function post(path, body) {
  if (calls >= MAX_CALLS) throw new Error(`Stopped at the safety cap of ${MAX_CALLS} requests.`);
  for (let a = 0; a < 3; a++) {
    calls++;
    const res = await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
    if (res.status === 429 || res.status >= 500) { await sleep(4000 * (a + 1)); continue; }
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
    if (!res.ok) { const e = new Error(`USAspending answered ${res.status}: ${(json?.detail || json?.message || text).toString().slice(0, 200)}`); e.status = res.status; throw e; }
    await sleep(800); return json;
  }
  throw new Error("USAspending is busy right now. Try again later.");
}

// Field names from the official API. The first set asks for a few extras; if the API refuses one, it falls back to the basics.
const FIELDS_FULL = ["Award ID", "Recipient Name", "Award Amount", "Description", "Start Date", "End Date", "Awarding Agency", "Awarding Sub Agency", "generated_internal_id", "NAICS", "Base Obligation Date", "Place of Performance City Code"];
const FIELDS_MIN = ["Award ID", "Recipient Name", "Award Amount", "Description", "Start Date", "End Date", "Awarding Agency", "Awarding Sub Agency", "generated_internal_id"];

async function search(state, start, end) {
  const filters = (naicsFmt) => ({
    award_type_codes: ["A", "B", "C", "D"],                       // contracts only (no grants or loans)
    time_period: [{ start_date: start, end_date: end }],
    place_of_performance_locations: [{ country: "USA", state }],  // where the work happens
    award_amounts: [{ lower_bound: MIN }],
    naics_codes: naicsFmt === "object" ? { require: NAICS } : NAICS
  });
  let lastErr;
  for (const [naicsFmt, fields] of [["object", FIELDS_FULL], ["object", FIELDS_MIN], ["array", FIELDS_MIN]]) {
    try {
      const rows = [];
      for (let page = 1; page <= 3; page++) {
        const r = await post("/search/spending_by_award/", { filters: filters(naicsFmt), fields, sort: "Award Amount", order: "desc", limit: 100, page, subawards: false });
        rows.push(...(r?.results || []));
        if (!r?.page_metadata?.hasNext) break;
      }
      return rows;
    } catch (e) { lastErr = e; if (e.status && e.status < 500) continue; throw e; }
  }
  throw lastErr;
}

let _db = null;
async function firestore() {
  if (_db) return _db;
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT; if (!sa) fail("Set the FIREBASE_SERVICE_ACCOUNT secret.");
  const { initializeApp, cert, getApps } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(sa)) });
  return (_db = getFirestore());
}

const t0 = Date.now();
try {
  const now = new Date(), from = new Date(now.getTime() - DAYS * 864e5);
  console.log(`Looking for contract awards over $${MIN.toLocaleString("en-US")} in ${STATES.join(", ")} (last ${DAYS} days)`);
  if (!NAICS.length) fail("No valid industry codes. Each one must be 2, 4 or 6 digits long.");
  console.log(`Industries: ${NAICS.map((c) => NAICS_NAMES[c] || c).join(", ")}`);
  const found = new Map();
  for (const st of STATES) {
    const rows = await search(st, day(from), day(now));
    let n = 0;
    for (const r of rows) {
      const gid = r.generated_internal_id || r.internal_id || "", aid = r["Award ID"] || "";
      const id = String(gid || aid).replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 120); if (!id || found.has(id)) continue;
      const base = r["Base Obligation Date"] || "", startD = r["Start Date"] || "";
      if (base && base < day(new Date(from.getTime() - 7 * 864e5))) continue;   // an old contract that only got a change: not a new award
      const naics = r.NAICS && typeof r.NAICS === "object" ? r.NAICS : { code: r.naics_code || r.NAICS || "", description: r.naics_description || "" };
      found.set(id, { id, aid, co: String(r["Recipient Name"] || "").trim(), amt: Number(r["Award Amount"]) || 0, desc: String(r.Description || "").trim().slice(0, 300),
        agency: r["Awarding Agency"] || "", sub: r["Awarding Sub Agency"] || "", st, city: r["Place of Performance City Code"] || "",
        start: startD, end: r["End Date"] || "", base, naics: naics.code ? `${naics.code}${naics.description ? " · " + naics.description : ""}` : "",
        url: gid ? `https://www.usaspending.gov/award/${encodeURIComponent(gid)}` : "" });
      n++;
    }
    console.log(`  ${st}: ${rows.length} awards read, ${n} kept`);
  }

  // Keep what was found before (for ${KEEP_DAYS} days) so suggestions don't vanish; add up to MAX_NEW new ones, biggest first.
  const db = DRY ? null : await firestore(); const ref = db?.collection("staffing").doc("awards");
  const old = db ? (await ref.get()).data() : null;
  const keepAfter = day(new Date(now.getTime() - KEEP_DAYS * 864e5));
  const prev = (old?.items || []).filter((x) => (x.seen || "") >= keepAfter);
  const prevIds = new Set(prev.map((x) => x.id));
  const fresh = [...found.values()].filter((x) => x.co && !prevIds.has(x.id)).sort((a, b) => b.amt - a.amt).slice(0, MAX_NEW).map((x) => ({ ...x, seen: day(now) }));
  const items = [...fresh, ...prev].slice(0, 150);
  console.log(`New suggestions: ${fresh.length} · kept from earlier runs: ${prev.length}`);
  if (DRY) { for (const x of fresh.slice(0, 15)) console.log(`  $${Math.round(x.amt).toLocaleString("en-US")} · ${x.co} · ${x.st} · ${x.agency}`); console.log("Preview only: nothing was saved."); }
  else {
    const doc = { items, states: STATES, min: MIN, naics: NAICS.map((c) => NAICS_NAMES[c] || c), savedAt: now.toISOString() };
    const hash = crypto.createHash("sha1").update(JSON.stringify(items)).digest("hex");
    if (old?.hash === hash) { await ref.set({ checkedAt: doc.savedAt }, { merge: true }); console.log("Nothing new since the last run (no data written)."); }
    else { await ref.set({ ...doc, hash, checkedAt: doc.savedAt }); console.log("Saved to the Staffing desk (Hot tips → Suggested leads)."); }
  }
  console.log(`\n──────── Safety report ────────\nUSAspending requests used: ${calls} (cap ${MAX_CALLS})\nTime taken: ${Math.round((Date.now() - t0) / 1000)} s\nThis only reads public data. Nothing is sent or changed anywhere.\n───────────────────────────────`);
} catch (e) { fail(e.message || String(e)); }
