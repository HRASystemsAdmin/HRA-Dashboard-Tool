/* ==========================================================================
   Staffing desk · Workable → Firestore (READ ONLY)

   Reads the jobs in the "Staffing Services" department of the main Workable account (Ryan's and John's
   departments inside it), with their candidates, and saves them for the Staffing desk:
     Firestore staffing/workable  (+ staffing/workable_p2… only if it ever gets big)

   It only reads Workable (GET requests). Nothing is created or changed in Workable.
   Candidate names, emails and phones are saved in Firestore only (never in GitHub or the logs).

   Environment (GitHub repository secrets, the same ones the Workable sync uses):
     WORKABLE_SUBDOMAIN, WORKABLE_TOKEN, FIREBASE_SERVICE_ACCOUNT
   Optional: STAFFING_DEPARTMENT (default "Staffing Services"), WORKABLE_MAX_REQUESTS (default 250)

   Modes:  node staffing-sync/sync.mjs            read and save
           node staffing-sync/sync.mjs --dry-run  read and print counts only (no names)
   ========================================================================== */
import crypto from "node:crypto";

const DRY = process.argv.includes("--dry-run");
const SUB = (process.env.WORKABLE_SUBDOMAIN || "").trim();
const TOKEN = (process.env.WORKABLE_TOKEN || "").trim();
const BASE = (process.env.WORKABLE_API_BASE || `https://${SUB}.workable.com/spi/v3`).replace(/\/$/, "");   // override only for local testing
const DEPT = (process.env.STAFFING_DEPARTMENT || "Staffing Services").trim();
const MAX_CALLS = Number(process.env.WORKABLE_MAX_REQUESTS || 250) || 250;
const PACE = Number(process.env.WORKABLE_PACE_MS || 1500);   // about 7 requests every 10 s; Workable allows 10
const CLOSED_DAYS = 180;                                       // closed jobs stay on the desk this long

function fail(msg) { console.error("✖ " + msg); process.exit(1); }
if (!TOKEN || (!SUB && !process.env.WORKABLE_API_BASE)) fail("Add the WORKABLE_TOKEN and WORKABLE_SUBDOMAIN secrets.");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/* Ryan's stage names → what the Staffing desk shows. Older/other names are kept so nothing gets lost. */
const KINDS = {
  sourcing: ["Sourced", "Applied", "Email", "Left Message", "Initial Contact Made"],
  screen: ["Pre-Qualification", "Phone Screen", "Phone Screen Completed", "Qualification"],
  submitted: ["Submittal", "Submital", "Job-Qualified", "Submitted to Client", "Submitted to Hiring Manager", "Submitted", "Client Feedback"],
  interview: ["First Interview", "Second Interview", "Virtual Interview", "On-site Interview", "Interview", "Interview Prep", "Post Interview Follow-up"],
  offer: ["Confirmation", "Offer Extended", "Offer Accepted", "Offer", "Offer Countered"],
  placed: ["Start", "Assigned - Started", "Confirmation - Offer Accepted", "Hired"]
};
const KIND_OF = new Map(Object.entries(KINDS).flatMap(([k, names]) => names.map((n) => [key(n), k])));
const RANK = { sourcing: 0, screen: 1, submitted: 2, interview: 3, offer: 4, placed: 5 };
const kindOf = (stage) => KIND_OF.get(key(stage)) || "";

let calls = 0, slow = 0;
async function api(pathOrUrl) {
  if (calls >= MAX_CALLS) throw new Error(`Stopped at the safety cap of ${MAX_CALLS} requests. Run again to finish.`);
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : BASE + pathOrUrl;
  for (let a = 0; a < 4; a++) {
    calls++;
    const res = await fetch(url, { method: "GET", headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/json" } });
    if (res.status === 429) { slow++; await sleep(10000 * (a + 1)); continue; }
    if (res.status === 401) fail("Workable said the token is not valid (401).");
    if (!res.ok) throw new Error(`Workable ${new URL(url).pathname} answered ${res.status}`);
    const body = await res.json(); await sleep(PACE); return body;
  }
  throw new Error("Workable kept asking to slow down. Try again later.");
}
async function all(path, listKey, maxPages = 20) {
  const out = []; let next = path;
  for (let i = 0; next && i < maxPages; i++) { const b = await api(next); out.push(...(b[listKey] || [])); next = b.paging?.next || null; }
  return out;
}
const hierarchy = (j) => (Array.isArray(j.department_hierarchy) ? j.department_hierarchy.map((d) => d.name || "") : []).concat(typeof j.department === "string" ? [j.department] : j.department?.name ? [j.department.name] : []);
// Departments inside Staffing Services (filled from Workable's department list; Ryan's and John's names as a backup).
const SUBS = new Set((process.env.STAFFING_SUBDEPARTMENTS || "Ryan Szymanski,John Shea").split(",").map(key).filter(Boolean));
const isStaffing = (j) => hierarchy(j).some((n) => key(n) === key(DEPT) || SUBS.has(key(n)));
// Path from Staffing Services down to the job's department: [Staffing Services, Ryan Szymanski, <client department>]
const TREE = { byName: new Map(), byId: new Map() };
function pathOf(j) {
  const leaf = (Array.isArray(j.department_hierarchy) && j.department_hierarchy.length ? j.department_hierarchy.at(-1).name : typeof j.department === "string" ? j.department : j.department?.name) || "";
  const d = TREE.byName.get(key(leaf));
  if (d) { const out = []; for (let x = d, i = 0; x && i < 8; x = TREE.byId.get(x.parent_id), i++) out.unshift(x.name); const k = out.findIndex((n) => key(n) === key(DEPT)); if (k >= 0) return out.slice(k); }
  const h = hierarchy(j).filter(Boolean); const k = h.findIndex((n) => key(n) === key(DEPT)); return k >= 0 ? h.slice(k) : [DEPT, ...h.filter((n) => key(n) !== key(DEPT))];
}
const OWNERS = new Set((process.env.STAFFING_SUBDEPARTMENTS || "Ryan Szymanski,John Shea").split(",").map(key).filter(Boolean));
const cleanPath = (j) => pathOf(j).filter((n, i, a) => n && (i === 0 || key(n) !== key(a[i - 1])) && a.findIndex((x) => key(x) === key(n)) === i);   // no repeated names
const ownerOf = (j) => cleanPath(j)[1] || "";
const clientOf = (j) => { const c = cleanPath(j)[2] || ""; return c && !OWNERS.has(key(c)) && key(c) !== key(DEPT) ? c : ""; };
const loc = (j) => j.location?.location_str || [j.location?.city, j.location?.region_code || j.location?.region].filter(Boolean).join(", ") || (j.location?.telecommuting ? "Remote" : "");
const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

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
  try {   // every department inside Staffing Services, at any depth
    const raw = await api("/departments"); const deps = Array.isArray(raw) ? raw : raw.departments || [];
    const root = deps.find((d) => key(d.name) === key(DEPT));
    if (root) { let added = true; const ids = new Set([root.id]); while (added) { added = false; for (const d of deps) if (!ids.has(d.id) && ids.has(d.parent_id)) { ids.add(d.id); SUBS.add(key(d.name)); added = true; } }
      for (const d of deps) if (ids.has(d.id)) { TREE.byId.set(d.id, d); TREE.byName.set(key(d.name), d); } }
    console.log(`Departments inside "${DEPT}": ${root ? SUBS.size : "not found, using Ryan's and John's names"}.`);
  } catch (e) { console.log(`Couldn't read Workable's department list (${e.message}); using Ryan's and John's names.`); }
  const jobs = [];
  for (const st of ["published", "draft", "closed"]) jobs.push(...await all(`/jobs?state=${st}&limit=100`, "jobs", 30));
  const seen = new Set();
  const cutoff = Date.now() - CLOSED_DAYS * 864e5;
  const staff = jobs.filter((j) => j.shortcode && !seen.has(j.shortcode) && seen.add(j.shortcode) && isStaffing(j))
    .filter((j) => j.state !== "closed" || new Date(j.closed_at || j.updated_at || j.created_at || 0).getTime() > cutoff);
  console.log(`Jobs in Workable: ${seen.size}. In "${DEPT}": ${staff.length}.`);

  const out = [];
  const linkStats = { found: 0, missing: 0 };
  let candCount = 0, histories = 0;
  for (const j of staff) {
    const cands = await all(`/candidates?shortcode=${encodeURIComponent(j.shortcode)}&limit=100`, "candidates", 10);
    const list = [];
    for (const c of cands) {
      const stage = c.stage || c.stage_name || ""; const k = kindOf(stage);
      const e = { id: String(c.id), n: c.name || [c.firstname, c.lastname].filter(Boolean).join(" "), em: c.email || "", ph: c.phone || "", st: stage, k,
        dq: Boolean(c.disqualified), r: strip(c.disqualification_reason).slice(0, 160), c: c.created_at || "", u: c.updated_at || "", h: c.hired_at || "", l: c.profile_url || "", src: c.sourced ? "Sourced" : "Applied" };
      if (RANK[k] >= RANK.submitted) {   // when they reached each step, and who moved them (only for submitted and beyond)
        const acts = await all(`/candidates/${c.id}/activities?limit=100`, "activities", 3); histories++;
        const moves = acts.filter((a) => a.stage_name).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
        const first = (kind) => moves.find((m) => RANK[kindOf(m.stage_name)] >= RANK[kind]);
        const sub = first("submitted"), iv = first("interview"), of = first("offer"), pl = first("placed");
        e.sub = sub?.created_at || ""; e.by = sub?.member?.name || ""; e.iv = iv?.created_at || ""; e.of = of?.created_at || ""; e.pl = pl?.created_at || "";
        const cm = acts.filter((a) => String(a.action || "").toLowerCase() === "comment" && a.body).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
        if (cm) e.note = { b: strip(cm.body).slice(0, 240), at: cm.created_at || "", m: cm.member?.name || "" };
      }
      list.push(e); candCount++;
    }
    // The job's page inside Workable (works for internal jobs too). The public careers link only works for published jobs.
    const back = SUB ? `https://${SUB}.workable.com/backend` : "";
    const num = (u) => String(u || "").match(/\/jobs\/(\d{5,})/)?.[1] || "";
    const wid = (/^\d{5,}$/.test(String(j.id || "")) ? String(j.id) : "") || num(j.url) || num(j.application_url) || num(j.shortlink) || list.map((x) => num(x.l)).find(Boolean) || "";
    const wurl = back && wid ? `${back}/jobs/${wid}/browser/applied` : "";
    linkStats[wid ? "found" : "missing"]++;
    out.push({ sc: j.shortcode, code: j.code || "", title: j.title || "", owner: ownerOf(j), client: clientOf(j), state: j.state || "", type: j.employment_type || "", loc: loc(j),
      region: j.location?.region_code || "", url: j.url || "", wurl, wid, created: j.created_at || "", closed: j.closed_at || "", cands: list });
  }
  console.log(`Candidates read: ${candCount} (${histories} with their step dates).`);
  console.log(`Workable job page links: ${linkStats.found} found, ${linkStats.missing} not found${linkStats.missing ? " (paste them once in the job card on the desk)" : ""}.`);

  if (DRY && process.env.STAFFING_DUMP === "1") console.log(JSON.stringify(out, null, 1));   // local testing only (prints names)
  if (DRY) console.log("Preview only: nothing was saved.");
  else {
    const db = await firestore(); const ref = db.collection("staffing").doc("workable");
    const doc = { jobs: out, dept: DEPT, savedAt: new Date().toISOString() };
    const hash = crypto.createHash("sha1").update(JSON.stringify(out)).digest("hex");
    const old = (await ref.get()).data();
    if (old?.hash === hash) { await ref.set({ checkedAt: doc.savedAt }, { merge: true }); console.log("Nothing changed since the last run (no data written)."); }
    else if (Buffer.byteLength(JSON.stringify(doc)) > 900_000) fail("The staffing data is too big for one record. Tell Juan (it needs to be split).");
    else { await ref.set({ ...doc, hash, checkedAt: doc.savedAt }); console.log("Saved to the Staffing desk."); }
  }
  console.log(`\n──────── Safety report ────────\nWorkable requests used: ${calls} (cap ${MAX_CALLS})\nSlow-down answers: ${slow}\nTime taken: ${Math.round((Date.now() - t0) / 1000)} s\nChanges made in Workable: none (read only)\n───────────────────────────────`);
} catch (e) { fail(e.message || String(e)); }
