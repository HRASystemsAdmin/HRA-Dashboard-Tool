/* ==========================================================================
   Request Center · app logic
   Data layer: Firebase (Auth + Firestore) when configured, otherwise a demo
   store in localStorage so the page can be previewed right away.
   ========================================================================== */

const CFG = window.HRA_CONFIG;
const DEMO = !CFG.firebase || !CFG.firebase.apiKey;
const lower = (s) => String(s || "").trim().toLowerCase();
const ADMINS = (CFG.admins || []).map(lower);
const MEMBERS = (CFG.members || []).map(lower);
const SUPERS = (CFG.superAdmins || []).map(lower);
const OWNERS = (CFG.superJAdmins || []).map(lower);   // "Super J admin": above super admin; can hide things from other super admins

const STATUS = {
  open:        { label: "Submitted",   n: 0, color: "var(--s-open)" },
  in_progress: { label: "In progress", n: 1, color: "var(--s-progress)" },
  completed:   { label: "Completed",   n: 2, color: "var(--s-done)" }
};

const ICONS = {
  userminus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="8" r="3.5"/><path d="M3 20a6.5 6.5 0 0 1 13 0M16 11h6"/></svg>',
  bot:    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="11" rx="3.5"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16h5"/><circle cx="12" cy="3.5" r="1"/><path d="M2 12v3M22 12v3"/></svg>',
  coins:  '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="7" rx="6" ry="2.6"/><path d="M3 7v4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7"/><path d="M3 11v4c0 1.4 2.7 2.6 6 2.6 1 0 2-.1 2.8-.3"/><circle cx="17" cy="16" r="4.5"/><path d="M17 14v4M15.5 16h3"/></svg>',
  ledger: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M12 6.5v5M10.3 7.8c0-.7.8-1.2 1.7-1.2s1.7.4 1.7 1.1c0 1.6-3.4.9-3.4 2.4 0 .7.8 1.2 1.7 1.2s1.7-.5 1.7-1.2"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/><path d="M15 3.5a6 6 0 0 1 5.5 5.5"/><path d="M15 7a2.5 2.5 0 0 1 2 2"/></svg>',
  queue: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M4 12h10M4 18h7"/><circle cx="18" cy="6" r="1.4"/><circle cx="18" cy="12" r="1.4"/><path d="M18 16v5M15.5 18.5h5"/></svg>',
  userplus: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 12.5-4.3"/><path d="M19 14v6M16 17h6"/></svg>',
  spark: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M12 8.5l1.2 2.3 2.3 1.2-2.3 1.2L12 15.5l-1.2-2.3L8.5 12l2.3-1.2z"/></svg>',
  plus:  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/></svg>',
  clip:  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2L9.8 17.5a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg>',
  upload: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/></svg>',
  mail:  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>',
  x:     '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  user:  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toDate = (v) => (v && typeof v.toDate === "function") ? v.toDate() : (v ? new Date(v) : new Date());
const ref = (id) => "HRA-" + String(id).slice(0, 6).toUpperCase();
const nameFromEmail = (e) => lower(e).split("@")[0].split(/[._-]/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(" ") || "Colleague";
const initials = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function ago(v) {
  const d = toDate(v), s = (Date.now() - d.getTime()) / 1000;
  if (s < 45) return "just now";
  if (s < 3600) return Math.round(s / 60) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  if (s < 86400 * 6) return Math.round(s / 86400) + " d ago";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}
const fullDate = (v) => toDate(v).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function toast(msg, color, action) {
  const el = document.createElement("div");
  el.className = "toast";
  if (color) el.style.setProperty("--tc", color);
  el.innerHTML = `<i></i><span>${esc(msg)}</span>${action ? `<button type="button" class="toast-action">${esc(action.label)}</button>` : ""}`;
  const close = () => { el.classList.add("is-leaving"); setTimeout(() => el.remove(), 380); };
  if (action) $(".toast-action", el).addEventListener("click", () => { action.fn(); close(); });
  $("#toasts").appendChild(el);
  setTimeout(close, action ? 6000 : 3600);
}

/* --------------------------------------------------------------------------
   Data stores
   -------------------------------------------------------------------------- */
const bcListeners = new Set(), logListeners = new Set(), trListeners = new Set(), profListeners = new Set(), setListeners = new Set();
function createDemoStore() {
  const KEY = "hra_demo_tickets_v3", UKEY = "hra_demo_user_v2", FKEY = "hra_demo_files_v1";
  const loadFiles = () => { try { return JSON.parse(localStorage.getItem(FKEY)) || {}; } catch { return {}; } };
  const listeners = new Set();
  let onUser = () => {};
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} emit(); };
  const emit = () => listeners.forEach((fn) => fn());
  addEventListener("storage", (e) => { if (e.key === KEY) emit(); });

  const people = {
    member: { uid: "demo-member", email: MEMBERS[0] || "employee@demo.local", name: "Jen Omohundro", role: "member" },
    admin:  { uid: "demo-admin",  email: ADMINS[0]  || "admin@demo.local",    name: "Juan Rochin",  role: "admin" }
  };

  if (!localStorage.getItem(KEY)) {
    const now = Date.now(), m = people.member, a = people.admin;
    const by = { uid: m.uid, email: m.email, name: m.name };
    save([
      { id: "a1f3c9e2", type: "phone_queue", title: "Add Priya Shah to phone queues", status: "in_progress",
        fields: { members: "Priya Shah", emails: "priya.shah@company.com", permissions: ["Access", "Download"], notes: "Recruiting queue, starts Monday." },
        createdBy: by, assignee: { name: a.name, email: a.email }, createdAt: now - 86400e3 * 1.2, updatedAt: now - 3600e3 * 5,
        history: [{ status: "open", at: new Date(now - 86400e3 * 1.2).toISOString(), by: m.name }, { status: "in_progress", at: new Date(now - 3600e3 * 5).toISOString(), by: a.name, note: "Setting this up now." }] },
      { id: "b7d20e41", type: "general", title: "Laptop can't connect to the office printer", status: "open",
        fields: { subject: "Laptop can't connect to the office printer", description: "It shows offline since yesterday. Restarted twice.", priority: "Soon" },
        createdBy: by, assignee: null, createdAt: now - 3600e3 * 3, updatedAt: now - 3600e3 * 3,
        history: [{ status: "open", at: new Date(now - 3600e3 * 3).toISOString(), by: m.name }] },
      { id: "c0e88a5b", type: "general", title: "Update my email signature", status: "completed",
        fields: { subject: "Update my email signature", description: "New title: Senior Recruiter.", priority: "Normal" },
        createdBy: by, assignee: { name: a.name, email: a.email }, createdAt: now - 86400e3 * 4, updatedAt: now - 86400e3 * 3,
        history: [{ status: "open", at: new Date(now - 86400e3 * 4).toISOString(), by: m.name }, { status: "in_progress", at: new Date(now - 86400e3 * 3.5).toISOString(), by: a.name }, { status: "completed", at: new Date(now - 86400e3 * 3).toISOString(), by: a.name, note: "Done. Restart Outlook to see it." }] }
    ]);
  }

  return {
    demo: true,
    init(cb) {
      onUser = cb;
      let u = null; try { u = JSON.parse(localStorage.getItem(UKEY)); } catch {}
      setTimeout(() => onUser(u), 300);
    },
    async signIn() { throw { code: "demo" }; },
    signInAs(role) { const u = people[role]; localStorage.setItem(UKEY, JSON.stringify(u)); onUser(u); },
    async signOut() { localStorage.removeItem(UKEY); onUser(null); },
    async reset() { throw { code: "demo" }; },
    async create(t) {
      const id = Math.random().toString(36).slice(2, 10);
      const now = Date.now();
      save([{ ...t, id, createdAt: now, updatedAt: now }, ...load()]);
      return id;
    },
    watch(scope, user, cb) {
      const fn = () => cb(scope === "all" ? load() : load().filter((t) => t.createdBy?.uid === user.uid));
      listeners.add(fn); fn();
      return () => listeners.delete(fn);
    },
    async update(id, patch, entry) {
      save(load().map((t) => t.id === id ? { ...t, ...patch, updatedAt: Date.now(), history: [...(t.history || []), entry] } : t));
    },
    async addComment(id, c) { save(load().map((t) => t.id === id ? { ...t, comments: [...(t.comments || []), c], updatedAt: Date.now() } : t)); },
    async putChunk(ticketId, chunkId, data) {
      const files = loadFiles();
      files[ticketId + "/" + chunkId] = data;
      try { localStorage.setItem(FKEY, JSON.stringify(files)); }
      catch { throw { code: "demo-quota" }; }
    },
    async getChunk(ticketId, chunkId) {
      const d = loadFiles()[ticketId + "/" + chunkId];
      if (d == null) throw { code: "not-found" };
      return d;
    },
    async setEmailStatus(id, emailStatus) {
      save(load().map((t) => t.id === id ? { ...t, emailStatus } : t));
    },
    async getPrefs(uid) { try { return JSON.parse(localStorage.getItem("hra_prefs_" + uid)) || {}; } catch { return {}; } },
    // Candidate tech checks (demo)
    watchTech(cb) {
      if (!localStorage.getItem("hra_demo_tech")) {
        const mk = (n, e, p, down, up, ping, os, w, cb2, cpu, ram, res, band, days, loc) => ({ id: "t" + Math.random().toString(36).slice(2, 8), v: 1, name: n, email: e, position: p, down, up, ping, jitter: 4, loc, colo: "", os, win11: w, chromebook: cb2, browser: "Chrome", cores: 8, mem: 8, cpu, ram, band, result: res, ua: "", shot: "demo", createdAt: new Date(Date.now() - days * 86400e3).toISOString() });
        localStorage.setItem("hra_demo_tech", JSON.stringify([
          mk("Maria Fernanda Ruiz", "mf.ruiz@gmail.com", "Recruiter", 92.4, 41.2, 18, "Windows 11", "yes", false, "i5-14", "16", "pass", "Excellent", 0.2, "MX"),
          mk("Kevin Otieno", "kotieno@outlook.com", "Sourcer · Holly", 18.7, 6.3, 64, "Windows 11", "yes", false, "i7-14", "16", "fail", "Below minimum", 1, "KE"),
          mk("Ana Lucía Torres", "analucia.t@gmail.com", "Recruiter", 35.1, 17.9, 33, "Windows 10 or 11", "unknown", false, "unsure", "16", "review", "Good", 2, "CO"),
          mk("Joseph Mensah", "jmensah@yahoo.com", "Admin assistant", 54.0, 22.5, 41, "ChromeOS (Chromebook)", "no", true, "other", "8", "fail", "Excellent", 4, "GH")
        ]));
      }
      const fn = (e) => { if (!e || e.key === "hra_demo_tech") cb(JSON.parse(localStorage.getItem("hra_demo_tech") || "[]")); };
      addEventListener("storage", fn); setTimeout(() => fn(), 0); return () => removeEventListener("storage", fn);
    },
    async getShot() { return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520"><rect width="100%" height="100%" fill="#f3f6fb"/><text x="40" y="70" font-family="Segoe UI,Arial" font-size="30" font-weight="700" fill="#0B1B33">Device specifications</text><text x="40" y="130" font-family="Segoe UI,Arial" font-size="22" fill="#33465F">Processor   13th Gen Intel(R) Core(TM) i5-13400</text><text x="40" y="175" font-family="Segoe UI,Arial" font-size="22" fill="#33465F">Installed RAM   16.0 GB</text><text x="40" y="260" font-family="Segoe UI,Arial" font-size="30" font-weight="700" fill="#0B1B33">Windows specifications</text><text x="40" y="320" font-family="Segoe UI,Arial" font-size="22" fill="#33465F">Edition   Windows 11 Pro</text><text x="40" y="365" font-family="Segoe UI,Arial" font-size="22" fill="#33465F">Version   24H2</text><text x="40" y="470" font-family="Segoe UI,Arial" font-size="16" fill="#8A9BB4">Demo screenshot</text></svg>'); },
    async deleteShot() {},
    async oldShots() { return []; },
    async deleteTech(id) { const a = JSON.parse(localStorage.getItem("hra_demo_tech") || "[]").filter((x) => x.id !== id); localStorage.setItem("hra_demo_tech", JSON.stringify(a)); dispatchEvent(new StorageEvent("storage", { key: "hra_demo_tech" })); },
    // Open jobs report (demo)
    async getJobsReport() {
      const mk = (title, dept, loc, hm, days, state = "open", notes = "") => ({ title, dept, loc, hm, owner: hm, state, created: new Date(Date.now() - days * 864e5 - 3.6e6 * 5).toISOString(), notes, sourced: "", weekly: "" });
      const rows = [mk("Junior Account Manager", "Hunter Recruitment Advisors", "Missouri, United States", "Holly Sorge", 24), mk("Materials Manager", "Gilmer - Dayton", "Dayton, Ohio, United States", "Jen Omohundro", 12),
        mk("Residential Service Plumber", "S and J Plumbing", "Wilmington, Delaware, United States", "Jennifer Whittle", 9), mk("Fire Alarm Service Technician", "Redwood City Alarms", "Redwood City, California, United States", "Jen Omohundro", 41),
        mk("HVAC Service Technician", "Hearn Plumbing, Heating & Air", "Pittsburgh, Pennsylvania, United States", "Megan Whitmyer", 30), mk("Accountant", "Evan Butchen CPA", "Remote", "Katlin O'Steen", 15, "open", "Salary base plus performance bonus."),
        mk("Sewer Technician", "S and J Plumbing", "Arlington Heights, Illinois, United States", "Megan Whitmyer", 120, "filled", "Must have residential sewer and drain experience."), mk("Service Dispatcher", "Tim Kyle Electric", "Westminster, Maryland, United States", "Hunter Recruitment", 200, "cancelled"),
        mk("Office Assistant", "Taylor Gas", "Lexington Park, Maryland, United States", "Jen Omohundro", 3, "draft")];
      return { weekOf: "", rows, updatedAt: new Date().toISOString() };
    },
    // Team notes (demo)
    async addTeamNote(clientId, candId, note) { const key = "hra_demo_edits_" + clientId; const d = JSON.parse(localStorage.getItem(key) || "{}"); d.notes = d.notes || {}; (d.notes[candId] = d.notes[candId] || []).push(note); localStorage.setItem(key, JSON.stringify(d)); dispatchEvent(new StorageEvent("storage", { key })); },
    async removeTeamNote(clientId, candId, note) { const key = "hra_demo_edits_" + clientId; const d = JSON.parse(localStorage.getItem(key) || "{}"); d.notes = d.notes || {}; d.notes[candId] = (d.notes[candId] || []).filter((n) => !(n.at === note.at && n.byUid === note.byUid)); localStorage.setItem(key, JSON.stringify(d)); dispatchEvent(new StorageEvent("storage", { key })); },
    // Manual start dates (demo)
    async getEdits(clientId) { try { return JSON.parse(localStorage.getItem("hra_demo_edits_" + clientId)) || {}; } catch { return {}; } },
    watchEdits(clientId, cb) {
      const key = "hra_demo_edits_" + clientId;
      const fn = (e) => { if (!e || e.key === key) { try { cb(JSON.parse(localStorage.getItem(key)) || {}); } catch { cb({}); } } };
      addEventListener("storage", fn); setTimeout(() => fn(), 0); return () => removeEventListener("storage", fn);
    },
    async saveStart(clientId, candId, date, by, field = "startDate") {
      const key = "hra_demo_edits_" + clientId; const d = JSON.parse(localStorage.getItem(key) || "{}"); d.starts = d.starts || {};
      const e = { ...(d.starts[candId] || {}) }; if (date) e[field] = date; else delete e[field];
      if (Object.keys(e).some((k) => k !== "by" && k !== "at")) d.starts[candId] = { ...e, by, at: new Date().toISOString() }; else delete d.starts[candId];
      localStorage.setItem(key, JSON.stringify(d)); dispatchEvent(new StorageEvent("storage", { key }));
    },
    // Org chart (demo)
    watchOrg(cb) {
      const fn = (e) => { if (!e || e.key === "hra_demo_org") { try { cb(JSON.parse(localStorage.getItem("hra_demo_org")) || null); } catch { cb(null); } } };
      addEventListener("storage", fn); setTimeout(() => fn(), 0);
      return () => removeEventListener("storage", fn);
    },
    async saveOrg(data) { localStorage.setItem("hra_demo_org", JSON.stringify(data)); dispatchEvent(new StorageEvent("storage", { key: "hra_demo_org" })); },
    // Client history (demo)
    async getHistory(id) { try { return JSON.parse(localStorage.getItem("hra_demo_hist_" + id)) || null; } catch { return null; } },
    async saveHistory(id, meta, parts) { localStorage.setItem("hra_demo_hist_" + id, JSON.stringify({ meta, parts })); },
    // Needs assessment (demo)
    async getNeeds() { try { return JSON.parse(localStorage.getItem("hra_demo_needs")) || null; } catch { return null; } },
    async saveNeeds(data) { localStorage.setItem("hra_demo_needs", JSON.stringify(data)); },
    // Hours bank (demo)
    async getHoursBank() { try { return JSON.parse(localStorage.getItem("hra_demo_hours") || "null") || {}; } catch { return {}; } },
    async saveHoursBank(part) { const cur = JSON.parse(localStorage.getItem("hra_demo_hours") || "{}"); localStorage.setItem("hra_demo_hours", JSON.stringify({ ...cur, ...part })); },
    // Video call (demo: two tabs of the same browser talk through BroadcastChannel)
    async callJoin(code, me, isNew) { const k = "hra_demo_call_" + code; const r = JSON.parse(localStorage.getItem(k) || "null"); if (!r && !isNew) throw { code: "missing" }; const peers = Object.fromEntries(Object.entries(r?.peers || {}).filter(([, p]) => Date.now() - new Date(p.at).getTime() < 75000)); if (!peers[me.id] && Object.keys(peers).length >= 2) throw { code: "full" }; peers[me.id] = { name: me.name, uid: me.uid, at: new Date().toISOString() }; localStorage.setItem(k, JSON.stringify({ ...(r || { createdAt: new Date().toISOString() }), peers })); new BroadcastChannel("hra-call-" + code).postMessage({ kind: "room" }); },
    callWatch(code, cb) { const k = "hra_demo_call_" + code, bc = new BroadcastChannel("hra-call-" + code); const fire = () => cb(JSON.parse(localStorage.getItem(k) || "null")); bc.onmessage = (e) => { if (e.data?.kind === "room") fire(); }; setTimeout(fire, 0); return () => bc.close(); },
    async callBeat(code, id) { const k = "hra_demo_call_" + code; const r = JSON.parse(localStorage.getItem(k) || "null"); if (!r?.peers?.[id]) return; r.peers[id].at = new Date().toISOString(); localStorage.setItem(k, JSON.stringify(r)); },
    async callSend(code, m) { new BroadcastChannel("hra-call-" + code).postMessage({ kind: "msg", m }); },
    callInbox(code, id, cb) { const bc = new BroadcastChannel("hra-call-" + code); bc.onmessage = (e) => { if (e.data?.kind === "msg" && e.data.m.to === id) cb(e.data.m); }; return () => bc.close(); },
    async callLeave(code, id) { const k = "hra_demo_call_" + code; const r = JSON.parse(localStorage.getItem(k) || "null"); if (!r) return; delete r.peers[id]; if (!Object.keys(r.peers).length) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(r)); new BroadcastChannel("hra-call-" + code).postMessage({ kind: "room" }); },
    // Accounts (demo)
    async listAccounts() { try { return Object.values(JSON.parse(localStorage.getItem("hra_demo_ac") || "{}")); } catch { return []; } },
    async saveAccount(id, data) { const m = JSON.parse(localStorage.getItem("hra_demo_ac") || "{}"); m[id] = data; localStorage.setItem("hra_demo_ac", JSON.stringify(m)); },
    async deleteAccount(id) { const m = JSON.parse(localStorage.getItem("hra_demo_ac") || "{}"); delete m[id]; localStorage.setItem("hra_demo_ac", JSON.stringify(m)); },
    // Pro forma (demo)
    async listProformas() { try { return Object.values(JSON.parse(localStorage.getItem("hra_demo_pf") || "{}")); } catch { return []; } },
    async saveProforma(id, data) { const m = JSON.parse(localStorage.getItem("hra_demo_pf") || "{}"); m[id] = data; localStorage.setItem("hra_demo_pf", JSON.stringify(m)); },
    async deleteProforma(id) { const m = JSON.parse(localStorage.getItem("hra_demo_pf") || "{}"); delete m[id]; localStorage.setItem("hra_demo_pf", JSON.stringify(m)); },
    async getPfSettings() { try { return JSON.parse(localStorage.getItem("hra_demo_pf_set") || "null"); } catch { return null; } },
    async savePfSettings(d) { localStorage.setItem("hra_demo_pf_set", JSON.stringify(d)); },
    async listPipedrive() { return pdDemo(); },
    // Super J settings (demo)
    watchSuperJ(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_superj")) || {}; } catch { return {}; } };
      const fn = (e) => { if (!e || e.key === "hra_demo_superj") cb(read()); };
      addEventListener("storage", fn); setListeners.add(fn); setTimeout(() => fn(), 0);
      return () => { removeEventListener("storage", fn); setListeners.delete(fn); };
    },
    async saveSuperJ(data) {
      const cur = JSON.parse(localStorage.getItem("hra_demo_superj") || "{}");
      localStorage.setItem("hra_demo_superj", JSON.stringify({ ...cur, ...data, hide: { ...(cur.hide || {}), ...(data.hide || {}) } }));
      setListeners.forEach((fn) => fn());
    },
    // Settings (demo)
    watchSettings(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_settings")) || {}; } catch { return {}; } };
      const fn = (e) => { if (!e || e.key === "hra_demo_settings") cb(read()); };
      addEventListener("storage", fn); setListeners.add(fn); setTimeout(() => fn(), 0);
      return () => { removeEventListener("storage", fn); setListeners.delete(fn); };
    },
    idToken: async () => "demo",
    async saveSettings(data) {
      const cur = JSON.parse(localStorage.getItem("hra_demo_settings") || "{}");
      localStorage.setItem("hra_demo_settings", JSON.stringify({ ...cur, ...data, tools: { ...(cur.tools || {}), ...(data.tools || {}) } }));
      setListeners.forEach((fn) => fn());
    },
    // Profiles (demo)
    watchProfiles(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_profiles")) || {}; } catch { return {}; } };
      const fn = (e) => { if (!e || e.key === "hra_demo_profiles") cb(Object.entries(read()).map(([uid, d]) => ({ uid, ...d }))); };
      addEventListener("storage", fn); profListeners.add(fn); setTimeout(() => fn(), 0);
      return () => { removeEventListener("storage", fn); profListeners.delete(fn); };
    },
    async saveProfile(uid, data) {
      const all = JSON.parse(localStorage.getItem("hra_demo_profiles") || "{}");
      all[uid] = { ...(all[uid] || {}), ...data };
      try { localStorage.setItem("hra_demo_profiles", JSON.stringify(all)); } catch { throw { code: "demo-quota" }; }
      profListeners.forEach((fn) => fn());
    },
    // Course assignments (demo)
    watchAssign(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_assign_v1")) || {}; } catch { return {}; } };
      const fn = (e) => { if (!e || e.key === "hra_demo_assign_v1") cb(read()); };
      addEventListener("storage", fn); setTimeout(() => cb(read()), 0);
      return () => removeEventListener("storage", fn);
    },
    async saveAssign(cid, rec, by) {
      let d = {}; try { d = JSON.parse(localStorage.getItem("hra_demo_assign_v1")) || {}; } catch {}
      d.courses = { ...(d.courses || {}), [cid]: rec }; d.updatedAt = new Date().toISOString(); d.by = by;
      localStorage.setItem("hra_demo_assign_v1", JSON.stringify(d)); dispatchEvent(new StorageEvent("storage", { key: "hra_demo_assign_v1" }));
    },
    // Training (demo: shared between tabs of this browser)
    watchTraining(uid, all, cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_training_v1")) || null; } catch { return null; } };
      if (!read()) localStorage.setItem("hra_demo_training_v1", JSON.stringify(seedTraining()));
      const emit = () => { const d = read() || { progress: {}, notes: [] }; cb(all ? Object.values(d.progress) : (d.progress[uid] ? [d.progress[uid]] : []), all ? d.notes : d.notes.filter((n) => n.traineeUid === uid)); };
      const fn = (e) => { if (!e || e.key === "hra_demo_training_v1") emit(); };
      addEventListener("storage", fn); trListeners.add(fn); setTimeout(emit, 0);
      return () => { removeEventListener("storage", fn); trListeners.delete(fn); };
    },
    async saveProgress(uid, data) {
      const d = JSON.parse(localStorage.getItem("hra_demo_training_v1")) || { progress: {}, notes: [] };
      const cur = d.progress[uid] || {};
      const courses = { ...(cur.courses || {}) };
      for (const [k, v] of Object.entries(data.courses || {})) courses[k] = { ...(courses[k] || {}), ...v, done: { ...(courses[k]?.done || {}), ...(v.done || {}) }, quiz: { ...(courses[k]?.quiz || {}), ...(v.quiz || {}) }, watched: { ...(courses[k]?.watched || {}), ...(v.watched || {}) } };
      d.progress[uid] = { ...cur, ...data, courses };
      localStorage.setItem("hra_demo_training_v1", JSON.stringify(d)); trListeners.forEach((fn) => fn());
    },
    watchPrivate(uid, cb) {
      const key = "hra_demo_trprivate_" + uid;
      const emit = () => { try { cb(JSON.parse(localStorage.getItem(key)) || {}); } catch { cb({}); } };
      const fn = (e) => { if (!e || e.key === key) emit(); };
      addEventListener("storage", fn); setTimeout(emit, 0);
      return () => removeEventListener("storage", fn);
    },
    async savePrivateNote(uid, courseId, stepId, text) {
      const key = "hra_demo_trprivate_" + uid;
      const d = JSON.parse(localStorage.getItem(key)) || {};
      d.notes = d.notes || {}; d.notes[courseId] = d.notes[courseId] || {};
      if (text) d.notes[courseId][stepId] = { text, at: new Date().toISOString() }; else delete d.notes[courseId][stepId];
      localStorage.setItem(key, JSON.stringify(d));
    },
    async addNote(n) {
      const d = JSON.parse(localStorage.getItem("hra_demo_training_v1")) || { progress: {}, notes: [] };
      d.notes.unshift({ ...n, id: Math.random().toString(36).slice(2, 10) });
      localStorage.setItem("hra_demo_training_v1", JSON.stringify(d)); trListeners.forEach((fn) => fn());
    },
    async deleteProgress(uid) {
      const d = JSON.parse(localStorage.getItem("hra_demo_training_v1")) || { progress: {}, notes: [] };
      delete d.progress[uid]; localStorage.setItem("hra_demo_training_v1", JSON.stringify(d)); trListeners.forEach((fn) => fn());
    },
    async deleteNote(id) {
      const d = JSON.parse(localStorage.getItem("hra_demo_training_v1")) || { progress: {}, notes: [] };
      d.notes = d.notes.filter((n) => n.id !== id); localStorage.setItem("hra_demo_training_v1", JSON.stringify(d)); trListeners.forEach((fn) => fn());
    },
    async deletePrivate(uid) { localStorage.removeItem("hra_demo_trprivate_" + uid); dispatchEvent(new StorageEvent("storage", { key: "hra_demo_trprivate_" + uid })); },
    watchOpenQuestions(cb) {
      const emit = () => { const d = JSON.parse(localStorage.getItem("hra_demo_training_v1") || "null") || { notes: [] }; cb(d.notes.filter((n) => n.status === "open")); };
      const fn = (e) => { if (!e || e.key === "hra_demo_training_v1") emit(); };
      addEventListener("storage", fn); trListeners.add(fn); setTimeout(emit, 0);
      return () => { removeEventListener("storage", fn); trListeners.delete(fn); };
    },
    async replyNote(id, reply, patch) {
      const d = JSON.parse(localStorage.getItem("hra_demo_training_v1")) || { progress: {}, notes: [] };
      d.notes = d.notes.map((n) => n.id === id ? { ...n, ...patch, replies: [...(n.replies || []), reply] } : n);
      localStorage.setItem("hra_demo_training_v1", JSON.stringify(d)); trListeners.forEach((fn) => fn());
    },
    // All-employees alert (demo: shared between tabs of this browser)
    watchBroadcast(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_broadcast")) || null; } catch { return null; } };
      const fn = (e) => { if (!e || e.key === "hra_demo_broadcast") cb(read()); };
      addEventListener("storage", fn); bcListeners.add(fn); setTimeout(() => cb(read()), 0);
      return () => { removeEventListener("storage", fn); bcListeners.delete(fn); };
    },
    async setBroadcast(data) { localStorage.setItem("hra_demo_broadcast", JSON.stringify(data)); bcListeners.forEach((fn) => fn()); },
    watchAlertLog(cb) {
      const read = () => { try { return JSON.parse(localStorage.getItem("hra_demo_alert_log")) || []; } catch { return []; } };
      if (!localStorage.getItem("hra_demo_alert_log")) {
        const d = (h) => new Date(Date.now() - h * 3600e3).toISOString();
        localStorage.setItem("hra_demo_alert_log", JSON.stringify([
          { id: "seed-fest", active: false, level: "festive", title: "Shout-out to Jen Omohundro for 5 hires this month! 🎉", message: "Amazing work Jen. Thank you for everything you do for our clients.", startedAt: d(26), endsAt: d(22), by: "Juan Rochin", byUid: "demo-admin" },
          { id: "seed-maint", active: false, level: "warning", title: "Scheduled maintenance tonight", message: "Workable may be unavailable from 9 to 10 PM. Save your work.", startedAt: d(74), endsAt: d(73), by: "Juan Rochin", byUid: "demo-admin" }
        ]));
      }
      const fn = (e) => { if (!e || e.key === "hra_demo_alert_log") cb(read()); };
      addEventListener("storage", fn); logListeners.add(fn); setTimeout(() => cb(read()), 0);
      return () => { removeEventListener("storage", fn); logListeners.delete(fn); };
    },
    async logAlert(a) {
      let list = []; try { list = JSON.parse(localStorage.getItem("hra_demo_alert_log")) || []; } catch {}
      const i = list.findIndex((x) => x.id === a.id);
      if (i >= 0) list[i] = { ...list[i], ...a }; else list.unshift(a);
      localStorage.setItem("hra_demo_alert_log", JSON.stringify(list.slice(0, 50))); logListeners.forEach((fn) => fn());
    },
    async setPrefs(uid, data) { const cur = await this.getPrefs(uid); localStorage.setItem("hra_prefs_" + uid, JSON.stringify({ ...cur, ...data })); },
    async addAttachments(id, metas) {
      save(load().map((t) => t.id === id ? { ...t, attachments: [...(t.attachments || []), ...metas], updatedAt: Date.now() } : t));
    },
    async remove(t) {
      const files = loadFiles();
      Object.keys(files).forEach((k) => { if (k.startsWith(t.id + "/")) delete files[k]; });
      try { localStorage.setItem(FKEY, JSON.stringify(files)); } catch {}
      save(load().filter((x) => x.id !== t.id));
    }
  };
}

async function createFirebaseStore() {
  const V = "10.12.2", base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(base + "firebase-app.js"),
    import(base + "firebase-auth.js"),
    import(base + "firebase-firestore.js")
  ]);
  const app = appMod.initializeApp(CFG.firebase);
  const auth = authMod.getAuth(app);
  // Offline persistence: the browser keeps a local copy, so reloads/returns within 30 minutes only pay for
  // documents that changed (Firestore billing). Shared across tabs. Falls back to normal mode if unavailable.
  let db;
  try { db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }) }); }
  catch (e) { console.warn("Offline persistence unavailable, using normal mode", e); db = fsMod.getFirestore(app); }
  const col = fsMod.collection(db, "tickets");

  return {
    demo: false,
    init(cb) {
      authMod.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: lower(u.email), name: u.displayName || nameFromEmail(u.email) } : null));
    },
    signIn: (email, pw) => authMod.signInWithEmailAndPassword(auth, email, pw),
    // Sign out also erases the local copy of the data from this browser (it contains candidate information).
    signOut: async () => {
      await authMod.signOut(auth);
      try { await fsMod.terminate(db); await fsMod.clearIndexedDbPersistence(db); } catch (e) { console.warn("Local cache not cleared (another tab may be open)", e); }
      location.reload();
    },
    reset: (email) => authMod.sendPasswordResetEmail(auth, email),
    idToken: () => auth.currentUser.getIdToken(),   // proof of sign-in for the meeting assistant helper
    async create(t) {
      const r = await fsMod.addDoc(col, { ...t, createdAt: fsMod.serverTimestamp(), updatedAt: fsMod.serverTimestamp() });
      return r.id;
    },
    watch(scope, user, cb) {
      const q = scope === "all" ? col : fsMod.query(col, fsMod.where("createdBy.uid", "==", user.uid));
      return fsMod.onSnapshot(q,
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => {
          console.error(err);
          toast(err.code === "permission-denied"
            ? "This account can't read requests. Check the access lists in firestore.rules."
            : "Couldn't load requests. Check your connection and refresh.", "#E2632B");
        });
    },
    update(id, patch, entry) {
      return fsMod.updateDoc(fsMod.doc(db, "tickets", id), { ...patch, updatedAt: fsMod.serverTimestamp(), history: fsMod.arrayUnion(entry) });
    },
    addComment(id, c) { return fsMod.updateDoc(fsMod.doc(db, "tickets", id), { comments: fsMod.arrayUnion(c), updatedAt: fsMod.serverTimestamp() }); },
    // Files live in tickets/{id}/chunks as base64 pieces, so no Cloud Storage (or billing) is needed.
    putChunk(ticketId, chunkId, data) {
      return fsMod.setDoc(fsMod.doc(db, "tickets", ticketId, "chunks", chunkId), { data });
    },
    async getChunk(ticketId, chunkId) {
      const snap = await fsMod.getDoc(fsMod.doc(db, "tickets", ticketId, "chunks", chunkId));
      if (!snap.exists()) throw { code: "not-found" };
      return snap.data().data;
    },
    watchTraining(uid, all, cb) {
      let progress = [], notes = [];
      const pq = all ? fsMod.collection(db, "training_progress") : fsMod.doc(db, "training_progress", uid);
      const u1 = all
        ? fsMod.onSnapshot(pq, (s) => { progress = s.docs.map((d) => ({ uid: d.id, ...d.data() })); cb(progress, notes); }, (e) => trDbError(e, "load"))
        : fsMod.onSnapshot(pq, (s) => { progress = s.exists() ? [{ uid: s.id, ...s.data() }] : []; cb(progress, notes); }, (e) => trDbError(e, "load"));
      const nq = all ? fsMod.collection(db, "training_notes") : fsMod.query(fsMod.collection(db, "training_notes"), fsMod.where("traineeUid", "==", uid));
      const u2 = fsMod.onSnapshot(nq, (s) => { notes = s.docs.map((d) => ({ id: d.id, ...d.data() })); cb(progress, notes); }, (e) => trDbError(e, "questions"));
      return () => { u1(); u2(); };
    },
    saveProgress(uid, data) { return fsMod.setDoc(fsMod.doc(db, "training_progress", uid), data, { merge: true }); },
    watchPrivate(uid, cb) { return fsMod.onSnapshot(fsMod.doc(db, "training_private", uid), (s) => cb(s.exists() ? s.data() : {}), (e) => trDbError(e, "notes")); },
    savePrivateNote(uid, courseId, stepId, text) {
      const ref = fsMod.doc(db, "training_private", uid);
      if (text) return fsMod.setDoc(ref, { notes: { [courseId]: { [stepId]: { text, at: new Date().toISOString() } } } }, { merge: true });
      return fsMod.setDoc(ref, { notes: { [courseId]: { [stepId]: fsMod.deleteField() } } }, { merge: true });
    },
    addNote(n) { return fsMod.addDoc(fsMod.collection(db, "training_notes"), n); },
    deleteProgress(uid) { return fsMod.deleteDoc(fsMod.doc(db, "training_progress", uid)); },
    deleteNote(id) { return fsMod.deleteDoc(fsMod.doc(db, "training_notes", id)); },
    deletePrivate(uid) { return fsMod.deleteDoc(fsMod.doc(db, "training_private", uid)); },
    watchOpenQuestions(cb) {
      const q = fsMod.query(fsMod.collection(db, "training_notes"), fsMod.where("status", "==", "open"));
      return fsMod.onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => trDbError(e, "questions"));
    },
    replyNote(id, reply, patch) { return fsMod.updateDoc(fsMod.doc(db, "training_notes", id), { ...patch, replies: fsMod.arrayUnion(reply) }); },
    // Course assignments: one document, training_assign/main. Everyone reads it; admins change it.
    watchAssign(cb) { return fsMod.onSnapshot(fsMod.doc(db, "training_assign", "main"), (s) => cb(s.exists() ? s.data() : {}), (e) => { console.warn("Course assignments unavailable", e); cb({ error: e?.code || "error" }); }); },
    saveAssign(cid, rec, by) { return fsMod.setDoc(fsMod.doc(db, "training_assign", "main"), { courses: { [cid]: rec }, updatedAt: new Date().toISOString(), by }, { merge: true }); },
    addTeamNote(clientId, candId, note) { return fsMod.setDoc(fsMod.doc(db, "pipeline_edits", clientId), { notes: { [candId]: fsMod.arrayUnion(note) }, updatedAt: new Date().toISOString() }, { merge: true }); },
    removeTeamNote(clientId, candId, note) { return fsMod.setDoc(fsMod.doc(db, "pipeline_edits", clientId), { notes: { [candId]: fsMod.arrayRemove(note) }, updatedAt: new Date().toISOString() }, { merge: true }); },
    watchTech(cb) { return fsMod.onSnapshot(fsMod.query(fsMod.collection(db, "techchecks"), fsMod.orderBy("createdAt", "desc"), fsMod.limit(300)), (q) => cb(q.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.()?.toISOString() || "" }))), (e) => { console.warn("Tech checks unavailable", e); cb([], e); }); },
    deleteTech(id) { return fsMod.deleteDoc(fsMod.doc(db, "techchecks", id)); },
    async getShot(id) { const d = await fsMod.getDoc(fsMod.doc(db, "techcheck_shots", id)); return d.exists() ? d.data().img : ""; },
    deleteShot(id) { return fsMod.deleteDoc(fsMod.doc(db, "techcheck_shots", id)); },
    async oldShots(days) { const cut = fsMod.Timestamp.fromDate(new Date(Date.now() - days * 864e5)); const q = await fsMod.getDocs(fsMod.query(fsMod.collection(db, "techcheck_shots"), fsMod.where("createdAt", "<", cut))); return q.docs.map((d) => d.id); },
    async getJobsReport() { const d = await fsMod.getDoc(fsMod.doc(db, "workable_meta", "requisitions")); return d.exists() ? d.data() : null; },
    async getEdits(clientId) { const d = await fsMod.getDoc(fsMod.doc(db, "pipeline_edits", clientId)); return d.exists() ? d.data() : {}; },
    watchEdits(clientId, cb) { return fsMod.onSnapshot(fsMod.doc(db, "pipeline_edits", clientId), (d) => cb(d.exists() ? d.data() : {}), (e) => { console.warn("Start dates unavailable", e); cb({}); }); },
    saveStart(clientId, candId, date, by, field = "startDate") { return fsMod.setDoc(fsMod.doc(db, "pipeline_edits", clientId), { starts: { [candId]: { [field]: date ? date : fsMod.deleteField(), by, at: new Date().toISOString() } }, updatedAt: new Date().toISOString() }, { merge: true }); },
    watchOrg(cb) { return fsMod.onSnapshot(fsMod.doc(db, "org", "chart"), (d) => cb(d.exists() ? d.data() : null), (e) => { console.warn("Org chart unavailable", e); cb(null, e); }); },
    saveOrg(data) { return fsMod.setDoc(fsMod.doc(db, "org", "chart"), data); },
    async getNeeds() { const d = await fsMod.getDoc(fsMod.doc(db, "needs", "register")); return d.exists() ? d.data() : null; },
    // Client history (old spreadsheet records): client_history/{client} + {client}__p0, __p1 … (members read, admins write)
    async getHistory(id) {
      const m = await fsMod.getDoc(fsMod.doc(db, "client_history", id)); if (!m.exists()) return null;
      const meta = m.data();
      const parts = await Promise.all(Array.from({ length: meta.parts || 0 }, (_, i) => fsMod.getDoc(fsMod.doc(db, "client_history", `${id}__p${i}`)).then((d) => (d.exists() ? d.data() : null))));
      return { meta, parts: parts.filter(Boolean) };
    },
    async saveHistory(id, meta, parts) {
      const old = await fsMod.getDoc(fsMod.doc(db, "client_history", id));
      for (let i = 0; i < parts.length; i++) await fsMod.setDoc(fsMod.doc(db, "client_history", `${id}__p${i}`), parts[i]);
      await fsMod.setDoc(fsMod.doc(db, "client_history", id), { ...meta, parts: parts.length });
      for (let i = parts.length; i < (old.exists() ? old.data().parts || 0 : 0); i++) await fsMod.deleteDoc(fsMod.doc(db, "client_history", `${id}__p${i}`));
    },
    saveNeeds(data) { return fsMod.setDoc(fsMod.doc(db, "needs", "register"), data); },
    watchSettings(cb) {
      return fsMod.onSnapshot(fsMod.doc(db, "settings", "tools"), (s) => cb(s.exists() ? s.data() : {}), (e) => console.warn("Settings unavailable", e));
    },
    saveSettings(data) { return fsMod.setDoc(fsMod.doc(db, "settings", "tools"), data, { merge: true }); },
    async getHoursBank() {
      const [a, b, l] = await Promise.all([fsMod.getDoc(fsMod.doc(db, "hours_bank", "main")), fsMod.getDoc(fsMod.doc(db, "hours_bank", "manual")), fsMod.getDoc(fsMod.doc(db, "hours_bank", "live")).catch(() => null)]);
      return { main: a.exists() ? a.data() : null, manual: b.exists() ? b.data() : null, live: l?.exists() ? l.data() : null };
    },
    async saveHoursBank(part) {
      if (part.main) await fsMod.setDoc(fsMod.doc(db, "hours_bank", "main"), part.main);
      if (part.manual) await fsMod.setDoc(fsMod.doc(db, "hours_bank", "manual"), part.manual);
      if (part.live) await fsMod.setDoc(fsMod.doc(db, "hours_bank", "live"), part.live, { merge: true });
    },
    // Video call handshake: calls/{code} (who's in) + calls/{code}/msgs (offer, answer, network info). Deleted after.
    async callJoin(code, me, isNew) {
      const ref = fsMod.doc(db, "calls", code);
      await fsMod.runTransaction(db, async (tx) => {
        const snap = await tx.get(ref); if (!snap.exists() && !isNew) throw { code: "missing" };
        const d = snap.exists() ? snap.data() : { createdAt: new Date().toISOString(), createdBy: me.name };
        const peers = Object.fromEntries(Object.entries(d.peers || {}).filter(([, p]) => Date.now() - new Date(p.at).getTime() < 75000));
        if (!peers[me.id] && Object.keys(peers).length >= 2) throw { code: "full" };
        peers[me.id] = { name: me.name, uid: me.uid, at: new Date().toISOString() };
        tx.set(ref, { ...d, peers });
      });
    },
    callWatch(code, cb) { return fsMod.onSnapshot(fsMod.doc(db, "calls", code), (s) => cb(s.exists() ? s.data() : null), (e) => console.error("call", e)); },
    callBeat(code, id) { return fsMod.updateDoc(fsMod.doc(db, "calls", code), { [`peers.${id}.at`]: new Date().toISOString() }); },
    callSend(code, m) { return fsMod.addDoc(fsMod.collection(db, "calls", code, "msgs"), { ...m, at: new Date().toISOString() }); },
    callInbox(code, id, cb) {
      return fsMod.onSnapshot(fsMod.query(fsMod.collection(db, "calls", code, "msgs"), fsMod.where("to", "==", id)), (snap) => {
        snap.docChanges().forEach((ch) => { if (ch.type === "added") { cb(ch.doc.data()); fsMod.deleteDoc(ch.doc.ref).catch(() => {}); } });
      }, (e) => console.error("call", e));
    },
    async callLeave(code, id) {
      const ref = fsMod.doc(db, "calls", code); let empty = false;
      await fsMod.runTransaction(db, async (tx) => { const s = await tx.get(ref); if (!s.exists()) { empty = true; return; } const peers = { ...(s.data().peers || {}) }; delete peers[id]; if (!Object.keys(peers).length) { empty = true; tx.delete(ref); } else tx.update(ref, { peers }); });
      if (empty) { const q = await fsMod.getDocs(fsMod.collection(db, "calls", code, "msgs")); await Promise.all(q.docs.map((d) => fsMod.deleteDoc(d.ref))); }
    },
    // Accounts list (no passwords, ever): accounts_catalog/{id}
    async listAccounts() { const q = await fsMod.getDocs(fsMod.collection(db, "accounts_catalog")); return q.docs.map((d) => ({ ...d.data(), id: d.id })); },
    saveAccount(id, data) { return fsMod.setDoc(fsMod.doc(db, "accounts_catalog", id), data); },
    deleteAccount(id) { return fsMod.deleteDoc(fsMod.doc(db, "accounts_catalog", id)); },
    // Pro forma: proformas/{id} + proforma_settings/main (labor data and rates)
    async listProformas() { const q = await fsMod.getDocs(fsMod.collection(db, "proformas")); return q.docs.map((d) => ({ ...d.data(), id: d.id })); },
    saveProforma(id, data) { return fsMod.setDoc(fsMod.doc(db, "proformas", id), data); },
    deleteProforma(id) { return fsMod.deleteDoc(fsMod.doc(db, "proformas", id)); },
    async getPfSettings() { const d = await fsMod.getDoc(fsMod.doc(db, "proforma_settings", "main")); return d.exists() ? d.data() : null; },
    savePfSettings(d) { return fsMod.setDoc(fsMod.doc(db, "proforma_settings", "main"), d); },
    async listPipedrive() {   // read-only copy made by the Pipedrive sync (GitHub Action)
      const meta = await fsMod.getDoc(fsMod.doc(db, "pipedrive", "meta")); if (!meta.exists()) return { meta: null, deals: [] };
      const m = meta.data(); const parts = await Promise.all(Array.from({ length: m.parts || 0 }, (_, i) => fsMod.getDoc(fsMod.doc(db, "pipedrive", "part_" + i))));
      return { meta: m, deals: parts.flatMap((d) => (d.exists() ? d.data().deals || [] : [])) };
    },
    watchSuperJ(cb) {
      return fsMod.onSnapshot(fsMod.doc(db, "settings", "superj"), (s) => cb(s.exists() ? s.data() : {}), (e) => { console.warn("Super J settings unavailable", e); cb({}); });
    },
    saveSuperJ(data) { return fsMod.setDoc(fsMod.doc(db, "settings", "superj"), data, { merge: true }); },
    watchProfiles(cb) {
      return fsMod.onSnapshot(fsMod.collection(db, "profiles"), (s) => cb(s.docs.map((d) => ({ uid: d.id, ...d.data() }))), (e) => console.warn("Profiles unavailable", e));
    },
    saveProfile(uid, data) { return fsMod.setDoc(fsMod.doc(db, "profiles", uid), data, { merge: true }); },
    watchBroadcast(cb) {
      return fsMod.onSnapshot(fsMod.doc(db, "broadcast", "current"), (snap) => cb(snap.exists() ? snap.data() : null), (e) => console.warn("Alerts unavailable", e));
    },
    setBroadcast(data) { return fsMod.setDoc(fsMod.doc(db, "broadcast", "current"), data); },
    watchAlertLog(cb) {
      const q = fsMod.query(fsMod.collection(db, "broadcast_log"), fsMod.orderBy("startedAt", "desc"), fsMod.limit(30));
      return fsMod.onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data())), (e) => console.warn("Alert history unavailable", e));
    },
    logAlert(a) { return fsMod.setDoc(fsMod.doc(db, "broadcast_log", a.id), a, { merge: true }); },
    async getPrefs(uid) {
      const snap = await fsMod.getDoc(fsMod.doc(db, "user_prefs", uid));
      return snap.exists() ? snap.data() : {};
    },
    setPrefs(uid, data) {
      return fsMod.setDoc(fsMod.doc(db, "user_prefs", uid), data, { merge: true });
    },
    async getPipelineOnce() {
      const [cs, ms] = await Promise.all([fsMod.getDocs(fsMod.collection(db, "workable_clients")), fsMod.getDoc(fsMod.doc(db, "workable_meta", "status"))]);
      return { clients: mergeClientParts(cs.docs.map((d) => ({ id: d.id, ...d.data() }))), meta: ms.exists() ? ms.data() : null };
    },
    watchPipeline(cb) {
      let clients = [], meta = null;
      const u1 = fsMod.onSnapshot(fsMod.collection(db, "workable_clients"),
        (snap) => { clients = mergeClientParts(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); cb(clients, meta); },
        (err) => { console.error(err); cb(clients, { error: err.code }); });
      const u2 = fsMod.onSnapshot(fsMod.doc(db, "workable_meta", "status"),
        (snap) => { meta = snap.exists() ? snap.data() : null; cb(clients, meta); }, () => {});
      return () => { u1(); u2(); };
    },
    setEmailStatus(id, emailStatus) {
      return fsMod.updateDoc(fsMod.doc(db, "tickets", id), { emailStatus, updatedAt: fsMod.serverTimestamp() });
    },
    addAttachments(id, metas) {
      return fsMod.updateDoc(fsMod.doc(db, "tickets", id), { attachments: fsMod.arrayUnion(...metas), updatedAt: fsMod.serverTimestamp() });
    },
    async remove(t) {
      const ids = (t.attachments || []).flatMap((a) => Array.from({ length: a.chunks || 0 }, (_, n) => `${a.id}_${n}`));
      for (let i = 0; i < ids.length; i += 400) {
        const b = fsMod.writeBatch(db);
        ids.slice(i, i + 400).forEach((c) => b.delete(fsMod.doc(db, "tickets", t.id, "chunks", c)));
        await b.commit();
      }
      await fsMod.deleteDoc(fsMod.doc(db, "tickets", t.id));
    }
  };
}

/* --------------------------------------------------------------------------
   State
   -------------------------------------------------------------------------- */
const state = {
  store: null,
  user: null,
  isAdmin: false,
  tickets: [],
  loaded: false,
  tab: "mine",
  mineFilter: "active",
  search: "",
  openId: null,
  known: new Map(),   // id -> status, for live change notifications
  unsub: null
};

const mine = () => state.tickets.filter((t) => t.createdBy?.uid === state.user.uid);

/* --------------------------------------------------------------------------
   Views
   -------------------------------------------------------------------------- */
function showView(id) {
  $$(".view").forEach((v) => { v.hidden = v.id !== id; v.classList.remove("is-entering"); });
  const view = $("#" + id);
  const targets = id === "view-app"
    ? $$(".panel.is-active > *, .topbar-inner > *", view)
    : $$(".login-card > *", view);
  targets.forEach((el, i) => { el.classList.add("reveal"); el.style.setProperty("--d", i); });
  void view.offsetWidth;
  view.classList.add("is-entering");
  document.body.classList.toggle("has-app", id === "view-app");
  setTimeout(() => view.classList.remove("is-entering"), 1400);
  requestAnimationFrame(() => $$(".tabs, .seg").forEach(moveIndicator));
}

function hideBoot() {
  const b = $("#boot");
  if (b && !b.classList.contains("is-done")) { b.classList.add("is-done"); setTimeout(() => b.remove(), 700); }
}

/* --------------------------------------------------------------------------
   Auth flow
   -------------------------------------------------------------------------- */
/* ---------- "View as" (Super J admin only): preview the dashboard as another kind of user ---------- */
const VIEWAS = [
  ["super", "Super admin", "Like Aaron and Kristin: sees Super admin, minus what you hide"],
  ["admin", "Admin · Account Manager", "Like Holly and Jeff: all requests, Assign courses, Org chart"],
  ["member", "Team member · Recruiter", "Sees only their own requests and assigned training"],
  ["staff", "Staffing desk", "Like Ryan: only the Staffing desk"]
];
let VIEW_AS = ""; try { VIEW_AS = sessionStorage.getItem("hra_view_as") || ""; } catch {}
function setViewAs(v) {
  VIEW_AS = v || ""; try { v ? sessionStorage.setItem("hra_view_as", v) : sessionStorage.removeItem("hra_view_as"); } catch {}
  if (state.authUser) handleUser(state.authUser);
  if (!v) toast("Back to your own view", "var(--s-done)");
}
function renderViewAsBar() {
  let bar = $("#viewas-bar");
  if (!VIEW_AS || !state.realOwner) { bar?.remove(); document.body.classList.remove("has-viewas"); return; }
  if (!bar) { bar = document.createElement("div"); bar.id = "viewas-bar"; bar.setAttribute("role", "status"); document.body.appendChild(bar); }
  document.body.classList.add("has-viewas");
  bar.innerHTML = `<span class="va-dot"></span><span class="va-t">Viewing as <b>${esc(VIEWAS.find((x) => x[0] === VIEW_AS)?.[1] || "")}</b><small>Anything you save is still saved as you.</small></span>
    <span class="va-seg">${VIEWAS.map(([k, l]) => `<button type="button" class="${k === VIEW_AS ? "is-on" : ""}" data-viewas="${k}">${esc(l.split(" · ")[0])}</button>`).join("")}</span>
    <button type="button" class="va-exit" data-viewas="">Exit preview</button>`;
}
document.addEventListener("click", (e) => { const b = e.target instanceof Element && e.target.closest("[data-viewas]"); if (!b || !state.realOwner) return; const v = b.dataset.viewas; if (v !== VIEW_AS) setViewAs(v); });

function handleUser(u) {
  if (u) state.authUser = u;
  if (typeof CT !== "undefined") Object.assign(CT, { built: false, q: "", cat: "", open: null });
  const ctRoot = document.getElementById("contacts-root"); if (ctRoot) ctRoot.innerHTML = "";
  if (state.unsub) { state.unsub(); state.unsub = null; }
  closeAll(true);
  state.tickets = []; state.loaded = false; state.known.clear();

  if (!u) {
    ORG.unsub?.(); Object.assign(ORG, { unsub: null, data: null, started: false });
    stopSettings();
    stopProfiles();
    stopTraining();
    stopHelper();
    stopAlerts();
    stopPipeline();
    state.user = null;
    showView("view-login");
    hideBoot();
    return;
  }

  const email = lower(u.email);
  let isAdmin = u.role ? u.role === "admin" : ADMINS.includes(email);
  const isMember = isAdmin || (u.role ? true : MEMBERS.includes(email));
  state.realOwner = isAdmin && SUPERS.includes(email) && OWNERS.includes(email);
  const VA = state.realOwner ? VIEW_AS : "";
  if (VA === "member") isAdmin = false;

  // Staffing desk people (config.js staffingDesk.users) who aren't on the team lists: they see only the Staffing desk.
  if ((STAFF.includes(email) && !ADMINS.includes(email) && !MEMBERS.includes(email) && u.role !== "admin" && SDC.enabled !== false) || VA === "staff") {
    state.user = { uid: u.uid, email, name: u.name || nameFromEmail(email) };
    state.user.baseName = state.user.name;
    state.isAdmin = false; state.isSuper = false; state.isOwner = false; state.staffOnly = true;
    document.documentElement.classList.add("staff-only");
    refreshUserUI();
    showView("view-app");
    ["#alert-btn", "#rail-present"].forEach((sel) => { const el = $(sel); if (el) el.hidden = true; });
    applyAccess();
    setTool("staffing", true);
    hideBoot();
    renderViewAsBar();
    return;
  }
  state.staffOnly = false;
  document.documentElement.classList.remove("staff-only");

  if (!isMember) {
    $("#denied-email").textContent = email;
    showView("view-denied");
    hideBoot();
    return;
  }

  state.user = { uid: u.uid, email, name: u.name || nameFromEmail(email) };
  state.isAdmin = isAdmin;
  state.isSuper = isAdmin && SUPERS.includes(email) && (!VA || VA === "super");
  state.isOwner = state.isSuper && OWNERS.includes(email) && !VA;
  state.tab = "mine";

  state.user.baseName = state.user.name;
  refreshUserUI();
  buildBoards();
  startProfiles();

  setTab("mine", true);
  stopPipeline();
  renderTypes();
  renderAll();
  showView("view-app");
  $('[data-tool="insights"]').hidden = toolAccess("insights") === "hidden";
  $('[data-tool="org"]').hidden = !isAdmin;
  $("#rail-present").hidden = !isAdmin;
  $("#alert-btn").hidden = !isAdmin;
  $("#user-role").textContent = state.isSuper ? "Super admin" : isAdmin ? "Admin" : "Team member";
  startSettings();
  startAlerts();
  startHelper();
  startTraining();
  const sp = $("#rail-sharepoint");
  if (sp) { sp.href = CFG.links?.sharepoint || "#"; sp.hidden = !CFG.links?.sharepoint; }
  let savedTool = "requests";
  try { savedTool = localStorage.getItem(TOOL_KEY) || "requests"; } catch {}
  if (CFG.meetingAssistant?.enabled && mtHandleReturn()) savedTool = "meetings";   // just came back from connecting Zoom
  setTool(savedTool, true);
  hideBoot();

  state.unsub = state.store.watch(isAdmin ? "all" : "mine", state.user, onTickets);   // admins see everyone's requests (view only); super admins work them
  renderViewAsBar();
  if (new URLSearchParams(location.search).get("call") && vcCanSee()) setTimeout(() => setTool("videocall"), 0);
}

function onTickets(list) {
  const first = !state.loaded;
  list.sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt));

  if (!first) {
    for (const t of list) {
      const prev = state.known.get(t.id);
      if (prev === undefined && qAdmin() && t.createdBy?.uid !== state.user.uid) {
        notify({ kind: "ticket", title: "New request", body: `${t.createdBy?.name || "A colleague"}: ${t.title}`, action: () => { setTool("requests"); openTicket(t.id); } });
        flashIds.add(t.id);
      } else if (prev && prev !== t.status && t.createdBy?.uid === state.user.uid && t.assignee?.email !== state.user.email) {
        if (t.status === "completed") notify({ kind: "done", title: "Request completed", body: `${ref(t.id)}: ${t.title}`, action: () => { setTool("requests"); openTicket(t.id); } });
        else toast(`${ref(t.id)} is now ${STATUS[t.status].label.toLowerCase()}`, STATUS[t.status].color);
        flashIds.add(t.id);
      }
    }
  }
  state.known = new Map(list.map((t) => [t.id, t.status]));
  state.tickets = list;
  setTimeout(refreshBell, 0);
  if (currentTool === "super") setTimeout(renderSuper, 0);
  if (currentTool === "accounts") setTimeout(renderAccounts, 0);
  state.loaded = true;
  if (first) {
    const m = location.hash.match(/^#r-([A-Za-z0-9]+)$/);
    if (m && list.some((t) => t.id === m[1])) setTimeout(() => openTicket(m[1]), 250);
  }
  renderAll();
  if (state.openId) renderDrawer();
}
const flashIds = new Set();

/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */
const GROUPS = CFG.groups || {};
// Super admins work the Admin queue (take, complete, message). Admins get "Team requests": the same list, view only.
const qAdmin = () => Boolean(state.isSuper);
const canUseType = (t) => t && !t.hideInPicker && (!t.adminOnly || state.isAdmin);   // hideInPicker: created from its own page (e.g. Accounts)
function typeLabel(key) {
  const t = CFG.requestTypes[key];
  if (!t) return "Request";
  const g = t.group && GROUPS[t.group];
  return g ? `${g.label}: ${t.short || t.label}` : t.label;
}

function typeOptions() {
  const tiles = [], seen = new Set();
  for (const [key, t] of Object.entries(CFG.requestTypes)) {
    if (!canUseType(t)) continue;
    const g = t.group && GROUPS[t.group];
    if (g) {
      if (seen.has(t.group)) continue;
      seen.add(t.group);
      tiles.push({ open: "group:" + t.group, icon: g.icon, label: g.label, blurb: g.blurb });
    } else tiles.push({ open: key, icon: t.icon, label: t.label, blurb: t.blurb });
  }
  return tiles;
}
function renderTypes() {
  const tiles = typeOptions();
  $("#type-tiles").innerHTML = `
    <button type="button" class="create-cta" data-new="picker">
      <span class="create-cta-shine" aria-hidden="true"></span>
      <span class="create-cta-plus" aria-hidden="true">${ICONS.plus}</span>
      <span class="create-cta-text"><strong>Create a ticket</strong><small>Phone queues, access, QuickBooks, Indeed credits or anything else</small></span>
      <span class="create-cta-icons" aria-hidden="true">${tiles.slice(0, 5).map((t, i) => `<i style="--i:${i}">${ICONS[t.icon] || ICONS.spark}</i>`).join("")}</span>
    </button>`;
}
function openPicker(dir) {
  const tiles = typeOptions();
  pending.length = 0;
  swapModal(`
    <div class="tkp">
      <div class="tkp-head"><h2 id="modal-title">What do you need?</h2><p>Choose one to get started.</p></div>
      <div class="tkp-grid" role="list">
        ${tiles.map((t, i) => `<button type="button" class="tkp-opt" data-new="${esc(t.open)}" role="listitem" style="--i:${i}">
          <span class="tkp-ico">${ICONS[t.icon] || ICONS.spark}</span>
          <span class="tkp-text"><strong>${esc(t.label)}</strong><small>${esc(t.blurb)}</small></span>
          <span class="tkp-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>
        </button>`).join("")}
      </div>
    </div>`, dir);
  $("#modal")?.classList.add("is-picker");
  setTimeout(() => $(".tkp-opt")?.focus({ preventScroll: true }), 320);
}
const backToPicker = `<button type="button" class="back-link" data-new="picker" data-dir="back"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>All request types</button>`;

function track(status) {
  const n = STATUS[status]?.n ?? 0;
  const nodes = [0, 1, 2].map((i) => `<span class="node ${i <= n ? "is-on" : ""} ${i === n && n < 2 ? "is-now" : ""}" data-n="${i}"></span>`).join("");
  const labels = Object.values(STATUS).map((s, i) => `<span class="${i === n ? "is-now" : ""}">${s.label}</span>`).join("");
  return `<div class="track" data-status="${status}" style="--p:${n / 2}">
    <div class="track-line"><span class="track-fill"></span>${nodes}</div>
    <div class="track-labels">${labels}</div>
  </div>`;
}

function row(t, i, adminView) {
  const type = CFG.requestTypes[t.type];
  const urgent = t.fields?.priority === "Urgent" && t.status !== "completed";
  const meta = [
    `<span class="t-ref">${ref(t.id)}</span>`,
    `<span>${esc(typeLabel(t.type))}</span>`,
    adminView ? `<span>${ICONS.user}${esc(t.createdBy?.name || "")}</span>` : "",
    `<span>${ICONS.clock}${ago(t.createdAt)}</span>`,
    t.attachments?.length ? `<span>${ICONS.clip}${t.attachments.length} file${t.attachments.length > 1 ? "s" : ""}</span>` : "",
    t.assignee && t.status !== "open" ? `<span>Handled by ${esc(t.assignee.name)}</span>` : "",
    urgent ? `<span class="t-urgent">Urgent</span>` : ""
  ].join("");
  const flash = flashIds.has(t.id) ? " is-flash" : "";
  return `<li class="ticket${flash}" data-id="${esc(t.id)}" data-status="${t.status}" style="--i:${Math.min(i, 12)}" tabindex="0" role="button" aria-label="Open ${esc(t.title)}">
    <div class="t-main">
      <p class="t-title">${esc(t.title)}</p>
      <div class="t-meta">${meta}</div>
    </div>
    ${track(t.status)}
  </li>`;
}

function skeleton() {
  return Array.from({ length: 3 }, () => `<li class="skeleton"><span class="sk" style="width:55%"></span><span class="sk" style="width:32%"></span></li>`).join("");
}

function empty(title, text) {
  return `<li class="empty"><div class="empty-mark">${ICONS.inbox}</div><strong>${esc(title)}</strong>${esc(text)}</li>`;
}

function matchFilter(t, f) {
  if (f === "all") return true;
  if (f === "active") return t.status !== "completed";
  return t.status === f;
}

function renderMine() {
  const list = $("#mine-list");
  if (!state.loaded) { list.innerHTML = skeleton(); return; }
  const items = mine().filter((t) => matchFilter(t, state.mineFilter));
  list.innerHTML = items.length
    ? items.map((t, i) => row(t, i, false)).join("")
    : state.mineFilter === "completed"
      ? empty("Nothing completed yet", "Finished requests will show up here.")
      : empty("No open requests", "Select “Create a ticket” to send your first one.");
}

const PRI = { Urgent: 0, Soon: 1 };

/* Admin boards: the main queue plus one tab per "adminTab" in config.js */
function getBoards() {
  const tabs = {};
  for (const [key, t] of Object.entries(CFG.requestTypes)) {
    if (!t.adminTab || CFG.separateTabsOff !== false) continue;   // "New employees" tab is off for now: those requests show in the Admin queue
    const id = t.adminTab.id;
    tabs[id] ||= { id, label: t.adminTab.label, short: t.adminTab.short || t.adminTab.label, blurb: t.adminTab.blurb || "", types: [] };
    tabs[id].types.push(key);
  }
  const separate = Object.values(tabs).flatMap((b) => b.types);
  return [
    { id: "queue", label: "Admin queue", short: "Queue", blurb: "Take a request to show it's in progress, then complete it when it's done.", match: (t) => !separate.includes(t.type) },
    ...Object.values(tabs).map((b) => ({ ...b, match: (t) => b.types.includes(t.type) }))
  ];
}
let BOARDS = [];
const boardState = {};

function boardPanelHTML(b) {
  return `<div class="panel" data-panel="${b.id}">
    <div class="hero hero-compact">
      <h1 class="hero-title">${esc(b.label)}</h1>
      <p class="hero-sub">${esc(b.blurb)}</p>
    </div>
    <div class="meters">
      <button class="meter" data-filter="open"><span class="meter-num" data-count="open">0</span><span class="meter-label">Submitted</span><span class="meter-bar s-open"></span></button>
      <button class="meter" data-filter="in_progress"><span class="meter-num" data-count="in_progress">0</span><span class="meter-label">In progress</span><span class="meter-bar s-progress"></span></button>
      <button class="meter" data-filter="completed"><span class="meter-num" data-count="completed">0</span><span class="meter-label">Completed</span><span class="meter-bar s-done"></span></button>
    </div>
    <div class="section-head section-head-tools">
      <div class="seg" id="${b.id}-filter" role="tablist" aria-label="Filter ${esc(b.label)}">
        <button class="seg-btn is-active" data-filter="active">Active</button>
        <button class="seg-btn" data-filter="open">Submitted</button>
        <button class="seg-btn" data-filter="in_progress">In progress</button>
        <button class="seg-btn" data-filter="completed">Completed</button>
        <span class="seg-indicator" aria-hidden="true"></span>
      </div>
      <label class="search">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>
        <input type="search" data-board-search="${b.id}" placeholder="Search name, reference or text" aria-label="Search ${esc(b.label)}" />
      </label>
    </div>
    <ul class="tickets" id="${b.id}-list"></ul>
  </div>`;
}

function buildBoards() {
  $$("[data-board-tab]").forEach((el) => el.remove());
  $$(".panel[data-board]").forEach((el) => el.remove());
  BOARDS = qAdmin() ? getBoards() : state.isAdmin ? [{ id: "queue", label: "Team requests", short: "Team", blurb: "Everyone's requests and where they stand. View only.", readOnly: true, match: (t) => t.type !== "access_request" }] : [];
  const ind = $("#tabs .tab-indicator");
  for (const b of BOARDS) {
    boardState[b.id] = { filter: "active", search: "", archive: false };
    ind.insertAdjacentHTML("beforebegin", `<button class="tab" data-tab="${b.id}" data-board-tab><span class="tab-long">${esc(b.label)}</span><span class="tab-short">${esc(b.short)}</span> <span class="tab-count is-zero" id="${b.id}-count">0</span></button>`);
    $(".main").insertAdjacentHTML("beforeend", boardPanelHTML(b));
    $(".main").lastElementChild.dataset.board = b.id;
  }
}

function renderBoard(b) {
  const st = boardState[b.id];
  const panel = $(`.panel[data-panel="${b.id}"]`);
  const all = state.tickets.filter(b.match);
  const archived = all.filter((t) => t.archived);
  const pool = all.filter((t) => !t.archived);
  const counts = { open: 0, in_progress: 0, completed: 0 };
  pool.forEach((t) => { if (counts[t.status] !== undefined) counts[t.status]++; });
  $$("[data-count]", panel).forEach((el) => countTo(el, counts[el.dataset.count]));

  const qc = $("#" + b.id + "-count");
  if (qc.textContent !== String(counts.open)) { qc.classList.remove("bump"); void qc.offsetWidth; qc.classList.add("bump"); }
  qc.textContent = counts.open;
  qc.classList.toggle("is-zero", counts.open === 0);

  const list = $("#" + b.id + "-list");
  if (!state.loaded) { list.innerHTML = skeleton(); return; }
  panel.classList.toggle("is-archive", st.archive);
  const link = $(".archive-link", panel) || (() => { list.insertAdjacentHTML("afterend", `<button type="button" class="archive-link" data-archive-view="${b.id}"></button>`); return $(".archive-link", panel); })();
  link.innerHTML = st.archive ? `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Back to ${esc(b.id === "queue" ? "the queue" : b.label)}` : `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>Archive${archived.length ? ` · ${archived.length}` : ""}`;
  link.hidden = !st.archive && !archived.length;
  const s = lower(st.search);
  const items = (st.archive ? archived : pool)
    .filter((t) => st.archive || matchFilter(t, st.filter))
    .filter((t) => !s || lower([ref(t.id), t.title, t.createdBy?.name, t.createdBy?.email, JSON.stringify(t.fields || {})].join(" ")).includes(s))
    .sort((a, b2) => {
      if (a.status !== "completed" && b2.status !== "completed") {
        const p = (PRI[a.fields?.priority] ?? 2) - (PRI[b2.fields?.priority] ?? 2);
        if (p) return p;
      }
      return toDate(b2.createdAt) - toDate(a.createdAt);
    });
  list.innerHTML = (st.archive ? `<li class="archive-banner"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg><span><strong>Archived requests</strong> Open one to restore it.</span></li>` : "") + (items.length
    ? items.map((t, i) => row(t, i, true)).join("")
    : st.archive ? empty("The archive is empty", "Archived requests will show up here.")
    : s ? empty("No matches", "Try a name, a reference like HRA-1A2B3C, or fewer words.")
        : empty(b.id === "queue" ? "The queue is clear" : `No ${b.label.toLowerCase()} requests`, "New requests appear here the moment they're sent."));
}

function renderQueue() {
  if (!state.isAdmin) return;
  BOARDS.forEach(renderBoard);
}

function renderAll() {
  renderMine();
  renderQueue();
  flashIds.clear();
}

function countTo(el, to) {
  const from = Number(el.textContent) || 0;
  if (from === to) return;
  if (reduceMotion) { el.textContent = to; return; }
  const start = performance.now(), dur = 700;
  const step = (now) => {
    const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* --------------------------------------------------------------------------
   Tabs & segmented controls
   -------------------------------------------------------------------------- */
function moveIndicator(group) {
  const active = $(".is-active", group), ind = $(".tab-indicator, .seg-indicator", group);
  if (!active || !ind || active.hidden) return;
  ind.style.width = active.offsetWidth + "px";
  ind.style.transform = `translateX(${active.offsetLeft}px)`;
}

function setTab(tab, silent) {
  state.tab = tab;
  $$(".tab").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
  $$(".panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === tab));
  moveIndicator($("#tabs"));
  requestAnimationFrame(() => $$(".panel.is-active .seg").forEach(moveIndicator));
  if (!silent) window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

function setSeg(groupId, filter) {
  const g = $("#" + groupId);
  $$(".seg-btn", g).forEach((b) => b.classList.toggle("is-active", b.dataset.filter === filter));
  moveIndicator(g);
  if (groupId === "mine-filter") { state.mineFilter = filter; renderMine(); }
  else {
    const id = groupId.replace(/-filter$/, "");
    if (boardState[id]) boardState[id].filter = filter;
    const b = BOARDS.find((x) => x.id === id);
    if (b) renderBoard(b);
  }
}

/* --------------------------------------------------------------------------
   Overlays
   -------------------------------------------------------------------------- */
let lastFocus = null;
function openOverlay(el) {
  lastFocus = document.activeElement;
  el.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-open")));
}
function closeOverlay(el, instant) {
  if (el.hidden) return;
  if (el.id === "na") { NA.view = "list"; NA.edit = null; }
  el.classList.remove("is-open");
  const done = () => { el.hidden = true; if ($$(".overlay:not([hidden])").length === 0) document.body.style.overflow = ""; };
  instant ? done() : setTimeout(done, 240);
  if (el.id === "drawer") state.openId = null;
  if (el.id === "tr-drawer") TRS.drawerUid = null;
  if (!instant && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
function closeAll(instant) { $$(".overlay").forEach((o) => closeOverlay(o, instant)); }

/* --------------------------------------------------------------------------
   New request
   -------------------------------------------------------------------------- */
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const itemName = (it) => typeof it === "string" ? it : it.name;
const isDataField = (f) => f.type !== "heading";

function pickerHTML(f, i) {
  return `<div class="field picker" data-field="${f.name}" data-picker="${f.name}" style="--i:${i}">
    <button type="button" class="picker-head" aria-expanded="false" data-toggle-picker>
      <span class="picker-title">${esc(f.label)}</span>
      <span class="picker-count" hidden>0</span>
      <span class="picker-chev" aria-hidden="true">${CHEV}</span>
    </button>
    <div class="picker-body"><div class="picker-inner">
      <ul class="picker-rows"></ul>
      <div class="picker-add"></div>
    </div></div>
  </div>`;
}

function refreshPicker(wrap) {
  const f = findField(wrap.dataset.picker);
  const chosen = $$(".pick-row", wrap).map((r) => r.dataset.item);
  // Items with options can be added more than once (e.g. two license types); plain items only once.
  const left = f.items.filter((it) => typeof it === "object" || !chosen.includes(itemName(it)));
  $(".picker-add", wrap).innerHTML = left.length
    ? `<label class="pick-add"><span class="pick-plus" aria-hidden="true">${ICONS.plus.replace(/18/g, "14")}</span>
        <select class="pick-select" aria-label="${esc(f.addLabel || "Add")}">
          <option value="">${esc(f.addLabel || "Add an item")}</option>
          ${left.map((it) => `<option>${esc(itemName(it))}</option>`).join("")}
        </select></label>`
    : `<p class="pick-done">Everything in this section has been added.</p>`;
  const c = $(".picker-count", wrap);
  c.textContent = chosen.length;
  c.hidden = !chosen.length;
}

function addPick(wrap, name) {
  const f = findField(wrap.dataset.picker);
  const it = f.items.find((x) => itemName(x) === name);
  if (!it) return;
  const opts = typeof it === "object" && it.options;
  const li = document.createElement("li");
  li.className = "pick-row";
  li.dataset.item = name;
  li.innerHTML = `<span class="pick-name">${esc(name)}</span>
    ${opts ? `<select class="pick-value" aria-label="${esc(name)} option"><option value="">Choose an option</option>${opts.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : `<span class="pick-yes">Added</span>`}
    <button type="button" class="file-x" data-unpick aria-label="Remove ${esc(name)}">${ICONS.x}</button>`;
  $(".picker-rows", wrap).appendChild(li);
  refreshPicker(wrap);
  wrap.classList.remove("is-invalid");
  (opts ? $(".pick-value", li) : $(".pick-select", wrap))?.focus({ preventScroll: true });
}

function togglePicker(wrap, open) {
  const head = $(".picker-head", wrap);
  const now = open ?? head.getAttribute("aria-expanded") !== "true";
  head.setAttribute("aria-expanded", String(now));
  wrap.classList.toggle("is-open", now);
}

let currentType = null;
const findField = (name) => CFG.requestTypes[currentType]?.fields.find((f) => f.name === name);

function applyShowIf(form) {
  const type = CFG.requestTypes[form.dataset.type];
  type.fields.filter((f) => f.showIf).forEach((f) => {
    const wrap = $(`[data-field="${f.name}"]`, form);
    const src = form.elements[f.showIf.field];
    const show = src && src.value === f.showIf.equals;
    if (wrap.hidden === !show) return;
    wrap.hidden = !show;
    if (show) { wrap.classList.add("is-revealed"); setTimeout(() => wrap.classList.remove("is-revealed"), 500); }
  });
}

function fieldHTML(f, i) {
  if (f.type === "heading") return `<div class="form-section" style="--i:${i}"><h3>${esc(f.label)}</h3>${f.hint ? `<p>${esc(f.hint)}</p>` : ""}</div>`;
  if (f.type === "picker") return pickerHTML(f, i);
  const id = "f-" + f.name;
  const req = f.required ? "required" : "";
  const label = `<span class="field-label">${esc(f.label)}${f.required ? "" : '<span class="opt">optional</span>'}</span>`;
  let control;
  switch (f.type) {
    case "textarea":
      control = `<textarea id="${id}" name="${f.name}" ${req} placeholder="${esc(f.placeholder || "")}"></textarea>`; break;
    case "select":
      control = `<select id="${id}" name="${f.name}" ${req}>${f.required && f.options.length > 3 || f.blank ? '<option value="">Choose one</option>' : ""}${(f.options || []).map((o) => `<option>${esc(o)}</option>`).join("")}</select>`; break;
    case "chips": {
      const opts = f.optionsFrom ? (CFG[f.optionsFrom] || []) : (f.options || []);
      control = `<div class="chips" data-chips="${f.name}" role="group" aria-label="${esc(f.label)}">${opts.map((o) => `<button type="button" class="chip" aria-pressed="false" data-value="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
      return `<div class="field" data-field="${f.name}" style="--i:${i}">${label}${control}</div>`;
    }
    case "checks": {
      const locked = f.locked || [];
      control = `<div class="checks" data-checks="${f.name}" role="group" aria-label="${esc(f.label)}">${(f.options || []).map((o) => {
        const lk = locked.includes(o);
        return `<label class="check${lk ? " is-locked" : ""}"><input type="checkbox" value="${esc(o)}" ${lk ? "checked disabled" : ""} /><span class="box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></span><span>${esc(o)}</span></label>`;
      }).join("")}</div>`;
      return `<div class="field" data-field="${f.name}" style="--i:${i}">${label}${control}</div>`;
    }
    default: {
      const t = ["date", "email", "url", "tel"].includes(f.type) ? f.type : "text";
      const list = f.suggestions ? `list="${id}-list"` : "";
      control = `<input id="${id}" name="${f.name}" type="${t}" ${req} ${list} autocomplete="off" placeholder="${esc(f.placeholder || "")}" />`
        + (f.suggestions ? `<datalist id="${id}-list">${f.suggestions.map((o) => `<option value="${esc(o)}"></option>`).join("")}</datalist>` : "");
    }
  }
  const hide = f.showIf ? " hidden" : "";
  return `<label class="field" data-field="${f.name}" style="--i:${i}"${hide}>${label}${control}</label>`;
}

function swapModal(html, dir) {
  const body = $("#modal-body");
  body.innerHTML = html;
  if (dir && !reduceMotion) {
    body.classList.remove("swap-fwd", "swap-back"); void body.offsetWidth;
    body.classList.add(dir === "back" ? "swap-back" : "swap-fwd");
  }
  const m = $("#modal");
  if (m.hidden) openOverlay(m);
  else $("#modal .sheet").scrollTop = 0;
}

function openGroup(groupKey, dir) {
  const g = GROUPS[groupKey];
  const options = Object.entries(CFG.requestTypes).filter(([, t]) => t.group === groupKey && canUseType(t));
  if (!g || !options.length) return;
  pending.length = 0;
  swapModal(`
    ${backToPicker}
    <div class="modal-head">
      <span class="type-icon">${ICONS[g.icon] || ICONS.spark}</span>
      <div><h2 id="modal-title">${esc(g.label)}</h2><p>${esc(g.question || "Choose a request type.")}</p></div>
    </div>
    <div class="choices" role="list">
      ${options.map(([key, t], i) => `
        <button type="button" class="choice" data-pick="${esc(key)}" role="listitem" style="--i:${i}">
          <span class="choice-icon">${ICONS[t.icon] || ICONS.spark}</span>
          <span class="choice-text"><span class="choice-name">${esc(t.label)}</span><span class="choice-blurb">${esc(t.blurb)}</span></span>
          <span class="choice-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>
        </button>`).join("")}
    </div>`, dir);
  setTimeout(() => $(".choice")?.focus({ preventScroll: true }), 300);
}

function openNew(key, dir) {
  if (key === "picker") { openPicker(dir); return; }
  $("#modal")?.classList.remove("is-picker");
  if (key.startsWith("group:")) { openGroup(key.slice(6), dir); return; }
  const type = CFG.requestTypes[key];
  if (!canUseType(type)) return;
  pending.length = 0;
  const back = type.group && GROUPS[type.group]
    ? `<button type="button" class="back-link" data-new="group:${esc(type.group)}" data-dir="back"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>${esc(GROUPS[type.group].label)}</button>`
    : backToPicker;
  swapModal(`
    ${back}
    <div class="modal-head">
      <span class="type-icon">${ICONS[type.icon] || ICONS.spark}</span>
      <div><h2 id="modal-title">${esc(type.label)}</h2><p>${esc(type.blurb)}</p></div>
    </div>
    <form class="modal-form" id="new-form" data-type="${esc(key)}" novalidate>
      ${type.fields.map(fieldHTML).join("")}
      ${dropzoneHTML(type.fields.length)}
      <p class="form-error" id="new-error" role="alert"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Cancel</button>
        <button type="submit" class="btn btn-primary"><span class="btn-text">Send request</span><span class="spinner" aria-hidden="true"></span></button>
      </div>
    </form>`, dir);
  currentType = key;
  const form = $("#new-form");
  $$("[data-picker]", form).forEach(refreshPicker);
  applyShowIf(form);
  setTimeout(() => $("#new-form input, #new-form textarea")?.focus({ preventScroll: true }), 350);
}

async function submitNew(form) {
  const key = form.dataset.type, type = CFG.requestTypes[key];
  if (!canUseType(type)) return;
  const data = {};
  let firstBad = null;

  for (const f of type.fields.filter(isDataField)) {
    const wrap = $(`[data-field="${f.name}"]`, form);
    if (wrap.hidden) { data[f.name] = ""; continue; }
    let v, bad = false;
    if (f.type === "chips") v = $$(`.chip[aria-pressed="true"]`, wrap).map((c) => c.dataset.value);
    else if (f.type === "checks") v = $$("input:checked", wrap).map((c) => c.value);
    else if (f.type === "picker") {
      v = $$(".pick-row", wrap).map((r) => {
        const sel = $(".pick-value", r);
        if (sel && !sel.value) { bad = true; sel.classList.add("is-missing"); }
        return sel ? `${r.dataset.item}: ${sel.value}` : r.dataset.item;
      }).filter((x, i, arr) => arr.indexOf(x) === i);
      if (bad) togglePicker(wrap, true);
    }
    else v = String(form.elements[f.name].value || "").trim();
    data[f.name] = v;
    bad = bad || (f.required && (Array.isArray(v) ? v.length === 0 : !v));
    wrap.classList.remove("is-invalid");
    if (bad) { void wrap.offsetWidth; wrap.classList.add("is-invalid"); firstBad ||= wrap; }
  }
  if (firstBad) {
    $("#new-error").textContent = $(".is-missing", firstBad) ? "Choose an option for each item you added, or remove it." : "Fill in the highlighted fields to send this request.";
    ($(".is-missing, input, textarea, select, .chip", firstBad))?.focus();
    firstBad.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    return;
  }

  showReview(form, data);
}

/* ---- review step: show what will be sent before sending ---- */
function reviewRowsHTML(type, data) {
  return type.fields.filter(isDataField).map((f) => {
    const v = displayValue(f, data[f.name]);
    if (!v) return "";
    return `<div class="detail${f.type === "picker" ? " detail-list" : ""}"><dt>${esc(f.label)}</dt><dd>${esc(v)}</dd></div>`;
  }).join("");
}

function showReview(form, data) {
  const type = CFG.requestTypes[form.dataset.type];
  const files = pending.length
    ? `<h3 class="drawer-h">Attachments</h3><ul class="files review-files">${pending.map((f) => fileItemHTML(f, false)).join("")}</ul>`
    : "";
  const mail = type.emailTo ? `<p class="sent-note">${ICONS.mail}${OUTLOOK ? `After you confirm, your email app opens with these details addressed to ${esc(type.emailTo)}, ready for you to check and send.` : `These details will also be emailed to ${esc(type.emailTo)}.`}</p>` : "";
  const view = document.createElement("div");
  view.className = "review";
  view.id = "review";
  view.innerHTML = `
    <div class="review-head">
      <h3>Check everything before sending</h3>
      <p>Select Edit to change anything. Nothing is sent until you select Confirm and send.</p>
    </div>
    <dl class="details review-details">${reviewRowsHTML(type, data)}</dl>
    ${files}
    ${mail}
    <p class="form-error" id="review-error" role="alert"></p>
    <div class="modal-actions">
      <button type="button" class="btn btn-ghost" data-review-edit>Edit</button>
      <button type="button" class="btn btn-primary" data-confirm-send><span class="btn-text">Confirm and send</span><span class="spinner" aria-hidden="true"></span></button>
    </div>`;
  form.hidden = true;
  $(".back-link", $("#modal-body"))?.setAttribute("hidden", "");
  form.after(view);
  reviewData = data;
  $("#modal .sheet").scrollTop = 0;
  if (!reduceMotion) { const b = $("#modal-body"); b.classList.remove("swap-fwd", "swap-back"); void b.offsetWidth; b.classList.add("swap-fwd"); }
  setTimeout(() => $("[data-confirm-send]", view)?.focus({ preventScroll: true }), 250);
}
let reviewData = null;

function editFromReview() {
  $("#review")?.remove();
  const form = $("#new-form");
  form.hidden = false;
  $(".back-link", $("#modal-body"))?.removeAttribute("hidden");
  const b = $("#modal-body"); b.classList.remove("swap-fwd", "swap-back"); void b.offsetWidth; if (!reduceMotion) b.classList.add("swap-back");
  $("#modal .sheet").scrollTop = 0;
}

async function sendNew() {
  const form = $("#new-form"), view = $("#review");
  if (!form || !view || !reviewData) return;
  const data = reviewData;
  const key = form.dataset.type, type = CFG.requestTypes[key];
  const btn = $("[data-confirm-send]", view);
  if (btn.classList.contains("is-loading")) return;
  $("[data-review-edit]", view).disabled = true;
  btn.classList.add("is-loading");
  const by = state.user.name;
  try {
    const id = await state.store.create({
      type: key,
      title: type.title(data).slice(0, 160),
      fields: data,
      status: "open",
      createdBy: { uid: state.user.uid, email: state.user.email, name: state.user.name },
      assignee: null,
      attachments: [],
      history: [{ status: "open", at: new Date().toISOString(), by }]
    });
    flashIds.add(id);
    renderAll();

    let uploadNote = "";
    if (pending.length) {
      const bar = showUploadProgress(view, btn);
      try {
        await uploadFiles(id, pending.slice(), (k) => bar(k));
      } catch (e) {
        console.error(e);
        uploadNote = `<p class="warn">The request was sent, but the attachments didn't upload${e?.code === "demo-quota" ? " (demo storage in this browser is full)" : ""}. Open the request and select Add files to try again.</p>`;
      }
      pending.length = 0;
    }
    let emailNote = "";
    if (type.emailTo) {
      $(".btn-text", btn).textContent = OUTLOOK ? "Opening email" : "Sending email";
      const r = await emailRequest(id);
      const draftBtns = `<div class="draft-actions"><button type="button" class="btn-mini" data-draft="${esc(id)}">${ICONS.mail}Open email again</button><button type="button" class="btn-mini" data-copy-details="${esc(id)}">Copy details</button></div>`;
      if (r.startsWith?.("opened")) emailNote = `<div class="sent-note draft-note">${ICONS.mail}<span>${
        r === "opened" ? `Your email app should now be open with a message to <strong>${esc(type.emailTo)}</strong>. Check the details and click <strong>Send</strong>.`
        : r === "opened-copied" ? `Your email app should now be open with a message to <strong>${esc(type.emailTo)}</strong>. The details were too long for one link, so they're copied: click in the message, paste (Ctrl+V), check, and click <strong>Send</strong>.`
        : `Your email app should now be open with a message to <strong>${esc(type.emailTo)}</strong>. Select Copy details below, paste into the message, and click <strong>Send</strong>.`
      }<br>Nothing opened? Use the button below.${draftBtns}</span></div>`;
      else emailNote = r === "sent"
        ? `<p class="sent-note">${ICONS.mail}The details were emailed to ${esc(type.emailTo)}.</p>`
        : r === "not-configured"
          ? `<p class="sent-note">${ICONS.mail}Email isn't set up yet, so nothing was sent to ${esc(type.emailTo)}. An admin can send it from the request once it is.</p>`
          : `<p class="warn">The request was sent, but the email to ${esc(type.emailTo)} didn't go through. An admin can resend it from the request.</p>`;
    }
    $("#modal-body").innerHTML = `
      <div class="success">
        <svg viewBox="0 0 90 90" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle class="ring" cx="45" cy="45" r="38"/><path class="tick" d="M29 46l11 11 22-24"/>
        </svg>
        <h2 id="modal-title">Request sent</h2>
        <p>Your reference is <strong>${ref(id)}</strong>. You'll see it move to in progress as soon as someone takes it.</p>
        ${uploadNote}
        ${emailNote}
        <button class="btn btn-primary" data-close>Done</button>
      </div>`;
    if (state.mineFilter === "completed") setSeg("mine-filter", "active");
    if (state.tab !== "mine") setTab("mine");
  } catch (e) {
    console.error(e);
    btn.classList.remove("is-loading");
    $("[data-review-edit]", view).disabled = false;
    $("#review-error").textContent = e?.code === "permission-denied"
      ? "Your account isn't allowed to send requests. Ask an admin to add you."
      : "The request didn't send. Check your connection and try again.";
  }
}

/* --------------------------------------------------------------------------
   Attachments
   Files are stored in Firestore (tickets/{id}/chunks) as base64 pieces under
   the 1 MB document limit, so the free Firebase plan is enough.
   -------------------------------------------------------------------------- */
const ATT = Object.assign({ maxFiles: 8, maxSizeMB: 5 }, CFG.attachments || {});
const CHUNK = 750000;                 // base64 characters per Firestore document
const pending = [];                   // files staged in the new-request form
const fileCache = new Map();          // ticketId/fileId -> object URL
const touch = matchMedia("(pointer: coarse)").matches;

const newId = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const fmtSize = (b) => b < 1024 ? b + " B" : b < 1048576 ? Math.round(b / 1024) + " KB" : (b / 1048576).toFixed(1) + " MB";
const isImage = (t) => /^image\/(png|jpe?g|webp|gif|bmp)$/i.test(t || "");
const extOf = (n) => (String(n).match(/\.([a-z0-9]{1,5})$/i)?.[1] || "file").toUpperCase();
const blobToDataURL = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });

function loadImage(blob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); rej(e); };
    img.src = url;
  });
}
async function resize(blob, max, type = "image/jpeg", q = 0.85) {
  const img = await loadImage(blob);
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, type, q));
}

async function prepareFile(file) {
  let blob = file, type = file.type || "application/octet-stream";
  let name = file.name && file.name !== "image.png" ? file.name : `Screenshot ${new Date().toLocaleString().replace(/[/:]/g, "-")}.png`;
  // Large photos and screenshots are scaled down so they upload fast and stay under the size limit.
  if (isImage(type) && !/gif/i.test(type) && file.size > 1.2 * 1048576) {
    blob = await resize(file, 2200, "image/jpeg", 0.86);
    type = "image/jpeg";
    name = name.replace(/\.[a-z0-9]+$/i, "") + ".jpg";
  }
  if (blob.size > ATT.maxSizeMB * 1048576) throw { code: "too-big", name };
  let thumb = null;
  if (isImage(type)) { try { thumb = await blobToDataURL(await resize(blob, 360, "image/jpeg", 0.72)); } catch {} }
  return { id: newId(), blob, name, type, size: blob.size, thumb };
}

async function uploadFiles(ticketId, files, onProgress) {
  const total = files.reduce((n, f) => n + f.size, 0) || 1;
  let done = 0;
  const metas = [];
  for (const f of files) {
    const b64 = (await blobToDataURL(f.blob)).split(",")[1] || "";
    const n = Math.max(1, Math.ceil(b64.length / CHUNK));
    for (let i = 0; i < n; i++) {
      await state.store.putChunk(ticketId, `${f.id}_${i}`, b64.slice(i * CHUNK, (i + 1) * CHUNK));
      done += f.size / n;
      onProgress?.(done / total);
    }
    metas.push({ id: f.id, name: f.name, type: f.type, size: f.size, chunks: n, thumb: f.thumb || null, by: state.user.name, at: new Date().toISOString() });
  }
  await state.store.addAttachments(ticketId, metas);
  return metas;
}

async function fetchFile(ticketId, a) {
  const key = ticketId + "/" + a.id;
  if (fileCache.has(key)) return fileCache.get(key);
  const parts = await Promise.all(Array.from({ length: a.chunks || 1 }, (_, i) => state.store.getChunk(ticketId, `${a.id}_${i}`)));
  const bin = atob(parts.join(""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: a.type }));
  fileCache.set(key, url);
  return url;
}

async function downloadAttachment(ticketId, a, btn) {
  btn?.classList.add("is-loading");
  try {
    const url = await fetchFile(ticketId, a);
    const link = Object.assign(document.createElement("a"), { href: url, download: a.name });
    document.body.appendChild(link); link.click(); link.remove();
  } catch (e) {
    console.error(e);
    toast("That file couldn't be loaded. It may have been removed.", "#E2632B");
  } finally { btn?.classList.remove("is-loading"); }
}

/* ---- staging in the new-request form ---- */
function dropzoneHTML(i) {
  const hint = touch ? "Take a photo or choose files." : "Drag files here, browse, or paste a screenshot (Ctrl+V).";
  return `<div class="field" data-field="__files" style="--i:${i}">
    <span class="field-label">Attachments<span class="opt">optional, up to ${ATT.maxFiles} files, ${ATT.maxSizeMB} MB each</span></span>
    <div class="drop" tabindex="0" role="button" aria-label="Add attachments">
      <input type="file" multiple hidden class="drop-input" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx,.zip,.msg,.eml" />
      <span class="drop-icon">${ICONS.upload}</span>
      <span class="drop-text"><strong>${touch ? "Add files" : "Add files or screenshots"}</strong><span>${hint}</span></span>
    </div>
    <ul class="files" id="pending-files"></ul>
  </div>`;
}

function fileItemHTML(f, removable) {
  const preview = f.thumb ? `<img src="${f.thumb}" alt="" />` : `<span class="file-ext">${esc(extOf(f.name))}</span>`;
  return `<li class="file" data-file="${esc(f.id)}">
    <span class="file-prev">${preview}</span>
    <span class="file-meta"><span class="file-name">${esc(f.name)}</span><span class="file-size">${fmtSize(f.size)}</span></span>
    ${removable ? `<button type="button" class="file-x" data-unstage="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">${ICONS.x}</button>` : ""}
  </li>`;
}

function renderPending() {
  const ul = $("#pending-files");
  if (ul) ul.innerHTML = pending.map((f) => fileItemHTML(f, true)).join("");
}

async function stage(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  const room = ATT.maxFiles - pending.length;
  if (room <= 0) { toast(`You can attach up to ${ATT.maxFiles} files.`, "#E2632B"); return; }
  if (files.length > room) toast(`Only ${room} more file${room > 1 ? "s" : ""} can be added.`, "#E2632B");
  for (const file of files.slice(0, room)) {
    try { pending.push(await prepareFile(file)); renderPending(); }
    catch (e) { toast(e?.code === "too-big" ? `${e.name} is over ${ATT.maxSizeMB} MB. Compress it or share a link instead.` : `${file.name || "That file"} couldn't be added.`, "#E2632B"); }
  }
  $('[data-field="__files"]')?.classList.remove("is-invalid");
}

function showUploadProgress(form, btn) {
  const wrap = document.createElement("div");
  wrap.className = "upload";
  wrap.innerHTML = `<span class="upload-label">Uploading attachments</span><span class="upload-track"><span class="upload-fill"></span></span>`;
  $(".modal-actions", form).before(wrap);
  $(".btn-text", btn).textContent = "Uploading";
  return (k) => { $(".upload-fill", wrap).style.width = Math.round(k * 100) + "%"; };
}

/* ---- drawer section ---- */
function canAttach(t) { return qAdmin() || t.createdBy?.uid === state.user.uid; }

function attachmentsHTML(t) {
  const list = t.attachments || [];
  if (!list.length && !canAttach(t)) return "";
  const imgs = list.filter((a) => a.thumb);
  const docs = list.filter((a) => !a.thumb);
  return `<div class="att">
    <div class="att-head">
      <h3 class="drawer-h">Attachments${list.length ? ` <span class="att-count">${list.length}</span>` : ""}</h3>
      ${canAttach(t) && list.length < ATT.maxFiles * 3 ? `<button type="button" class="btn-mini" data-addfiles>${ICONS.clip}Add files</button>
        <input type="file" multiple hidden id="drawer-files" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx,.zip,.msg,.eml" />` : ""}
    </div>
    <div class="upload" id="drawer-upload" hidden><span class="upload-label">Uploading</span><span class="upload-track"><span class="upload-fill"></span></span></div>
    ${imgs.length ? `<div class="att-grid">${imgs.map((a) => `
      <button type="button" class="att-thumb" data-view="${esc(a.id)}" aria-label="View ${esc(a.name)}"><img src="${a.thumb}" alt="" loading="lazy" /></button>`).join("")}</div>` : ""}
    ${docs.length ? `<ul class="files">${docs.map((a) => `
      <li class="file">
        <span class="file-prev"><span class="file-ext">${esc(extOf(a.name))}</span></span>
        <span class="file-meta"><span class="file-name">${esc(a.name)}</span><span class="file-size">${fmtSize(a.size)}, added by ${esc(a.by || "")}</span></span>
        <button type="button" class="btn-mini" data-dl="${esc(a.id)}"><span class="btn-text">Download</span><span class="spinner" aria-hidden="true"></span></button>
      </li>`).join("")}</ul>` : ""}
    ${!list.length ? `<p class="att-empty">No files yet. Add screenshots or documents that help explain the request.</p>` : ""}
  </div>`;
}

async function addFilesToTicket(fileList) {
  const t = state.tickets.find((x) => x.id === state.openId);
  if (!t || !fileList.length) return;
  const room = ATT.maxFiles;
  const prepared = [];
  for (const file of [...fileList].slice(0, room)) {
    try { prepared.push(await prepareFile(file)); }
    catch (e) { toast(e?.code === "too-big" ? `${e.name} is over ${ATT.maxSizeMB} MB.` : `${file.name} couldn't be added.`, "#E2632B"); }
  }
  if (!prepared.length) return;
  const box = $("#drawer-upload");
  if (box) box.hidden = false;
  try {
    await uploadFiles(t.id, prepared, (k) => { const f = $("#drawer-upload .upload-fill"); if (f) f.style.width = Math.round(k * 100) + "%"; });
    toast(`${prepared.length} file${prepared.length > 1 ? "s" : ""} added to ${ref(t.id)}`, "var(--s-done)");
  } catch (e) {
    console.error(e);
    toast(e?.code === "demo-quota" ? "Demo storage in this browser is full. Delete a request to free space." : "The files didn't upload. Check your connection and try again.", "#E2632B");
  } finally { const b = $("#drawer-upload"); if (b) b.hidden = true; }
}

/* ---- image viewer ---- */
const viewer = { ticketId: null, list: [], i: 0 };
async function openViewer(ticketId, attId) {
  const t = state.tickets.find((x) => x.id === ticketId);
  viewer.ticketId = ticketId;
  viewer.list = (t?.attachments || []).filter((a) => a.thumb);
  viewer.i = Math.max(0, viewer.list.findIndex((a) => a.id === attId));
  const lb = $("#lightbox");
  if (lb.hidden) openOverlay(lb);
  showViewerImage();
}
async function showViewerImage() {
  const a = viewer.list[viewer.i];
  if (!a) return;
  const img = $("#lb-img");
  $("#lb-name").textContent = a.name;
  $("#lb-count").textContent = viewer.list.length > 1 ? `${viewer.i + 1} of ${viewer.list.length}` : "";
  $$(".lb-nav").forEach((b) => b.hidden = viewer.list.length < 2);
  img.src = a.thumb;
  img.classList.add("is-loading");
  try {
    const url = await fetchFile(viewer.ticketId, a);
    if (viewer.list[viewer.i] === a) img.src = url;
  } catch { toast("The full-size image couldn't be loaded.", "#E2632B"); }
  img.classList.remove("is-loading");
}
function stepViewer(d) {
  if (viewer.list.length < 2) return;
  viewer.i = (viewer.i + d + viewer.list.length) % viewer.list.length;
  showViewerImage();
}

/* --------------------------------------------------------------------------
   Confirm dialog
   -------------------------------------------------------------------------- */
function confirmDialog({ title, body, confirm, danger = true }) {
  return new Promise((resolve) => {
    const el = $("#confirm");
    $("#confirm-title").textContent = title;
    $("#confirm-text").innerHTML = body;
    const ok = $("#confirm-ok");
    ok.className = "btn " + (danger ? "btn-danger-solid" : "btn-primary");
    $(".btn-text", ok).textContent = confirm;
    ok.classList.remove("is-loading");
    openOverlay(el);
    setTimeout(() => $("#confirm-cancel").focus(), 60);
    const finish = (v) => { cleanup(); resolve(v); };
    const onOk = () => finish(true);
    const onCancel = (e) => { if (e.type === "keydown" && e.key !== "Escape") return; finish(false); closeOverlay(el); };
    const onBackdrop = (e) => { if (e.target === el) { finish(false); closeOverlay(el); } };
    function cleanup() {
      ok.removeEventListener("click", onOk);
      $("#confirm-cancel").removeEventListener("click", onCancel);
      el.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onCancel);
    }
    ok.addEventListener("click", onOk);
    $("#confirm-cancel").addEventListener("click", onCancel);
    el.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onCancel);
  });
}

/* Offboarding: per-system checklist on the ticket; every tick is written to the ticket history (audit trail) */
function checklistHTML(t) {
  const items = CFG.requestTypes[t.type]?.checklist; if (!items?.length) return "";
  const done = t.checklist || {}, n = items.filter((i) => done[i]).length, all = n === items.length;
  return `<section class="ob">
    <div class="ob-head"><h3 class="drawer-h">Access removed</h3><span class="ob-count${all ? " is-done" : ""}">${n} of ${items.length}</span></div>
    <div class="ob-bar"><span style="width:${Math.round(n / items.length * 100)}%"></span></div>
    <div class="ob-list">${items.map((i) => `<button type="button" class="ob-item${done[i] ? " is-on" : ""}" ${qAdmin() ? `data-ob="${esc(i)}"` : "disabled"} aria-pressed="${Boolean(done[i])}">
      <span class="st-box"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span class="ob-name">${esc(i)}</span>${done[i] ? `<small>${esc(done[i].by?.split(" ")[0] || "")} · ${esc(new Date(done[i].at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}</small>` : ""}</button>`).join("")}</div>
    ${all && t.status !== "completed" ? `<p class="ob-ready">All access removed. Mark the request as completed when you're done.</p>` : ""}
  </section>`;
}
/* Conversation on a request: the requester and admins talk without changing the status */
function convoHTML(t) {
  const mine = (c) => c.byUid === state.user.uid, list = t.comments || [];
  const canPost = qAdmin() || t.createdBy?.uid === state.user.uid;
  return `<section class="cv">
    <h3 class="drawer-h">Conversation${list.length ? ` <span class="cv-n">${list.length}</span>` : ""}</h3>
    <div class="cv-list">${list.length ? list.map((c, i) => `<div class="cv-msg${mine(c) ? " is-mine" : ""}" style="--i:${Math.min(i, 10)}">
        ${mine(c) ? "" : `<span class="cv-av">${avatarInner(c.by || "?", c.byUid, c.byEmail)}</span>`}
        <div class="cv-bubble"><div class="cv-meta"><strong>${esc(mine(c) ? "You" : c.by || "Someone")}</strong>${c.admin && !mine(c) ? `<span class="cv-tag">Admin</span>` : ""}<span>${esc(new Date(c.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}</span></div><p>${esc(c.text)}</p></div>
      </div>`).join("") : `<p class="cv-empty">No messages yet. Ask a question or add details here; the status doesn't change.</p>`}</div>
    ${canPost ? `<div class="cv-add"><textarea id="cv-text" rows="1" maxlength="2000" placeholder="${qAdmin() && t.createdBy?.uid !== state.user.uid ? `Message ${esc((t.createdBy?.name || "the requester").split(" ")[0])}` : "Add details or reply"}"></textarea><button type="button" class="cv-send" data-cv-send aria-label="Send message"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></div>` : ""}
  </section>`;
}
async function sendComment() {
  const t = state.tickets.find((x) => x.id === state.openId), ta = $("#cv-text"); if (!t || !ta) return;
  const text = ta.value.trim(); if (!text) { ta.focus(); return; }
  const c = { id: Math.random().toString(36).slice(2, 10), text: text.slice(0, 2000), by: state.user.name, byUid: state.user.uid, byEmail: state.user.email, admin: Boolean(state.isAdmin), at: new Date().toISOString() };
  t.comments = [...(t.comments || []), c]; ta.value = ""; renderDrawer();
  requestAnimationFrame(() => { const l = $(".cv-list"); if (l) l.scrollTop = l.scrollHeight; $("#cv-text")?.focus(); });
  try { await state.store.addComment(t.id, c); }
  catch (e) { console.error(e); t.comments = t.comments.filter((x) => x !== c); renderDrawer(); toast(e?.code === "permission-denied" ? "Sending is blocked. Publish the latest firestore.rules." : "Couldn't send. Check your connection.", "#E2632B"); }
}
async function toggleChecklist(item) {
  const t = state.tickets.find((x) => x.id === state.openId); if (!t || !qAdmin()) return;
  const cl = { ...(t.checklist || {}) }; const on = !cl[item];
  if (on) cl[item] = { by: state.user.name, at: new Date().toISOString() }; else delete cl[item];
  t.checklist = cl; renderDrawer();
  try { await state.store.update(t.id, { checklist: cl }, { status: t.status, by: state.user.name, at: new Date().toISOString(), note: `${on ? "Access removed" : "Unticked"}: ${item}` }); }
  catch (e) { console.error(e); toast("Couldn't save. Check your connection.", "#E2632B"); }
}

async function archiveTicket(on) {
  const t = state.tickets.find((x) => x.id === state.openId);
  if (!t || !qAdmin()) return;
  const now = new Date().toISOString();
  try {
    await state.store.update(t.id, { archived: on, archivedAt: on ? now : null, archivedBy: on ? state.user.name : null },
      { status: t.status, by: state.user.name, at: now, note: on ? "Archived" : "Restored from archive" });
    closeOverlay($("#drawer"));
    toast(on ? `${ref(t.id)} archived` : `${ref(t.id)} restored`, on ? "var(--muted)" : "var(--s-done)");
  } catch (e) {
    console.error(e);
    toast("That didn't save. Check your connection and try again.", "#E2632B");
  }
}

async function deleteTicket() {
  const t = state.tickets.find((x) => x.id === state.openId);
  if (!t) return;
  const n = t.attachments?.length || 0;
  const yes = await confirmDialog({
    title: "Delete this request?",
    body: `<strong>${ref(t.id)}</strong> “${esc(t.title)}” will be permanently deleted${n ? `, along with its ${n} attachment${n > 1 ? "s" : ""}` : ""}. This can’t be undone.`,
    confirm: "Delete permanently"
  });
  if (!yes) return;
  const ok = $("#confirm-ok");
  ok.classList.add("is-loading");
  try {
    await state.store.remove(t);
    closeOverlay($("#confirm"));
    closeOverlay($("#drawer"));
    toast(`${ref(t.id)} deleted`, "var(--muted)");
  } catch (e) {
    console.error(e);
    ok.classList.remove("is-loading");
    closeOverlay($("#confirm"));
    toast(e?.code === "permission-denied" ? "This request can't be deleted until it's completed." : "The request wasn't deleted. Check your connection and try again.", "#E2632B");
  }
}

/* --------------------------------------------------------------------------
   Email (EmailJS) — request types with "emailTo" in config.js send their
   details by email when submitted. Admins can resend from the request.
   -------------------------------------------------------------------------- */
const MAIL = CFG.email || {};
const mailReady = () => Boolean(MAIL.publicKey && MAIL.serviceId && MAIL.templateId);
let emailjsLib = null;

function loadEmailJS() {
  if (window.emailjs) return Promise.resolve(window.emailjs);
  if (emailjsLib) return emailjsLib;
  emailjsLib = new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js";
    sc.onload = () => { window.emailjs.init({ publicKey: MAIL.publicKey }); res(window.emailjs); };
    sc.onerror = () => { emailjsLib = null; rej(new Error("EmailJS failed to load")); };
    document.head.appendChild(sc);
  });
  return emailjsLib;
}

function displayValue(f, v) {
  if (Array.isArray(v)) v = v.join(f.type === "picker" ? "\n" : ", ");
  if (f.type === "url" && v && !/^https?:\/\//i.test(v)) v = "https://" + v;
  if (f.type === "date" && v) v = new Date(v + "T00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  return v;
}

function emailParams(t) {
  const type = CFG.requestTypes[t.type];
  const rows = [["Reference", ref(t.id)], ["Requested by", `${t.createdBy?.name} (${t.createdBy?.email})`]]
    .concat(type.fields.filter(isDataField)
      .filter((f) => !(f.type === "picker" || f.showIf) || displayValue(f, t.fields?.[f.name]))
      .map((f) => [f.label, displayValue(f, t.fields?.[f.name]) || "Not provided"]));
  const n = t.attachments?.length || 0;
  const base = (MAIL.siteUrl || location.href.split("#")[0]).replace(/index\.html$/, "").replace(/\/?$/, "/");
  const link = base + "#r-" + t.id;
  return {
    to_email: type.emailTo,
    reply_to: t.createdBy?.email || "",
    subject: `${typeLabel(t.type)}: ${t.title.replace(/^New employee:\s*/i, "")} (${ref(t.id)})`,
    request_type: typeLabel(t.type),
    reference: ref(t.id),
    requested_by: t.createdBy?.name || "",
    requested_by_email: t.createdBy?.email || "",
    submitted_at: toDate(t.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
    details_text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
    details_html: rows.map(([k, v], i) =>
      `<tr><td style="padding:10px 14px;border-top:${i ? "1px solid #E4EBF5" : "0"};color:#62789A;font-size:13px;width:38%;vertical-align:top">${esc(k)}</td>` +
      `<td style="padding:10px 14px;border-top:${i ? "1px solid #E4EBF5" : "0"};color:#0A1E3F;font-size:14px;font-weight:600;white-space:pre-wrap">${esc(v)}</td></tr>`).join(""),
    attachments_note: n ? `${n} attachment${n > 1 ? "s are" : " is"} saved with the request.` : "",
    request_link: link,
    logo_url: base + "assets/logo.png"
  };
}

const OUTLOOK = (MAIL.method || "outlook") === "outlook";
const MAILTO_LIMIT = 1900;   // some email apps cut off longer mailto links

function plainBody(t) {
  const type = CFG.requestTypes[t.type];
  const p = emailParams(t);
  const lines = [`${p.request_type} (${p.reference})`, `Submitted by ${p.requested_by} on ${p.submitted_at}`, ""];
  for (const f of type.fields.filter(isDataField)) {
    const v = t.fields?.[f.name];
    if (f.type === "picker") {
      if (Array.isArray(v) && v.length) { lines.push("", `${f.label}:`); v.forEach((x) => lines.push(`  - ${x}`)); }
      continue;
    }
    const dv = displayValue(f, v);
    if (dv) lines.push(`${f.label}: ${dv}`);
  }
  if (p.attachments_note) lines.push("", p.attachments_note);
  lines.push("", `Open in Request Center: ${p.request_link}`);
  return lines.join("\n");
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch { return false; }
}

// Opens the person's email app with everything filled in. Returns "opened" or "opened-copied" (body too long, copied instead).
async function openDraft(t) {
  const type = CFG.requestTypes[t.type];
  const p = emailParams(t);
  const full = plainBody(t);
  let body = full, mode = "opened";
  const enc = (s) => encodeURIComponent(s).replace(/%20/g, "%20");
  const build = (b) => `mailto:${encodeURIComponent(type.emailTo).replace(/%40/g, "@")}?subject=${enc(p.subject)}&body=${enc(b)}`;
  if (build(full).length > MAILTO_LIMIT) {
    const copied = await copyText(full);
    body = copied
      ? `The full details of ${p.reference} are copied to the clipboard.\nClick here and paste them (Ctrl+V), then send.\n\n`
      : `Some email apps can't take the full details in one link.\nOpen ${p.request_link} and select Copy details, then paste them here.\n\n`;
    mode = copied ? "opened-copied" : "opened-short";
  }
  const a = Object.assign(document.createElement("a"), { href: build(body) });
  document.body.appendChild(a); a.click(); a.remove();
  await state.store.setEmailStatus(t.id, { sent: true, method: "outlook", to: type.emailTo, at: new Date().toISOString(), by: state.user.name }).catch(() => {});
  return mode;
}

async function emailRequest(id) {
  const t = state.tickets.find((x) => x.id === id);
  const type = t && CFG.requestTypes[t.type];
  if (!t || !type?.emailTo) return "skipped";
  if (OUTLOOK) return openDraft(t);
  if (!mailReady()) return "not-configured";
  try {
    const lib = await loadEmailJS();
    await lib.send(MAIL.serviceId, MAIL.templateId, emailParams(t));
    await state.store.setEmailStatus(id, { sent: true, to: type.emailTo, at: new Date().toISOString(), by: state.user.name }).catch(() => {});
    return "sent";
  } catch (e) {
    console.error("Email failed", e);
    await state.store.setEmailStatus(id, { sent: false, to: type.emailTo, at: new Date().toISOString(), by: state.user.name }).catch(() => {});
    return "failed";
  }
}

function emailHTML(t) {
  const type = CFG.requestTypes[t.type];
  if (!type?.emailTo) return "";
  const st = t.emailStatus;
  const line = !st ? `Not emailed yet. Details go to ${esc(type.emailTo)}.`
    : st.method === "outlook" ? `Email to ${esc(st.to)} was opened in ${esc(st.by || "someone")}'s email app on ${fullDate(st.at)}.`
    : st.sent ? `Emailed to ${esc(st.to)} on ${fullDate(st.at)}.`
    : `The email to ${esc(st.to)} didn't go through on ${fullDate(st.at)}.`;
  const cls = st?.sent ? "is-sent" : st ? "is-failed" : "";
  return `<div class="mailbox ${cls}">
    <span class="mailbox-icon">${ICONS.mail}</span>
    <span class="mailbox-text">${line}</span>
    ${OUTLOOK && canAttach(t)
      ? `<span class="mailbox-btns"><button type="button" class="btn-mini" data-draft="${esc(t.id)}">${st ? "Open email again" : "Open email"}</button><button type="button" class="btn-mini" data-copy-details="${esc(t.id)}">Copy details</button></span>`
      : qAdmin() ? `<button type="button" class="btn-mini" data-resend><span class="btn-text">${st?.sent ? "Send again" : "Send email"}</span><span class="spinner" aria-hidden="true"></span></button>` : ""}
  </div>`;
}

async function resendEmail(btn) {
  const id = state.openId;
  if (!mailReady()) { toast("Email isn't set up yet. Add your EmailJS keys to config.js.", "#E2632B"); return; }
  btn.classList.add("is-loading");
  const r = await emailRequest(id);
  btn.classList.remove("is-loading");
  toast(r === "sent" ? `Details emailed for ${ref(id)}` : "The email didn't go through. Check the EmailJS settings and try again.", r === "sent" ? "var(--s-done)" : "#E2632B");
  renderDrawer();
}

/* --------------------------------------------------------------------------
   Drawer (request details + admin actions)
   -------------------------------------------------------------------------- */
function openTicket(id) {
  state.openId = id;
  renderDrawer();
  openOverlay($("#drawer"));
}

function renderDrawer() {
  const t = state.tickets.find((x) => x.id === state.openId);
  if (!t) { closeOverlay($("#drawer")); return; }
  const type = CFG.requestTypes[t.type];

  const rows = (type?.fields || []).filter(isDataField).map((f) => {
    const v = displayValue(f, t.fields?.[f.name]);
    return v ? `<div class="detail${f.type === "picker" ? " detail-list" : ""}"><dt>${esc(f.label)}</dt><dd>${esc(v)}</dd></div>` : "";
  }).join("");

  const history = (t.history || []).slice().reverse().map((h) => `
    <li style="--sc:${STATUS[h.status]?.color || "var(--navy)"}">
      <strong>${esc(STATUS[h.status]?.label || h.status)}</strong> by ${esc(h.by || "")}
      <div class="when">${fullDate(h.at)}</div>
      ${h.note ? `<span class="note">${esc(h.note)}</span>` : ""}
    </li>`).join("");

  let admin = "";
  if (qAdmin()) {
    const actions = {
      open:        `<button class="btn btn-primary" data-set="in_progress">Take request</button><button class="btn btn-success" data-set="completed">Complete</button>`,
      in_progress: `<button class="btn btn-success" data-set="completed">Complete</button><button class="btn btn-ghost" data-set="open">Move back to submitted</button>`,
      completed:   t.archived
        ? `<button class="btn btn-primary" data-archive="0">Restore from archive</button>`
        : `<button class="btn btn-ghost" data-set="in_progress">Reopen</button><button class="btn btn-ghost btn-archive" data-archive="1"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>Archive</button>`
    }[t.status];
    admin = `
      <div class="admin-box">
        <div class="admin-actions">${actions}</div>
      </div>`;
  }


  $("#drawer-body").innerHTML = `
    <div class="drawer-top">
      <span class="pill" data-status="${t.status}">${STATUS[t.status].label}</span>${t.archived ? `<span class="pill pill-archived">Archived</span>` : ""}
      <span class="t-ref">${ref(t.id)}</span>
    </div>
    <h2 class="drawer-title" id="drawer-title">${esc(t.title)}</h2>
    ${track(t.status)}
    <dl class="details">
      <div class="detail"><dt>Requested by</dt><dd>${esc(t.createdBy?.name)}${qAdmin() ? ` <span style="color:var(--muted)">${esc(t.createdBy?.email)}</span>` : ""}</dd></div>
      <div class="detail"><dt>Type</dt><dd>${esc(typeLabel(t.type))}</dd></div>
      ${rows}
      ${(CFG.requestTypes[t.type]?.standardInfo || []).map((info) => `<div class="detail detail-std"><dt>${esc(info.label)}</dt><dd><ul class="std-lines">${(info.lines || []).map(([k, v]) => `<li><strong>${esc(k)}</strong><span>${esc(v)}</span></li>`).join("")}</ul></dd></div>`).join("")}
    </dl>
    ${checklistHTML(t)}
    ${emailHTML(t)}
    ${attachmentsHTML(t)}
    ${convoHTML(t)}
    <h3 class="drawer-h">Activity</h3>
    <ul class="timeline">${history}</ul>
    ${admin}`;
}

async function setStatus(status, btn) {
  const t = state.tickets.find((x) => x.id === state.openId);
  if (!t) return;
  btn.classList.add("is-loading");
  const patch = { status };
  if (status === "in_progress" || status === "completed") patch.assignee = t.assignee && t.status !== "open" ? t.assignee : { name: state.user.name, email: state.user.email };
  if (status === "open") patch.assignee = null;
  try {
    const entry = { status, at: new Date().toISOString(), by: state.user.name };
    await state.store.update(t.id, patch, entry);
    toast(status === "completed" ? `${ref(t.id)} completed` : status === "in_progress" ? `${ref(t.id)} is in progress` : `${ref(t.id)} moved back to submitted`, STATUS[status].color);
    flashIds.add(t.id);
    renderAll();
    if (status === "completed") setTimeout(() => closeOverlay($("#drawer")), 420);
  } catch (e) {
    console.error(e);
    btn.classList.remove("is-loading");
    toast("The update didn't save. Check your connection and try again.", "#E2632B");
  }
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */
function bind() {
  // Login
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.currentTarget, err = $("#login-error"), btn = $('button[type="submit"]', f);
    const email = f.email.value.trim(), pw = f.password.value;
    err.textContent = "";
    if (!email || !pw) { err.textContent = "Enter your work email and password."; return; }
    btn.classList.add("is-loading");
    try { await state.store.signIn(email, pw); }
    catch (ex) {
      const map = {
        "demo": "Firebase isn't connected yet, so use the demo buttons below.",
        "auth/invalid-credential": "Email or password is incorrect.",
        "auth/wrong-password": "Email or password is incorrect.",
        "auth/user-not-found": "Email or password is incorrect.",
        "auth/invalid-email": "That email address isn't valid.",
        "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
        "auth/network-request-failed": "No connection. Check your network and try again."
      };
      err.textContent = map[ex?.code] || "Sign in didn't work. Try again.";
    } finally { btn.classList.remove("is-loading"); }
  });

  $("#forgot-btn").addEventListener("click", async () => {
    const email = $("#login-form").email.value.trim();
    const err = $("#login-error");
    if (!email) { err.textContent = "Enter your work email first, then select Forgot password."; return; }
    try { await state.store.reset(email); err.textContent = ""; toast("Password reset email sent", "var(--s-done)"); }
    catch (ex) { err.textContent = ex?.code === "demo" ? "Password reset works once Firebase is connected." : "Couldn't send the reset email. Check the address."; }
  });

  $$("[data-demo]").forEach((b) => b.addEventListener("click", () => state.store.signInAs(b.dataset.demo)));

  // Global clicks
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.matches?.("input[type=file]")) return;
    // ---- Training ----
    const trOpen = t.closest("[data-tr-open]"); if (trOpen) { openCourse(trOpen.dataset.trOpen); return; }
    if (t.closest("[data-tr-soon]")) { toast("This course is coming soon.", "var(--s-progress)"); return; }
    const trView = t.closest("[data-tr-view]"); if (trView) { TRS.view = trView.dataset.trView; renderTraining(); return; }
    if (t.closest("[data-tr-exit]")) { TRS.view = "home"; TRS.course = null; TRS.panel = false; renderTraining(); window.scrollTo({ top: 0 }); return; }
    if (t.closest("[data-tr-next]")) { nextStep(); return; }
    if (t.closest("[data-tr-prev]")) { goStep(TRS.idx - 1, "back"); return; }
    const trGo = t.closest("[data-tr-goto]"); if (trGo) { const i = Number(trGo.dataset.trGoto); if (trGo.hasAttribute("data-tr-panel-go")) TRS.panel = false; goStep(i, i < TRS.idx ? "back" : "fwd"); return; }
    if (t.closest("[data-tr-restart]")) { goStep(0, "back"); return; }
    if (t.closest("[data-tr-confirm]")) { const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {}); L.confirmed = !L.confirmed; renderPlayer(true); return; }
    const trPick = t.closest("[data-tr-pick]"); if (trPick) { const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {}); L.pick = Number(trPick.dataset.trPick); delete L.wrong; renderPlayer(true); return; }
    if (t.closest("[data-tr-check]")) {
      const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {});
      if (L.pick === undefined) return;
      L.attempts = (L.attempts || 0) + 1;
      if (L.pick === st.answer) { L.correct = true; delete L.wrong; renderPlayer(true); if (!reduceMotion) { const ok = $(".tp-opt.is-right"); ok?.animate([{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 450, easing: "cubic-bezier(.34,1.56,.64,1)" }); } }
      else { L.wrong = L.pick; renderPlayer(true); $(".tp-opt.is-wrong")?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 350 }); }
      return;
    }
    const trRev = t.closest("[data-tr-reveal]"); if (trRev) { const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {}); const i = Number(trRev.dataset.trReveal); L.revealed = [...new Set([...(L.revealed || []), i])]; trRev.classList.add("is-open"); const left = st.items.length - L.revealed.length; const h = $(".tp-hint"); if (h) h.textContent = left ? `${left} left to reveal` : "Nice! You've revealed them all."; if (!left && st.callout) renderPlayer(true); const nb = $("[data-tr-next]"); if (nb) nb.disabled = !canContinue(st); return; }
    const trW = t.closest("[data-tr-watch]"); if (trW) {
      const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {});
      const i = Number(trW.dataset.trWatch); const w = watchedSet(st);
      if (!trW.href && w.has(i)) { L.watched = (L.watched || []).filter((x) => x !== i); const saved = (progFor(state.user.uid, TRS.course.id).watched?.[st.id] || []).filter((x) => x !== i); saveStep(TRS.course, { watched: { [st.id]: saved } }); }
      else { L.watched = [...new Set([...(L.watched || []), i])]; saveStep(TRS.course, { watched: { [st.id]: [...new Set([...w, i])] } }); }
      setTimeout(() => renderPlayer(true), trW.href ? 150 : 0);
      if (!trW.href) e.preventDefault();
      return;
    }
    if (t.closest("[data-tr-walk]")) { const st = courseSteps(TRS.course)[TRS.idx]; const L = TRS.local[st.id] || (TRS.local[st.id] = {}); L.shown = Math.min((L.shown || 1) + 1, st.items.length); renderPlayer(true); return; }
    if (t.closest("[data-tr-questions]")) { TRS.panelTab = "questions"; if (TRS.view === "player") { TRS.panel = true; renderPlayer(true); } else openTrainingQuestions(); return; }
    if (t.closest("[data-tr-panel-close]")) { TRS.panel = false; renderPlayer(true); return; }
    const trPtab = t.closest("[data-tr-ptab]"); if (trPtab) { TRS.panelTab = trPtab.dataset.trPtab; renderQuestionsPanel(); return; }
    if (t.closest("[data-tr-manage]")) { openManageTraining(); return; }
    const tmB = t.closest("[data-tm]"); if (tmB) { runManage(tmB.dataset.tm, tmB); return; }
    const trPx = t.closest("[data-tr-pptx]"); if (trPx) { downloadCoursePptx(trPx.dataset.trPptx, trPx); return; }
    if (t.closest("[data-tr-note-toggle]")) { const btn = t.closest("[data-tr-note-toggle]"), sec = $(".tp-mynote"); const open = !sec.classList.contains("is-open"); sec.classList.toggle("is-open", open); btn.classList.toggle("is-on", open); TRS.noteOpen = open; btn.setAttribute("aria-expanded", String(open)); if (open) setTimeout(() => $("#tr-mynote")?.focus(), 250); return; }
    if (t.closest("[data-tr-more]")) { TRS.moreOpen = !TRS.moreOpen; const m = $(".tp-menu"); if (m) m.hidden = !TRS.moreOpen; t.closest("[data-tr-more]").setAttribute("aria-expanded", String(TRS.moreOpen)); return; }
    const trOP = t.closest("[data-tr-open-panel]"); if (trOP) { TRS.moreOpen = false; TRS.panelTab = trOP.dataset.trOpenPanel; TRS.panel = true; renderPlayer(true); return; }
    if (TRS.moreOpen && !t.closest(".tp-more-wrap")) { TRS.moreOpen = false; const m = $(".tp-menu"); if (m) m.hidden = true; $("[data-tr-more]")?.setAttribute("aria-expanded", "false"); }
    if (t.closest("[data-tr-ask]")) { TRS.askOpen = !TRS.askOpen; const box = $(".tp-askbox"); t.closest("[data-tr-ask]").classList.toggle("is-on", TRS.askOpen); if (box) { box.hidden = !TRS.askOpen; if (TRS.askOpen) $("#tr-ask-text")?.focus(); } return; }
    if (t.closest("[data-tr-ask-cancel]")) { TRS.askOpen = false; const box = $(".tp-askbox"); if (box) box.hidden = true; return; }
    if (t.closest("[data-tr-ask-send]")) { sendQuestion(); return; }
    const tqS = t.closest("[data-tq-send]"); if (tqS) { replyToNote(tqS.dataset.tqSend); return; }
    const tqR = t.closest("[data-tq-resolve]"); if (tqR) { replyToNote(tqR.dataset.tqResolve, true); return; }
    const trT = t.closest("[data-tr-trainee]"); if (trT) { renderTraineeDrawer(trT.dataset.trTrainee); openOverlay($("#tr-drawer")); return; }
    const trdS = t.closest("[data-trd-send]"); if (trdS) { sendManagerNote(trdS.dataset.trdSend); return; }
    if (t.closest("[data-rail-toggle]")) { toggleRail(); return; }
    const inSync = t.closest("[data-in-sync]"); if (inSync) { if (!IN.loading) loadInsightsData(inSync); return; }
    if (t.closest("[data-pl-top]")) { t.closest(".pl-scroll-box")?.querySelector("[data-pl-scroll]")?.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
    if (t.closest("[data-pz-open]")) { if (!sjHidden("present")) pzOpen(0); return; }
    const sjB = t.closest("[data-sj]"); if (sjB) { const [k, v] = sjB.dataset.sj.split(":"); if (state.isOwner && Boolean(SJ.hide[k]) !== (v === "hide")) sjToggle(k, v === "hide"); return; }
    const suM = t.closest("[data-su-mode]"); if (suM && !sjHidden("tools")) { const [id, mode] = suM.dataset.suMode.split(":"); if (toolMode(id) !== mode) setToolMode(id, mode, suM); return; }
    const suE = t.closest("[data-su-erase]"); if (suE) { eraseArchived(suE); return; }
    if (t.closest("[data-range-clear]")) { PL.range = { preset: "all", from: "", to: "" }; saveRange(); PL.animate = true; renderPipeline(); return; }
    if (t.closest("[data-profile]")) { openProfile(); return; }
    if (t.closest("[data-prof-pick]")) { $("#prof-file")?.click(); return; }
    if (t.closest("[data-prof-remove]")) { PRF.photo = null; $("#prof-img").textContent = initials($("#prof-name").value || state.user.name); $(".prof-avatar").classList.remove("has-photo"); t.closest("[data-prof-remove]").remove(); return; }
    const pSave = t.closest("[data-prof-save]"); if (pSave) { saveProfile(pSave); return; }
    if (t.closest("[data-hp-toggle]")) { toggleHelper(); return; }
    if (t.closest("[data-hp-clear]")) { HP.msgs = []; try { sessionStorage.removeItem("hra_helper_" + state.user.uid); } catch {} renderHelper(); $("#hp-q")?.focus(); return; }
    const hpAsk = t.closest("[data-hp-ask]"); if (hpAsk) { askHelper(hpAsk.dataset.hpAsk); return; }
    const hpPipe = t.closest("[data-hp-pipe]"); if (hpPipe) {
      const [am, client] = hpPipe.dataset.hpPipe.split("|");
      toggleHelper(false); setTool("pipeline");
      setTimeout(() => { if (am) PL.am = am; PL.client = client || null; PL.animate = true; renderPipeline(); }, 200);
      return;
    }
    const hpNote = t.closest("[data-hp-note]"); if (hpNote) {
      const [client, id] = hpNote.dataset.hpNote.split("|");
      const am = PL.ams.find((a) => (a.clients || []).some((n) => sameName(n, client)));
      toggleHelper(false); setTool("pipeline");
      setTimeout(() => { if (am) PL.am = am.name; PL.client = client; renderPipeline(); setTimeout(() => openNote(id), 250); }, 200);
      return;
    }
    const hpTool = t.closest("[data-hp-tool]"); if (hpTool) { toggleHelper(false); setTool(hpTool.dataset.hpTool); return; }
    const hpReq = t.closest("[data-hp-request]"); if (hpReq) { toggleHelper(false); setTool("requests"); setTimeout(() => openNew(hpReq.dataset.hpRequest), 250); return; }
    const hpPer = t.closest("[data-hp-person]"); if (hpPer) {
      toggleHelper(false); setTool("contacts");
      setTimeout(() => { const c = $(`.fc[data-person="${hpPer.dataset.hpPerson}"]`); if (c) { c.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }); if (!c.classList.contains("is-flipped")) setTimeout(() => flipCard(c, true), 280); } }, 200);
      return;
    }
    if (t.closest("[data-hp-contacts]")) { toggleHelper(false); setTool("contacts"); return; }
    if (t.closest("[data-alert-compose]")) { openAlertComposer(); return; }
    if (t.closest("[data-alert-end]")) { endAlert(); return; }
    if (t.closest("[data-alert-ack]")) { ackTakeover(); return; }
    if (t.closest("[data-alert-more]")) { if (AL.cur) showTakeover(AL.cur); return; }
    const tpl = t.closest("[data-ac-tpl]"); if (tpl) { const x = ALERT_TEMPLATES[Number(tpl.dataset.acTpl)]; Object.assign(AL.draft, { level: x.level, minutes: x.minutes, title: x.title, message: x.message }); openAlertComposer(); return; }
    const lvB = t.closest("[data-ac-level]"); if (lvB) {
      AL.draft.level = lvB.dataset.acLevel;
      $$("[data-ac-level]").forEach((b) => { const on = b === lvB; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
      const sb = $(".ac-send"); if (sb) { sb.classList.toggle("is-festive", AL.draft.level === "festive"); $(".btn-text", sb).textContent = AL.draft.level === "festive" ? "Celebrate with everyone 🎉" : "Send to everyone"; }
      renderPreview(); return;
    }
    const mnB = t.closest("[data-ac-min]"); if (mnB) { AL.draft.minutes = Number(mnB.dataset.acMin); $$("[data-ac-min]").forEach((b) => b.setAttribute("aria-pressed", String(b === mnB))); renderPreview(); return; }
    if (t.closest("[data-notif-panel]")) { const p = $("#notif-pop"), open = p.hidden; NH.view = "list"; renderNotifPanel(); p.hidden = !open; $("#bell-btn").setAttribute("aria-expanded", String(open)); return; }
    const npT = t.closest("[data-np]"); if (npT) { NP[npT.dataset.np] = !NP[npT.dataset.np]; saveNP(); renderNotifPanel(); return; }
    const npM = t.closest("[data-np-mode]"); if (npM) { if (npM.dataset.npMode === "windows") enableWindows(); else { NP.mode = "dashboard"; saveNP(); renderNotifPanel(); refreshBell(); } return; }
    if (t.closest("[data-np-enable]")) { enableWindows(); return; }
    const ncV = t.closest("[data-nc-view]"); if (ncV) { NH.view = ncV.dataset.ncView; renderNotifPanel(); return; }
    if (t.closest("[data-nc-clear]")) {
      const n = notifItems().length;
      $("#notif-pop").hidden = true; $("#bell-btn").setAttribute("aria-expanded", "false");
      confirmDialog({ title: "Delete all notifications?", body: `This clears all ${n} notification${n === 1 ? "" : "s"} from your list. New ones will still show up here.`, confirm: "Delete all", danger: true }).then((yes) => {
        if (!yes) return;
        closeOverlay($("#confirm"));
        NH.read = { all: new Date().toISOString(), ids: [], cleared: new Date().toISOString() };
        saveRead(); refreshBell(); toast("Notifications cleared", "var(--muted)");
      });
      return;
    }
    if (t.closest("[data-nc-readall]")) { NH.read = { ...NH.read, all: new Date().toISOString(), ids: [] }; saveRead(); refreshBell(); renderNotifPanel(); return; }
    const ncI = t.closest("[data-nc]"); if (ncI) {
      const it = notifItems().find((x) => x.id === ncI.dataset.nc);
      if (!NH.read.ids.includes(ncI.dataset.nc)) { NH.read.ids.push(ncI.dataset.nc); saveRead(); }
      $("#notif-pop").hidden = true; $("#bell-btn").setAttribute("aria-expanded", "false"); refreshBell();
      it?.open(); return;
    }
    if (t.closest("[data-np-test]")) {
      unlockAudio();
      const kind = qAdmin() ? "ticket" : "done";
      if (windowsReady()) {
        chime(kind);
        const ok = desktopNotify({ kind, title: "HRA Dashboard test", body: "Windows notifications are working. This is how alerts and request updates will appear." }, true);
        toast(ok ? "Test sent to Windows. Look at the bottom-right corner of your screen." : "The browser couldn't show a Windows notification.", ok ? "var(--s-progress)" : "#E2632B");
      } else {
        notify({ kind, title: "Test notification", body: "This is how notifications look inside the dashboard." });
        if (NP.mode === "windows") setTimeout(() => toast(desktopState() === "denied" ? "Windows notifications are blocked for this site in your browser settings." : "Select Windows above and allow notifications to get them outside the dashboard.", "#E0A800"), 600);
      }
      return;
    }
    if (!t.closest(".notif-wrap") && $("#notif-pop") && !$("#notif-pop").hidden) { $("#notif-pop").hidden = true; $("#bell-btn").setAttribute("aria-expanded", "false"); }
    const ddT = t.closest("[data-dd-toggle]");
    if (ddT) {
      const dd = ddT.closest(".dd"), open = !dd.classList.contains("is-open");
      closeDropdowns(dd);
      dd.classList.toggle("is-open", open); ddT.setAttribute("aria-expanded", String(open));
      if (open) ($(".dd-opt.is-selected", dd) || $(".dd-opt", dd))?.focus();
      return;
    }
    const ddO = t.closest("[data-dd-opt]");
    if (ddO) { const dd = ddO.closest(".dd"); closeDropdowns(); $(".dd-trigger", dd)?.focus(); ddSelect(dd.dataset.dd, ddO.dataset.ddOpt); return; }
    if (!t.closest(".dd")) closeDropdowns();
    const wr = t.closest("[data-w-remove]"); if (wr) { removeWidget(wr.dataset.wRemove); return; }
    const wt = t.closest("[data-w-toggle]"); if (wt) {
      const id = wt.dataset.wToggle; const was = IN.removed.has(id);
      was ? IN.removed.delete(id) : IN.removed.add(id); saveInsightsLayout(); IN.animate = false; renderInsights();
      if (was) $(`[data-widget="${id}"]`)?.classList.add("is-added");
      $(`[data-w-toggle="${id}"]`)?.focus(); return;
    }
    if (t.closest("[data-w-reset]")) { IN.removed = defaultRemoved(); saveInsightsLayout(); IN.animate = true; renderInsights(); toast("Dashboard reset to the default layout", "var(--s-progress)"); return; }
    if (t.closest("[data-in-customize]")) { IN.pop = IN.pop === "customize" ? null : "customize"; const pop = $(".cust-pop"); if (pop) pop.hidden = IN.pop !== "customize"; $("[data-in-customize]").setAttribute("aria-expanded", String(IN.pop === "customize")); return; }
    if (IN.pop && !t.closest(".cust-pop")) { IN.pop = null; const pop = $(".cust-pop"); if (pop) pop.hidden = true; $("[data-in-customize]")?.setAttribute("aria-expanded", "false"); }
    const ts = t.closest("[data-tsort]"); if (ts) { const k = ts.dataset.tsort; IN.tsort = { key: k, dir: IN.tsort.key === k ? -IN.tsort.dir : (k === "name" ? 1 : -1) }; IN.animate = false; renderInsights(); return; }
    if (t.closest("[data-action='signout']")) { state.store.signOut(); return; }
    const hb = t.closest("[data-hub]"); if (hb) { setTool(hb.dataset.hub); return; }
    if (t.closest("[data-rail-more]")) { setRailMore(!$("#rail-more")?.classList.contains("is-open")); return; }
    const tool = t.closest("[data-tool]"); if (tool) { setTool(tool.dataset.tool); return; }
    const ctTry = t.closest("[data-ct-try]"); if (ctTry) { CT.q = ctTry.dataset.ctTry; CT.cat = ""; $("#ct-q").value = CT.q; renderContactList(); $("#ct-q").focus(); return; }
    const ctP = t.closest("[data-ct-person]"); if (ctP) {
      const card = ctP.closest(".fc"), on = !card.classList.contains("is-flipped");
      if (on) $$(".fc.is-flipped").forEach((c) => { if (c !== card) flipCard(c, false); });
      flipCard(card, on); return;
    }
    if (t.closest("[data-ct-request]")) { setTool("requests"); setTimeout(() => openNew("general"), 250); return; }
    const ctCopy = t.closest("[data-ct-copy]"); if (ctCopy) { copyText(ctCopy.dataset.ctCopy).then((ok) => toast(ok ? `Copied ${ctCopy.dataset.ctCopy}` : "Couldn't copy the email", ok ? "var(--s-done)" : "#E2632B")); return; }
    const rpP = t.closest("[data-range-preset]"); if (rpP) { PL.range = { preset: rpP.dataset.rangePreset, from: "", to: "" }; PL.pop = null; saveRange(); PL.animate = true; renderPipeline(); $('[data-pop="range"]')?.focus(); return; }
    if (t.closest("[data-range-apply]")) {
      let f = $("#rp-from")?.value || "", to = $("#rp-to")?.value || "";
      if (!f && !to) { $("#rp-sum").textContent = "Pick a start and end date"; $("#rp-sum").classList.add("is-warn"); return; }
      if (f && to && f > to) [f, to] = [to, f];
      PL.range = { preset: "custom", from: f, to }; PL.pop = null; saveRange(); PL.animate = true; renderPipeline(); $('[data-pop="range"]')?.focus(); return;
    }
    const stF = t.closest(".st-pop [data-status-filter]"); if (stF) { const k = stF.dataset.statusFilter; PL.filter.has(k) ? PL.filter.delete(k) : PL.filter.add(k); renderSheet(); return; }
    if (t.closest("[data-status-clear]")) { PL.filter.clear(); PL.pop = null; renderSheet(); return; }
    const tnA = t.closest("[data-tn-add]"); if (tnA) { addTeamNote(tnA.dataset.tnAdd, tnA); return; }
    const tnD = t.closest("[data-tn-del]"); if (tnD) { deleteTeamNote(tnD.dataset.tnDel, tnD.dataset.tnAt); return; }
    const sdB = t.closest("[data-sd]"); if (sdB) { openStartPicker(sdB); return; }
    const sdC = t.closest("[data-sd-clear]"); if (sdC) { saveStartDate(sdC.dataset.sdClear, "", sdC.dataset.sdKey); return; }
    const asP = t.closest("[data-as-pick]"); if (asP) { const inp = asP.closest("td")?.querySelector("[data-sd-input]"); if (inp) inp.dataset.cancel = "1"; saveStartDate(asP.dataset.asPick, asP.dataset.val, asP.dataset.sdKey); return; }
    const clP = t.closest("[data-cl-pick]"); if (clP) { PL.pop = null; PL.clQ = ""; PL.animate = true; PL.client = clP.dataset.clPick; PL.filter.clear(); PL.search = ""; PL.colFilters = {}; renderPipeline(); return; }
    const clPin = t.closest("[data-cl-pin]"); if (clPin) { togglePin(clPin.dataset.clPin); renderPipeline(); return; }
    const pinGo = t.closest("[data-pin-go]"); if (pinGo) { goPinned(pinGo.dataset.pinGo); return; }
    const pinX = t.closest("[data-pin-x]"); if (pinX) { togglePin(pinX.dataset.pinX); renderPipeline(); return; }
    const clH = t.closest("[data-cl-hide]"); if (clH) { const name = clH.dataset.clHide; toggleHiddenClient(name); if (sameName(name, PL.client) && PL.hidden.has(name)) PL.client = null; renderPipeline(); return; }
    if (t.closest("[data-cl-hidden]")) { PL.clShowHidden = !PL.clShowHidden; renderClientList(amClients()); return; }
    const popBtn = t.closest("[data-pop]"); if (popBtn) { PL.pop = PL.pop === popBtn.dataset.pop ? null : popBtn.dataset.pop; renderPipeline(); if (PL.pop === "am") $(".am-option.is-selected")?.focus(); return; }
    const colT = t.closest("[data-col-toggle]"); if (colT) { const c = PL.cols.find((x) => x.key === colT.dataset.colToggle); if (c) { c.on = !c.on; saveColPrefs(); renderSheet(); $(`[data-col-toggle="${c.key}"]`)?.focus(); } return; }
    if (t.closest("[data-cols-reset]")) { PL.cols = defaultCols(); saveColPrefs(); renderSheet(); toast("Columns reset to the spreadsheet layout", "var(--s-progress)"); return; }
    const amb = t.closest("[data-am]"); if (amb) { PL.pop = null; PL.animate = true; PL.am = amb.dataset.am; PL.client = null; PL.filter.clear(); PL.search = ""; PL.colFilters = {}; renderPipeline(); $('[data-pop="am"]')?.focus(); return; }
    if (t.closest(".pop")) return;
    if (PL.pop) { PL.pop = null; renderPipeline(); }
    const ct = t.closest("[data-client]"); if (ct) { PL.animate = true; PL.client = ct.dataset.client; PL.filter.clear(); PL.search = ""; PL.colFilters = {}; renderPipeline(); return; }
    if (t.closest("[data-colf-clear]")) { PL.colFilters = {}; renderSheet(); return; }
    const sf = t.closest("[data-status-filter]"); if (sf) { const k = sf.dataset.statusFilter; PL.filter.has(k) ? PL.filter.delete(k) : PL.filter.add(k); renderSheet(); return; }
    if (t.closest("[data-sort-toggle]")) { PL.newest = !PL.newest; renderSheet(); return; }
    const dlw = t.closest("[data-pl-download]"); if (dlw) { downloadWorkbook(dlw); return; }
    const nb = t.closest("[data-note]"); if (nb) { openNote(nb.dataset.note); return; }
    const colBtn = t.closest("[data-collapse]"); if (colBtn) { toggleCollapse(colBtn); return; }
    const wk = t.closest("[data-week]"); if (wk) {
      const i = Number(wk.dataset.week);
      if (PL.weeksAll) { PL.weeksAll = false; PL.weekSel = [i]; }
      else if (PL.weekSel.includes(i)) { if (PL.weekSel.length > 1) PL.weekSel = PL.weekSel.filter((x) => x !== i); else { toast("Keep at least one week selected", "#E0A800"); return; } }
      else PL.weekSel = [...PL.weekSel, i].sort((a, b) => a - b);
      saveViewPrefs({ pipelineWeekSel: PL.weekSel }); renderSheet(); return;
    }
    if (t.closest("[data-weeks-all]")) { PL.weeksAll = !PL.weeksAll; renderSheet(); if (!PL.weeksAll) $(".sourcing")?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" }); return; }
    const ser = t.closest("[data-series]"); if (ser) { const k = ser.dataset.series; IN.hidden.has(k) ? IN.hidden.delete(k) : IN.hidden.add(k); if (IN.hidden.size === 3) IN.hidden.delete(k); ser.classList.toggle("is-off", IN.hidden.has(k)); ser.setAttribute("aria-pressed", String(!IN.hidden.has(k))); drawTrend(); return; }
    const dim = t.closest("[data-in-dim]"); if (dim) { IN.dim = dim.dataset.inDim; IN.showAll = false; IN.animate = true; renderInsights(); return; }
    const pickE = t.closest("[data-in-pick]"); if (pickE) {
      const v = pickE.dataset.inPick, k = IN.dim === "am" ? "am" : IN.dim;
      if (k === "am") { IN.am = IN.am === v ? "" : v; IN.client = ""; IN.recruiter = ""; }
      else if (k === "client") { IN.client = IN.client === v ? "" : v; IN.recruiter = ""; }
      else IN.recruiter = IN.recruiter === v ? "" : v;
      IN.animate = true; renderInsights(); return;
    }
    if (t.closest("[data-in-more]")) { IN.showAll = !IN.showAll; IN.animate = true; renderInsights(); return; }
    if (t.closest("[data-in-clear]")) { IN.am = IN.client = IN.recruiter = ""; IN.animate = true; renderInsights(); return; }
    const tab = t.closest(".tab"); if (tab) { setTab(tab.dataset.tab); return; }
    const seg = t.closest(".seg-btn"); if (seg) { setSeg(seg.closest(".seg").id, seg.dataset.filter); return; }
    const meter = t.closest(".meter"); if (meter) { setSeg(meter.closest(".panel").dataset.panel + "-filter", meter.dataset.filter); return; }
    const nw = t.closest("[data-new]"); if (nw) { openNew(nw.dataset.new, nw.dataset.dir); return; }
    const pick = t.closest("[data-pick]"); if (pick) { openNew(pick.dataset.pick, "fwd"); return; }
    if (t.closest("[data-review-edit]")) { editFromReview(); return; }
    if (t.closest("[data-confirm-send]")) { sendNew(); return; }
    const ph = t.closest("[data-toggle-picker]"); if (ph) { togglePicker(ph.closest(".picker")); return; }
    const up = t.closest("[data-unpick]"); if (up) {
      const wrap = up.closest(".picker"), li = up.closest(".pick-row");
      li.classList.add("is-leaving");
      setTimeout(() => { li.remove(); refreshPicker(wrap); }, 200);
      return;
    }
    const chip = t.closest(".chip"); if (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
      chip.closest(".field")?.classList.remove("is-invalid");
      return;
    }
    const set = t.closest("[data-set]"); if (set) { setStatus(set.dataset.set, set); return; }
    if (t.closest("[data-delete]")) { deleteTicket(); return; }
    const obI = t.closest("[data-ob]"); if (obI) { toggleChecklist(obI.dataset.ob); return; }
    if (t.closest("[data-cv-send]")) { sendComment(); return; }
    const arc = t.closest("[data-archive]"); if (arc) { archiveTicket(arc.dataset.archive === "1"); return; }
    const arcV = t.closest("[data-archive-view]"); if (arcV) { const b = BOARDS.find((x) => x.id === arcV.dataset.archiveView); if (b) { boardState[b.id].archive = !boardState[b.id].archive; renderBoard(b); $(`.panel[data-panel="${b.id}"]`)?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" }); } return; }
    const rs = t.closest("[data-resend]"); if (rs) { resendEmail(rs); return; }
    const dr = t.closest("[data-draft]"); if (dr) {
      const tk = state.tickets.find((x) => x.id === dr.dataset.draft);
      if (tk) openDraft(tk).then((m) => { if (m === "opened-copied") toast("Details copied. Paste them into the email.", "var(--s-progress)"); if (state.openId) renderDrawer(); });
      return;
    }
    const cp = t.closest("[data-copy-details]"); if (cp) {
      const tk = state.tickets.find((x) => x.id === cp.dataset.copyDetails);
      if (tk) copyText(plainBody(tk)).then((ok) => toast(ok ? "Details copied" : "Couldn't copy. Select the text in the request instead.", ok ? "var(--s-done)" : "#E2632B"));
      return;
    }
    const drop = t.closest(".drop"); if (drop) { $(".drop-input", drop).click(); return; }
    const un = t.closest("[data-unstage]"); if (un) {
      const i = pending.findIndex((f) => f.id === un.dataset.unstage);
      if (i > -1) pending.splice(i, 1);
      const li = un.closest(".file"); li.classList.add("is-leaving"); setTimeout(renderPending, 220);
      return;
    }
    if (t.closest("[data-addfiles]")) { $("#drawer-files")?.click(); return; }
    const dl = t.closest("[data-dl]"); if (dl) {
      const tk = state.tickets.find((x) => x.id === state.openId);
      const a = tk?.attachments?.find((x) => x.id === dl.dataset.dl);
      if (a) downloadAttachment(tk.id, a, dl);
      return;
    }
    const view = t.closest("[data-view]"); if (view) { openViewer(state.openId, view.dataset.view); return; }
    if (t.closest("[data-lb]")) { stepViewer(Number(t.closest("[data-lb]").dataset.lb)); return; }
    if (t.closest("[data-lb-download]")) {
      const a = viewer.list[viewer.i]; if (a) downloadAttachment(viewer.ticketId, a, t.closest("[data-lb-download]"));
      return;
    }
    const row = t.closest(".ticket"); if (row) { openTicket(row.dataset.id); return; }
    if (t.closest("[data-close]")) { closeOverlay(t.closest(".overlay")); return; }
    if (t.classList.contains("overlay") && t.id !== "confirm") closeOverlay(t);
  });

  document.addEventListener("change", (e) => {
    if (e.target.matches?.("[data-sd-input]")) { if (!e.target.dataset.cancel) saveStartDate(e.target.dataset.sdInput, e.target.value.trim(), e.target.dataset.sdKey); return; }
    if (e.target.id === "pl-from" || e.target.id === "pl-to") {
      PL.range[e.target.id === "pl-from" ? "from" : "to"] = e.target.value;
      if (PL.range.from && PL.range.to && PL.range.from > PL.range.to) [PL.range.from, PL.range.to] = [PL.range.to, PL.range.from];
      saveRange(); PL.animate = true; renderPipeline();
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id === "hp-form") { e.preventDefault(); const i = $("#hp-q"); const v = i.value; i.value = ""; askHelper(v); return; }
    if (e.target.id === "ac-form") { e.preventDefault(); sendAlert($(".ac-send", e.target)); return; }
    if (e.target.id === "new-form") { e.preventDefault(); submitNew(e.target); }
  });

  document.addEventListener("change", (e) => {
    if (e.target.classList?.contains("pick-select") && e.target.value) { addPick(e.target.closest(".picker"), e.target.value); return; }
    if (e.target.classList?.contains("pick-value")) e.target.classList.remove("is-missing");
    if (e.target.closest?.("#new-form")) applyShowIf($("#new-form"));
    if (e.target.classList?.contains("drop-input")) { stage(e.target.files); e.target.value = ""; }
    if (e.target.id === "drawer-files") { addFilesToTicket([...e.target.files]); e.target.value = ""; }
  });

  // Drag and drop onto the drop zone; block the browser from opening files dropped elsewhere.
  ["dragenter", "dragover"].forEach((ev) => document.addEventListener(ev, (e) => {
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    const d = e.target.closest?.(".drop");
    $$(".drop.is-over").forEach((x) => x !== d && x.classList.remove("is-over"));
    if (d) d.classList.add("is-over");
  }));
  document.addEventListener("dragleave", (e) => { const d = e.target.closest?.(".drop"); if (d && !d.contains(e.relatedTarget)) d.classList.remove("is-over"); });
  document.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    $$(".drop.is-over").forEach((x) => x.classList.remove("is-over"));
    if (!$("#modal").hidden && $(".drop")) stage(e.dataTransfer.files);
    else if (!$("#drawer").hidden && $("#drawer-files")) addFilesToTicket([...e.dataTransfer.files]);
  });

  // Paste a screenshot straight into the form or an open request.
  document.addEventListener("paste", (e) => {
    const files = [...(e.clipboardData?.files || [])];
    if (!files.length) return;
    if (!$("#modal").hidden && $(".drop")) { e.preventDefault(); stage(files); toast(files.length > 1 ? "Files added" : "Screenshot added", "var(--s-progress)"); }
    else if (!$("#drawer").hidden && $("#drawer-files") && $("#confirm").hidden) { e.preventDefault(); addFilesToTicket(files); }
  });

  document.addEventListener("input", (e) => {
    if (e.target.matches?.("[data-sd-input]")) return;
    if (e.target.id === "cl-q") { PL.clQ = e.target.value; renderClientList(amClients()); return; }

    if (e.target.id === "rp-from" || e.target.id === "rp-to") {
      const a = $("#rp-from").value, b = $("#rp-to").value, sum = $("#rp-sum"); $(".rp-custom")?.classList.add("is-on");
      sum.classList.remove("is-warn");
      sum.textContent = a && b ? `${dayCount(a <= b ? a : b, a <= b ? b : a)} days selected` : a ? `From ${shortRange({ s: a, e: "9999-12-31" }).replace("From ", "")} onward` : b ? `Up to ${shortRange({ s: "0000-01-01", e: b }).replace("Until ", "")}` : "Pick a start and end date";
      return;
    }
    if (e.target.id === "ac-title" || e.target.id === "ac-msg") { if (AL.draft) { AL.draft.title = $("#ac-title").value; AL.draft.message = $("#ac-msg").value; renderPreview(); $("#ac-error").textContent = ""; } return; }
    if (e.target.id === "tr-mynote") { const st = courseSteps(TRS.course)[TRS.idx]; queueNoteSave(TRS.course.id, st.id, e.target.value); return; }
    if (e.target.id === "ct-q") { CT.q = e.target.value; CT.open = null; renderContactList(); return; }
    if (e.target.id === "pl-search") {
      PL.search = e.target.value;
      clearTimeout(PL.searchT);   // wait until typing pauses, so big clients don't redraw on every key
      PL.searchT = setTimeout(() => {
        const cur = $("#pl-search"), pos = cur?.selectionStart, had = document.activeElement === cur;
        renderSheet();
        const inp = $("#pl-search"); if (had && inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
      }, 180);
      return;
    }
    if (e.target.dataset?.boardSearch) {
      const id = e.target.dataset.boardSearch;
      boardState[id].search = e.target.value;
      renderBoard(BOARDS.find((b) => b.id === id));
    }
    e.target.closest?.(".field.is-invalid")?.classList.remove("is-invalid");
  });

  document.addEventListener("pointerdown", (e) => { const g = e.target.closest?.("[data-col-grip]"); if (g) startColDrag(e, g); });

  document.addEventListener("keydown", (e) => {
    if (IN.pop && e.key === "Escape") { IN.pop = null; const pop = $(".cust-pop"); if (pop) pop.hidden = true; $("[data-in-customize]")?.focus(); return; }
    if (e.key === "/" && currentTool === "contacts" && !e.target.closest?.("input, textarea, select, [contenteditable]")) { e.preventDefault(); $("#ct-q")?.focus(); return; }
    if (e.key === "Escape" && e.target.id === "ct-q" && e.target.value) { e.target.value = ""; CT.q = ""; renderContactList(); return; }
    if (e.key === "Escape" && $(".alert-takeover")) { ackTakeover(); return; }
    if (currentTool === "training" && TRS.view === "player" && !e.target.closest?.("input, textarea, select") && !$(".overlay.is-open")) {
      if (e.key === "ArrowRight") { const b = $("[data-tr-next]"); if (b && !b.disabled) { e.preventDefault(); nextStep(); } return; }
      if (e.key === "ArrowLeft" && TRS.idx > 0) { e.preventDefault(); goStep(TRS.idx - 1, "back"); return; }
    }
    if (e.key === "Enter" && e.target.matches?.("[data-tq-input]")) { e.preventDefault(); replyToNote(e.target.dataset.tqInput); return; }
    if (e.key === "Escape" && HP.open && !$(".overlay.is-open")) { toggleHelper(false); $("#hp-bubble")?.focus(); return; }
    const openDd = $(".dd.is-open");
    if (openDd && e.key === "Escape") { closeDropdowns(); $(".dd-trigger", openDd)?.focus(); e.stopPropagation(); return; }
    if (openDd && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      const opts = $$(".dd-opt", openDd); const i = opts.indexOf(document.activeElement);
      opts[(i + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length]?.focus(); e.preventDefault(); return;
    }
    // Pipeline popovers: Escape closes; arrows move through the account manager list and columns
    if (e.key === "Enter" && (e.target.id === "rp-from" || e.target.id === "rp-to")) { e.preventDefault(); $("[data-range-apply]")?.click(); return; }
    if (PL.pop && e.key === "Escape") { const which = PL.pop; PL.pop = null; renderPipeline(); $(`[data-pop="${which}"]`)?.focus(); e.stopPropagation(); return; }
    if (PL.pop === "am" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      const opts = $$(".am-option"); const i = opts.indexOf(document.activeElement);
      const n = opts[(i + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length]; n?.focus(); e.preventDefault(); return;
    }
    if (!PL.pop && e.target.matches?.('[data-pop="am"]') && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); PL.pop = "am"; renderPipeline(); $(".am-option.is-selected")?.focus(); return; }
    const grip = e.target.closest?.("[data-col-grip]");
    if (grip && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); moveCol(grip.closest(".col-item").dataset.col, e.key === "ArrowUp" ? -1 : 1); return; }
    if (e.key === "Escape") { const o = $$(".overlay:not([hidden])").pop(); if (o && o.id !== "confirm") closeOverlay(o); }
    if (!$("#lightbox").hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft")) stepViewer(e.key === "ArrowRight" ? 1 : -1);
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("drop")) { e.preventDefault(); $(".drop-input", e.target).click(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("ticket")) { e.preventDefault(); openTicket(e.target.dataset.id); }
  });

  // Ripple
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".btn");
    if (!b || reduceMotion) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(span);
    setTimeout(() => span.remove(), 650);
  });

  // Pointer light (fine pointers only)
  if (matchMedia("(pointer: fine)").matches && !reduceMotion) {
    const amb = $(".ambient"); let raf = 0;
    addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        amb.style.setProperty("--cx", e.clientX + "px");
        amb.style.setProperty("--cy", e.clientY + "px");
        const fc = e.target.closest?.(".fc:not(.fc-am)");
        $$(".fc.is-tilting").forEach((c) => { if (c !== fc) { c.classList.remove("is-tilting"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); } });
        if (fc) { const r = fc.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          fc.classList.add("is-tilting"); fc.style.setProperty("--ry", (x * 10).toFixed(2) + "deg"); fc.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
          fc.style.setProperty("--mx", (x + .5) * 100 + "%"); fc.style.setProperty("--my", (y + .5) * 100 + "%"); }
        const tile = e.target.closest?.(".type-tile, .ct-card");
        if (tile) {
          const r = tile.getBoundingClientRect();
          tile.style.setProperty("--mx", e.clientX - r.left + "px");
          tile.style.setProperty("--my", e.clientY - r.top + "px");
        }
      });
    });
  }

  addEventListener("resize", () => { $$(".tabs, .seg").forEach(moveIndicator); moveRailGlow(); });
  // Donut: hovering a legend item or a segment highlights both
  document.addEventListener("pointerover", (e) => {
    const k = e.target.closest?.("[data-seg-key]")?.dataset.segKey || e.target.closest?.("[data-seg]")?.dataset.seg;
    const d = e.target.closest?.(".donut"); if (!d) return;
    d.classList.toggle("is-hovering", Boolean(k));
    $$("[data-seg], [data-seg-key]", d).forEach((x) => x.classList.toggle("is-hot", (x.dataset.seg || x.dataset.segKey) === k));
  });
  document.fonts?.ready.then(() => $$(".tabs, .seg").forEach(moveIndicator));
  setInterval(() => { if (state.user && state.loaded) renderAll(); }, 60000); // keep "x min ago" fresh
}

/* --------------------------------------------------------------------------
   Start
   -------------------------------------------------------------------------- */
(async function start() {
  bind();
  try {
    state.store = DEMO ? createDemoStore() : await createFirebaseStore();
  } catch (e) {
    console.error(e);
    $("#boot").innerHTML = `<p style="color:var(--muted);text-align:center;max-width:32ch">The Request Center couldn't start. Check your connection and refresh the page.</p>`;
    return;
  }
  $("#demo-entry").hidden = !state.store.demo;
  state.store.init(handleUser);
})();

/* ==========================================================================
   Tools rail
   ========================================================================== */
const TOOL_KEY = "hra_tool";
let currentTool = "requests";

/* Expandable "More" group at the bottom of the sidebar (remembered) */
function setRailMore(open, quiet) {
  const box = $("#rail-more"), btn = $("[data-rail-more]"); if (!box || !btn) return;
  box.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); btn.classList.toggle("is-open", open);
  btn.setAttribute("aria-label", open ? "Hide more tools" : "Show more tools"); btn.title = open ? "Hide" : "More tools";
  if (!quiet) { try { localStorage.setItem("hra_rail_more", open ? "1" : "0"); } catch {} }
  setTimeout(moveRailGlow, 320);
}
(() => { let v = "0"; try { v = localStorage.getItem("hra_rail_more") || "0"; } catch {} setRailMore(v === "1", true); })();

function moveRailGlow() {
  const active = $("#rail .rail-item.is-active"), glow = $("#rail .rail-glow");
  if (!active || !glow) return;
  const horizontal = getComputedStyle($("#rail")).flexDirection === "row";
  glow.style.transform = horizontal ? `translateX(${active.offsetLeft}px)` : `translateY(${active.offsetTop}px)`;
  glow.style.width = active.offsetWidth + "px";
  glow.style.height = active.offsetHeight + "px";
}

/* ---------- Collapsible sidebar ---------- */
function applyRail(collapsed, animate) {
  const html = document.documentElement, btn = $("#rail-toggle"), rail = $(".rail");
  html.classList.toggle("rail-collapsed", collapsed);
  html.classList.remove("rail-settled");
  if (btn) { btn.setAttribute("aria-expanded", String(!collapsed)); btn.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar"); btn.title = collapsed ? "Expand sidebar" : "Collapse sidebar"; }
  const glow = $("#rail .rail-glow");
  if (animate && !reduceMotion) {
    if (rail && !$(".rail-edge", rail)) rail.insertAdjacentHTML("beforeend", '<span class="rail-edge" aria-hidden="true"></span>');
    rail?.classList.remove("is-moving"); void rail?.offsetWidth; rail?.classList.add("is-moving");
    btn?.classList.remove("is-pulse"); void btn?.offsetWidth; btn?.classList.add("is-pulse");
    glow?.classList.add("is-resizing");
    const t0 = performance.now();
    const follow = (now) => { moveRailGlow(); if (now - t0 < 450) requestAnimationFrame(follow); else { glow?.classList.remove("is-resizing"); rail?.classList.remove("is-moving"); if (html.classList.contains("rail-collapsed")) html.classList.add("rail-settled"); window.dispatchEvent(new Event("resize")); } };
    requestAnimationFrame(follow);
  } else {
    moveRailGlow();
    if (collapsed) html.classList.add("rail-settled");
  }
}
function toggleRail() {
  const collapsed = !document.documentElement.classList.contains("rail-collapsed");
  try { localStorage.setItem("hra_rail_collapsed", collapsed ? "1" : "0"); } catch {}
  applyRail(collapsed, true);
}
try { if (localStorage.getItem("hra_rail_collapsed") === "1") document.documentElement.classList.add("rail-collapsed", "rail-settled"); } catch {}

/* ---------- Super admin: tool switches ---------- */
const TOOLS = [
  { id: "requests", label: "Request Center", desc: "Tickets and requests", modes: ["all", "admins", "off", "maint"] },
  { id: "pipeline", label: "Client Pipeline", desc: "Candidates per client, from Workable", modes: ["all", "admins", "off", "maint"] },
  { id: "insights", label: "Insights", desc: "Performance numbers", modes: ["all", "admins", "off", "maint"], base: "admins" },
  { id: "org", label: "Org chart", desc: "Who reports to whom (admins only)", modes: ["admins", "off", "maint"], base: "admins" },
  { id: "training", label: "Training", desc: "Courses and team progress", modes: ["all", "admins", "off", "maint"] },
  { id: "contacts", label: "Who to contact", desc: "The contact directory", modes: ["all", "admins", "off", "maint"] },
  { id: "techcheck", label: "Tech checks", desc: "Candidate internet & computer results", modes: ["all", "admins", "off", "maint"] },
  { id: "sharepoint", label: "SharePoint link", desc: "Link to the team site", modes: ["all", "admins", "off"] },
  { id: "helper", label: "HRA Helper", desc: "The chat bubble", modes: ["all", "admins", "off"] },
  { id: "meetings", label: "Meeting assistant", desc: "Ask about your Zoom meetings (free AI)", modes: ["all", "admins", "off"], base: "off" }
];
const MODE_LABEL = { all: "Everyone", admins: "Admins only", off: "Only me", maint: "Maintenance" };
const MODE_EFFECT = { all: "Visible to everyone", admins: "Hidden from members", off: "Hidden from everyone except you", maint: "Others see a maintenance screen" };
const SET = { tools: {}, unsub: null };
const toolMode = (id) => { const t = TOOLS.find((x) => x.id === id); const m = SET.tools[id]; return t && t.modes.includes(m) ? m : (t?.base || "all"); };
function toolAccess(id) {
  const t = TOOLS.find((x) => x.id === id); if (!t) return "on";
  if (id === "meetings" && !CFG.meetingAssistant?.enabled) return "hidden";   // switched off in config.js: hidden from everyone, even super admins
  if (id === "org" && !state.isAdmin) return "hidden";
  const m = toolMode(id);
  if (state.isOwner || (state.isSuper && !OWNERS.length)) return "on";
  if (state.isSuper) return m === "off" ? "hidden" : m === "maint" ? "maint" : "on";   // "Only me" and Maintenance now mean the Super J admin only
  if (m === "all") return "on";
  if (m === "admins") return state.isAdmin ? "on" : "hidden";
  if (m === "maint") return "maint";
  return "hidden";
}
function firstOpenTool() {
  if (state.staffOnly) return "staffing";
  for (const t of ["requests", "pipeline", "training", "contacts", "insights"]) if (toolAccess(t) !== "hidden") return t;
  return "requests";
}
function applyAccess() {
  if (!state.user) return;
  for (const t of TOOLS) {
    const acc = toolAccess(t.id), m = toolMode(t.id);
    const item = t.id === "sharepoint" ? $("#rail-sharepoint") : t.id === "helper" ? null : $(`#rail [data-tool="${t.id}"]`);
    if (item) {
      item.hidden = acc === "hidden" || (t.id === "sharepoint" && !CFG.links?.sharepoint);
      item.classList.toggle("is-restricted", state.isSuper && m !== (t.base || "all"));
      item.dataset.flag = state.isSuper && m !== (t.base || "all") ? MODE_LABEL[m] : "";
      if (item.dataset.flag) item.title = `${t.label}: ${MODE_LABEL[m]} (only you see it this way)`; else item.removeAttribute("title");
    }
    if (t.id === "helper") { const am = $('#rail [data-tool="am"]'); if (am) am.hidden = !hubOpen().length; }
    if (t.id === "helper") { const h = $("#helper"); if (h) h.hidden = acc !== "on"; if (acc !== "on" && HP.open) toggleHelper(false); }
    const panel = $(`[data-tool-panel="${t.id}"]`);
    if (panel) {
      const maint = acc === "maint";
      panel.classList.toggle("is-maint", maint);
      let cover = $(":scope > .maint-cover", panel);
      if (maint && !cover) panel.insertAdjacentHTML("afterbegin", `<div class="maint-cover"><span class="maint-ico"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5a4 4 0 0 0 5 5L13 18l-3 3-4-4 3-3 6.5-6.5a4 4 0 0 0-1-1z"/></svg></span><h2>${esc(t.label)} is under maintenance</h2><p>We're making some improvements. Please check back soon.</p></div>`);
      if (!maint) cover?.remove();
    }
  }
  const su = $('#rail [data-tool="super"]'); if (su) su.hidden = !state.isSuper || sjHidden("superPage");
  const rp = $("#rail-present"); if (rp && state.isAdmin && !state.staffOnly) rp.hidden = sjHidden("present");
  const sdr = $('#rail [data-tool="staffing"]'); if (sdr) sdr.hidden = !sdCanSee() || SDC.enabled === false;
  const nar = $('#rail [data-tool="needs"]'); if (nar) nar.hidden = !state.isSuper || state.staffOnly || sjHidden("needs");
  const hbr = $('#rail [data-tool="hours"]'); if (hbr) hbr.hidden = !hbCanSee();
  const pfr = $('#rail [data-tool="proforma"]'); if (pfr) pfr.hidden = !pfCanSee();
  const acr = $('#rail [data-tool="accounts"]'); if (acr) acr.hidden = !acCanSee();
  const vcr = $('#rail [data-tool="videocall"]'); if (vcr) vcr.hidden = !vcCanSee();
  if (state.staffOnly) {   // staffing-only people: nothing else in the sidebar
    $$("#rail .rail-item").forEach((b) => { if (b.dataset.tool !== "staffing") b.hidden = true; });
    const more = $("[data-rail-more]"); if (more) more.hidden = true;
    const h = $("#helper"); if (h) h.hidden = true;
  }
  const oj = $("#pl-openjobs"); if (oj) oj.hidden = !state.isAdmin;
  if (currentTool && currentTool !== "super" && toolAccess(currentTool) === "hidden") setTool(firstOpenTool(), true);
  moveRailGlow();
}
function startSettings() {
  SET.unsub?.(); SJ.unsub?.();
  SET.unsub = state.store.watchSettings((d) => { SET.tools = d?.tools || {}; applyAccess(); if (currentTool === "super") renderSuper(); });
  SJ.unsub = state.store.watchSuperJ((d) => { SJ.hide = { ...SJ_DEFAULT, ...(d?.hide || {}) }; SJ.loaded = true; sjApply(); });
}
function stopSettings() { SET.unsub?.(); SET.unsub = null; SET.tools = {}; SJ.unsub?.(); SJ.unsub = null; SJ.loaded = false; }

/* ---------- Super J admin: hide parts of the dashboard from the other super admins ---------- */
const SJ_ITEMS = [
  ["superPage", "Super admin page", "The whole Super admin tab. They'd see the dashboard like a regular admin."],
  ["staffing", "Staffing desk", "The Staffing desk in the menu."],
  ["present", "Presentation", "The presentation, in Super admin and in the menu. Also hides it from admins."],
  ["newhire", "New hire training", "The new hire paths in Training. Hide = only you see them (for everyone, not just super admins)."],
  ["hoursbank", "HRA Scheduler", "Hours sold, used and left per client, and the weekly schedule. Locked in the database too."],
  ["videocall", "Help call", "Free 1-on-1 voice calls with screen sharing. Test."],
  ["accounts", "Accounts", "The list of our accounts with Request access. No passwords stored. Everyone signed in sees it when shown."],
  ["proforma", "Proposal Pro Forma", "Pricing, approvals, contracts and invoices. Locked in the database too. The rates stay yours only."],
  ["needs", "Needs assessment", "The Needs assessment page in the menu. Locked in the database too, not just hidden."],
  ["tools", "Tools", "The switches that choose who sees each tool. Locked in the database too."],
  ["people", "People", "The list of everyone with access."],
  ["archive", "Archived requests", "Erasing archived requests."]
];
const SJ_DEFAULT = { superPage: false, staffing: true, newhire: true, hoursbank: true, proforma: true, accounts: true, videocall: true, present: true, needs: true, tools: false, people: false, archive: false };
const SJ = { hide: { ...SJ_DEFAULT }, loaded: false, unsub: null };
// True when this part should be hidden for the signed-in person. Until the setting loads, hide (safer).
const sjHidden = (k) => !state.isOwner && (!SJ.loaded || Boolean(SJ.hide[k]));
function sjApply() {
  applyAccess();
  if (currentTool === "super" && (!state.isSuper || sjHidden("superPage"))) setTool("requests");
  else if (currentTool === "staffing" && !sdCanSee()) setTool("requests");
  else if (currentTool === "needs" && sjHidden("needs")) setTool("requests");
  else if (currentTool === "hours" && !hbCanSee()) setTool("requests");
  else if (currentTool === "proforma" && !pfCanSee()) setTool("requests");
  else if (currentTool === "accounts" && !acCanSee()) setTool("requests");
  else if (currentTool === "videocall" && !vcCanSee()) setTool("requests");
  if (!hbCanSee()) hbClose();
  else if (currentTool === "super") renderSuper();
  if (sjHidden("needs") && !$("#na")?.hidden) closeOverlay($("#na"));
}
async function sjToggle(k, hide) {
  const prev = SJ.hide[k];
  SJ.hide = { ...SJ.hide, [k]: hide }; renderSuper();
  try { await state.store.saveSuperJ({ hide: { [k]: hide }, updatedAt: new Date().toISOString() }); toast(`${SJ_ITEMS.find((i) => i[0] === k)[1]}: ${hide ? "hidden from other super admins" : "visible to super admins"}`, "var(--s-done)"); }
  catch (e) { console.error(e); SJ.hide = { ...SJ.hide, [k]: prev }; renderSuper(); toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}

const SUPER_ICONS = {
  meetings: '<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
  requests: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/>',
  pipeline: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M9 9.5V20"/>',
  insights: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 techcheck: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.3"/>',
  org: '<rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>',
  training: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  contacts: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><circle cx="12.5" cy="9" r="2"/><path d="M9.5 13.5a3 3 0 0 1 6 0"/>',
  sharepoint: '<circle cx="11" cy="8" r="5"/><circle cx="16.5" cy="14" r="4"/><circle cx="10" cy="17" r="3"/>',
  helper: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/>'
};
function peopleList() {
  const all = [...new Set([...SUPERS, ...ADMINS, ...MEMBERS])];
  return all.map((e) => {
    const p = PROF.byEmail.get(e);
    return { email: e, name: p?.name || nameFromEmail(e), uid: p?.uid, role: OWNERS.includes(e) && SUPERS.includes(e) && ADMINS.includes(e) && state.isOwner ? "owner" : SUPERS.includes(e) && ADMINS.includes(e) ? "super" : ADMINS.includes(e) ? "admin" : "member", hasProfile: Boolean(p) };
  }).sort((a, b) => ({ super: 0, admin: 1, member: 2 }[a.role] - { super: 0, admin: 1, member: 2 }[b.role]) || a.name.localeCompare(b.name));
}
function renderSuper() {
  const root = $("#super-root"); if (!root || !state.isSuper) return;
  const people = peopleList();
  const count = (r) => people.filter((p) => p.role === r).length;
  const archived = state.tickets.filter((t) => t.archived);
  const oldest = archived.map((t) => t.archivedAt || "").filter(Boolean).sort()[0];
  const ROLE = { owner: "Super J admin", super: "Super admin", admin: "Admin", member: "Member" };
  const H = (k) => sjHidden(k);
  const otherSupers = SUPERS.filter((e) => !OWNERS.includes(e)).map((e) => displayName(nameFromEmail(e), null, e).split(" ")[0]);
  const whoElse = otherSupers.length ? otherSupers.join(otherSupers.length === 2 ? " and " : ", ") : "Other super admins";
  const sjCard = state.isOwner ? `
      <section class="su-card su-sj">
        <div class="su-card-head"><h2><span class="su-sj-badge">J</span>Super J admin</h2><p>Only you see this. Choose what ${esc(whoElse)} can see as super admin${otherSupers.length === 1 ? "" : "s"}. You always see everything.</p></div>
        <div class="sj-viewas"><span><strong>View as</strong><small>See the dashboard the way others do. A bar at the bottom lets you switch or exit anytime.</small></span>
          <div class="sj-va-btns">${VIEWAS.map(([k, l, d]) => `<button type="button" data-viewas="${k}" title="${esc(d)}"><b>${esc(l)}</b><small>${esc(d)}</small></button>`).join("")}</div></div>
        <div class="su-tools">${SJ_ITEMS.map(([k, label, hint]) => { const hid = Boolean(SJ.hide[k]); return `
          <div class="su-tool">
            <span class="su-tool-ico">${svgI(hid ? '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.2-3.1 3.5M6.6 7.6C4.7 8.9 3.2 10.8 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.9-.4 4.1-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>' : '<path d="M2.5 12c1-1.5 4.5-6 9.5-6s8.5 4.5 9.5 6c-1 1.5-4.5 6-9.5 6s-8.5-4.5-9.5-6z"/><circle cx="12" cy="12" r="3"/>', 19)}</span>
            <span class="su-tool-text"><strong>${esc(label)}</strong><small>${esc(hint)}</small></span>
            <div class="su-seg" role="radiogroup" aria-label="${esc(label)} for other super admins"><button type="button" role="radio" aria-checked="${!hid}" class="${!hid ? "is-on" : ""} m-all" data-sj="${k}:show">Show</button><button type="button" role="radio" aria-checked="${hid}" class="${hid ? "is-on" : ""} m-off" data-sj="${k}:hide">Hide</button></div>
          </div>`; }).join("")}</div>
      </section>` : "";
  root.innerHTML = `
    <div class="su">
      <header class="su-head"><h1 class="hero-title">Super admin</h1><p class="hero-sub">${state.isOwner ? `${esc(whoElse)} can see this page too, except what you hide below.` : "Only super admins can see this page."}</p></header>
      ${sjCard}

      ${H("present") ? "" : `<section class="su-present">
        <span class="su-pr-ico">${svgI('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/><path d="M10 8.5v4l3.5-2-3.5-2z"/>', 22)}</span>
        <span><strong>Presentation mode</strong><small>A guided, full-screen walkthrough of the dashboard for leadership, with jumps into the live screens. Admins can open it too, from Presentation in the menu.</small></span>
        <button type="button" class="su-pr-btn" data-pz-open>${svgI('<path d="M8 5.5v13l10.5-6.5L8 5.5z"/>', 16)}Start presentation</button>
      </section>`}

      ${H("tools") ? "" : `<section class="su-card">
        <div class="su-card-head"><h2>Tools</h2><p>Choose who can see each tool. Changes apply right away for everyone who's signed in.</p></div>
        <div class="su-tools">${TOOLS.filter((t) => t.id !== "meetings" || CFG.meetingAssistant?.enabled).map((t) => { const m = toolMode(t.id); return `
          <div class="su-tool">
            <span class="su-tool-ico">${svgI(SUPER_ICONS[t.id] || "", 19)}</span>
            <span class="su-tool-text"><strong>${esc(t.label)}</strong><small>${esc(MODE_EFFECT[m])}</small></span>
            <div class="su-seg" role="radiogroup" aria-label="${esc(t.label)} visibility">${t.modes.map((x) => `<button type="button" role="radio" aria-checked="${x === m}" class="${x === m ? "is-on" : ""} m-${x}" data-su-mode="${t.id}:${x}">${esc(MODE_LABEL[x])}</button>`).join("")}</div>
          </div>`; }).join("")}</div>
      </section>`}

      ${H("people") ? "" : `<section class="su-card">
        <div class="su-card-head"><h2>People</h2><p>${people.length} ${people.length === 1 ? "person has" : "people have"} access: ${count("super") + count("owner")} super admin${count("super") + count("owner") === 1 ? "" : "s"}, ${count("admin")} admin${count("admin") === 1 ? "" : "s"}, ${count("member")} member${count("member") === 1 ? "" : "s"}.</p></div>
        <div class="su-people">${people.map((p) => `
          <div class="su-person"><span class="ldr-avatar su-av">${avatarInner(p.name, p.uid, p.email)}</span>
            <span class="su-person-text"><strong>${esc(p.name)}</strong><small>${esc(p.email)}</small></span>
            ${p.hasProfile ? "" : `<span class="su-hint">No profile yet</span>`}
            <span class="su-role is-${p.role}">${ROLE[p.role]}</span></div>`).join("")}</div>
        <p class="su-note">To add someone or change an access type, update the lists in <code>config.js</code> and <code>firestore.rules</code> (then publish the rules), and add their login in Firebase → Authentication.</p>
      </section>`}

      ${H("archive") ? "" : `<section class="su-card">
        <div class="su-card-head"><h2>Archived requests</h2><p>${archived.length ? `${archived.length} archived request${archived.length === 1 ? "" : "s"}${oldest ? `, the oldest archived ${esc(ago(oldest))}` : ""}. Erasing deletes them and their attachments for good.` : "The archive is empty."}</p></div>
        <div class="su-actions"><button type="button" class="btn su-danger" data-su-erase ${archived.length ? "" : "disabled"}><span class="btn-text">Erase ${archived.length || ""} archived request${archived.length === 1 ? "" : "s"}</span><span class="spinner" aria-hidden="true"></span></button></div>
      </section>`}
      ${!state.isOwner && ["present", "tools", "people", "archive"].every(H) ? `<p class="su-note">Nothing to manage here right now.</p>` : ""}
    </div>`;
}
async function setToolMode(id, mode, btn) {
  const prev = SET.tools[id];
  SET.tools = { ...SET.tools, [id]: mode };
  applyAccess(); renderSuper();
  try { await state.store.saveSettings({ tools: { [id]: mode }, updatedAt: new Date().toISOString(), updatedBy: state.user.name }); toast(`${TOOLS.find((t) => t.id === id).label}: ${MODE_LABEL[mode]}`, "var(--s-done)"); }
  catch (e) { console.error(e); SET.tools = { ...SET.tools, [id]: prev }; applyAccess(); renderSuper(); toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}
async function eraseArchived(btn) {
  const list = state.tickets.filter((t) => t.archived);
  if (!list.length) return;
  const yes = await confirmDialog({ title: `Erase ${list.length} archived request${list.length === 1 ? "" : "s"}?`, body: "They'll be deleted for good, including any attachments. This can't be undone.", confirm: "Erase", danger: true });
  if (!yes) return;
  closeOverlay($("#confirm"));
  btn.classList.add("is-loading"); btn.disabled = true;
  let ok = 0, failed = 0;
  for (const t of list) { try { await state.store.remove(t); ok++; } catch (e) { console.error(e); failed++; } }
  toast(failed ? `${ok} erased, ${failed} couldn't be deleted` : `${ok} archived request${ok === 1 ? "" : "s"} erased`, failed ? "#E2632B" : "var(--s-done)");
  renderSuper();
}

/* ---------- Profiles: display name + photo ---------- */
const PROF = { byUid: new Map(), byEmail: new Map(), unsub: null };
function avatarInner(name, uid, email) {
  const p = (uid && PROF.byUid.get(uid)) || (email && PROF.byEmail.get(lower(email)));
  return p?.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy" decoding="async"/>` : esc(initials(p?.name || name || "?"));
}
const displayName = (name, uid, email) => ((uid && PROF.byUid.get(uid)) || (email && PROF.byEmail.get(lower(email))))?.name || name;
function refreshUserUI() {
  if (!state.user) return;
  const me = PROF.byUid.get(state.user.uid);
  state.user.name = me?.name || state.user.baseName || state.user.name;
  $("#user-name").textContent = state.user.name;
  $("#user-role").textContent = state.staffOnly ? "Staffing desk" : state.isOwner ? "Super J admin" : state.isSuper ? "Super admin" : state.isAdmin ? "Admin" : "Team member";
  const av = $("#user-avatar"); av.innerHTML = avatarInner(state.user.name, state.user.uid, state.user.email); av.classList.toggle("has-photo", Boolean(me?.photo));
  const h = new Date().getHours();
  $("#greeting").textContent = `${h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"}, ${state.user.name.split(" ")[0]}`;
}
function startProfiles() {
  PROF.unsub?.();
  PROF.unsub = state.store.watchProfiles((list) => {
    PROF.byUid = new Map((list || []).map((p) => [p.uid, p]));
    PROF.byEmail = new Map((list || []).filter((p) => p.email).map((p) => [lower(p.email), p]));
    refreshUserUI();
    if (currentTool === "training") renderTraining();
  });
}
function stopProfiles() { PROF.unsub?.(); PROF.unsub = null; PROF.byUid = new Map(); PROF.byEmail = new Map(); }

const PRF = { photo: undefined };
function openProfile() {
  const me = PROF.byUid.get(state.user.uid) || {};
  PRF.photo = undefined; // undefined = unchanged, null = removed, string = new
  const photo = me.photo || null;
  $("#modal")?.classList.remove("is-picker");
  swapModal(`<div class="prof">
    <div class="prof-stage">
      <span class="prof-ring" aria-hidden="true"></span>
      <button type="button" class="prof-avatar${photo ? " has-photo" : ""}" data-prof-pick aria-label="Change your photo">
        <span class="prof-img" id="prof-img">${photo ? `<img src="${esc(photo)}" alt=""/>` : esc(initials(state.user.name))}</span>
        <span class="prof-cam" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><small>Change photo</small></span>
      </button>
      <input type="file" id="prof-file" accept="image/png,image/jpeg,image/webp,image/heic" hidden />
    </div>
    <h2 id="modal-title" class="prof-title">Your profile</h2>
    <p class="prof-hint">Drop a photo on the circle, or click it to choose one. It's resized automatically.</p>
    <label class="field"><span class="field-label">Your name</span><input id="prof-name" maxlength="60" value="${esc(state.user.name)}" autocomplete="name" /></label>
    <div class="prof-email">${esc(state.user.email)} · ${state.isAdmin ? "Admin" : "Team member"}</div>
    <p class="form-error" id="prof-error" role="alert"></p>
    <div class="modal-actions">
      ${photo ? `<button type="button" class="btn btn-ghost prof-remove" data-prof-remove>Remove photo</button>` : ""}
      <button type="button" class="btn btn-ghost" data-close>Cancel</button>
      <button type="button" class="btn btn-primary" data-prof-save><span class="btn-text">Save</span><span class="spinner" aria-hidden="true"></span></button>
    </div>
  </div>`);
  const av = $(".prof-avatar");
  ["dragenter", "dragover"].forEach((ev) => av.addEventListener(ev, (e) => { e.preventDefault(); av.classList.add("is-drop"); }));
  ["dragleave", "drop"].forEach((ev) => av.addEventListener(ev, (e) => { e.preventDefault(); av.classList.remove("is-drop"); }));
  av.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) loadProfilePhoto(f); });
  $("#prof-file").addEventListener("change", (e) => { const f = e.target.files?.[0]; if (f) loadProfilePhoto(f); });
}
async function loadProfilePhoto(file) {
  const err = $("#prof-error");
  if (!/^image\//.test(file.type)) { err.textContent = "Please choose an image (JPG or PNG)."; return; }
  if (file.size > 15 * 1024 * 1024) { err.textContent = "That image is too large. Please pick one under 15 MB."; return; }
  err.textContent = "";
  try {
    const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); });
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const S = 256, c = document.createElement("canvas"); c.width = S; c.height = S;
    const ctx = c.getContext("2d"), side = Math.min(img.width, img.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    let q = 0.86, out = c.toDataURL("image/jpeg", q);
    while (out.length > 60000 && q > 0.5) { q -= 0.08; out = c.toDataURL("image/jpeg", q); }
    PRF.photo = out;
    const box = $("#prof-img"); box.innerHTML = `<img src="${out}" alt=""/>`;
    const av = $(".prof-avatar"); av.classList.add("has-photo"); av.classList.remove("is-pop"); void av.offsetWidth; av.classList.add("is-pop");
  } catch (e) { console.error(e); err.textContent = "That image couldn't be read. Try a JPG or PNG."; }
}
async function saveProfile(btn) {
  const name = $("#prof-name").value.trim().replace(/\s+/g, " ");
  if (!name) { $("#prof-error").textContent = "Please enter your name."; $("#prof-name").focus(); return; }
  btn.classList.add("is-loading"); btn.disabled = true;
  const data = { name, email: state.user.email, updatedAt: new Date().toISOString() };
  if (PRF.photo !== undefined) data.photo = PRF.photo;
  try {
    await state.store.saveProfile(state.user.uid, data);
    const cur = PROF.byUid.get(state.user.uid) || {};
    PROF.byUid.set(state.user.uid, { ...cur, ...data, uid: state.user.uid }); PROF.byEmail.set(lower(state.user.email), PROF.byUid.get(state.user.uid));
    refreshUserUI();
    closeOverlay($("#modal"));
    toast("Profile saved", "var(--s-done)");
  } catch (e) {
    console.error(e); btn.classList.remove("is-loading"); btn.disabled = false;
    $("#prof-error").textContent = e?.code === "permission-denied" ? "Saving is blocked. An admin needs to publish the latest firestore.rules." : "Your profile couldn't be saved. Check your connection and try again.";
  }
}

/* Account Manager Dashboard: one sidebar item, three tools behind a switcher */
const HUB = [
  { id: "pipeline", label: "Client Pipeline", icon: '<path d="M4 5h16M4 12h16M4 19h10"/>' },
  { id: "training", label: "Training", icon: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>' },
  { id: "techcheck", label: "Tech checks", icon: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.3"/>' }
];
const HUB_KEY = "hra_hub_last";
const hubOpen = () => HUB.filter((h) => toolAccess(h.id) !== "hidden");
function renderHubNav(id) {
  const nav = $("#hub-nav"); if (!nav) return;
  const inHub = HUB.some((h) => h.id === id), list = hubOpen();
  nav.hidden = !inHub || list.length < 2;
  if (nav.hidden) return;
  nav.innerHTML = `<span class="hub-title">Account Manager Dashboard</span><div class="hub-seg" role="tablist"><span class="hub-pill" aria-hidden="true"></span>${list.map((h) => `<button type="button" class="hub-btn${h.id === id ? " is-on" : ""}" role="tab" aria-selected="${h.id === id}" data-hub="${h.id}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${h.icon}</svg>${h.label}<span class="hub-badge" data-hub-badge="${h.id}" hidden></span></button>`).join("")}</div>`;
  updateTrainingBadge();
  requestAnimationFrame(() => moveHubPill(true));
}
function moveHubPill(instant) {
  const on = $("#hub-nav .hub-btn.is-on"), pill = $("#hub-nav .hub-pill"); if (!on || !pill) return;
  if (instant) pill.style.transition = "none";
  pill.style.width = on.offsetWidth + "px"; pill.style.transform = `translateX(${on.offsetLeft - 4}px)`;
  if (instant) { void pill.offsetWidth; pill.style.transition = ""; }
}
addEventListener("resize", () => moveHubPill(true));

function setTool(id, silent) {
  if (id === "am") { const last = (() => { try { return localStorage.getItem(HUB_KEY); } catch { return ""; } })(); const list = hubOpen(); id = (list.find((h) => h.id === last) || list[0] || { id: "requests" }).id; }
  if (!$(`[data-tool-panel="${id}"]`)) id = "requests";
  if (id === "org" && !state.isAdmin) id = "requests";
  if (id === "super" && (!state.isSuper || sjHidden("superPage"))) id = "requests";
  if (id === "staffing" && !sdCanSee()) id = "requests";
  if (id === "needs" && (!state.isSuper || sjHidden("needs"))) id = "requests";
  if (id === "hours" && !hbCanSee()) id = "requests";
  if (id === "proforma" && !pfCanSee()) id = "requests";
  if (id === "accounts" && !acCanSee()) id = "requests";
  if (id === "videocall" && !vcCanSee()) id = "requests";
  if (state.staffOnly) id = "staffing";
  if (id !== "super" && id !== "staffing" && id !== "needs" && id !== "hours" && id !== "proforma" && id !== "accounts" && id !== "videocall" && toolAccess(id) === "hidden") id = firstOpenTool();
  const changed = id !== currentTool;
  currentTool = id;
  try { localStorage.setItem(TOOL_KEY, id); } catch {}
  const inHub = HUB.some((h) => h.id === id);
  if (inHub) { try { localStorage.setItem(HUB_KEY, id); } catch {} }
  $$("#rail .rail-item").forEach((b) => { const on = b.dataset.tool === id || (b.dataset.tool === "am" && inHub); b.classList.toggle("is-active", on); b.setAttribute("aria-current", on ? "page" : "false"); });
  if ($("#rail-more .rail-item.is-active")) setRailMore(true, true);
  renderHubNav(id);
  $$("[data-tool-panel]").forEach((m) => {
    const on = m.dataset.toolPanel === id;
    m.hidden = !on;
    if (on && changed && !reduceMotion) { m.classList.remove("tool-in"); void m.offsetWidth; m.classList.add("tool-in"); }
  });
  $(".topbar").classList.toggle("is-tool-pipeline", id !== "requests");
  moveRailGlow();
  if (id !== "pipeline" && PL.unsub) pausePipeline();
  if (id !== "techcheck" && TC.unsub) { TC.unsub(); TC.unsub = null; }   // results stream only while the page is open
  if (id === "techcheck") startTech();
  if (id === "pipeline") startPipeline();
  if (id === "insights") { IN.animate = true; startInsights(); }
  if (id === "training") { renderTraining(); } else { document.body.classList.remove("in-course"); stopTeamWatch(); }
  if (id === "super") renderSuper();
  if (id === "staffing") { SD.animate = true; renderStaffing(); }
  if (id === "needs") naOpenPage();
  if (id === "hours") hbOpenPage();
  if (id === "proforma") pfOpenPage();
  if (id === "accounts") acOpenPage();
  if (id === "videocall") vcOpenPage();
  if (id !== "proforma" && PF.dirty) pfSaveNow();
  if (id === "meetings") mtLoad();
  if (id === "org") startOrg();
  if (id === "contacts") { renderContacts(); if (!silent && matchMedia("(pointer: fine)").matches) setTimeout(() => $("#ct-q")?.focus({ preventScroll: true }), 350); }
  if (id === "requests") requestAnimationFrame(() => $$(".tabs, .seg").forEach(moveIndicator));
  if (!silent) window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

/* ==========================================================================
   Dropdown (shared by the pipeline and Insights)
   ========================================================================== */
const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function ddHTML(id, { label, value, options, align = "left", wide = false, triggerText = "", triggerIcon = "", primary = false }) {
  const cur = triggerText ? { label: triggerText } : options.find((o) => String(o.value) === String(value)) || options[0] || { label: "" };
  return `<div class="dd dd-${align}${wide ? " dd-wide" : ""}" data-dd="${esc(id)}">
    <button type="button" class="dd-trigger${primary ? " is-primary" : ""}" data-dd-toggle aria-haspopup="listbox" aria-expanded="false">
      ${triggerIcon}${label ? `<span class="dd-label">${esc(label)}</span>` : ""}<span class="dd-value">${esc(cur.label)}</span>
      <span class="dd-chev" aria-hidden="true">${CHEV}</span>
    </button>
    <div class="dd-menu pop" role="listbox" aria-label="${esc(label || "Options")}">
      ${options.map((o) => `<button type="button" role="option" class="dd-opt${String(o.value) === String(value) ? " is-selected" : ""}" data-dd-opt="${esc(String(o.value))}" aria-selected="${String(o.value) === String(value)}">
        ${o.dot ? `<span class="dd-dot" style="background:${o.dot}"></span>` : ""}<span class="dd-opt-text"><span>${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span><span class="dd-check">${CHECK}</span>
      </button>`).join("")}
    </div>
  </div>`;
}
function closeDropdowns(except) {
  $$(".dd.is-open").forEach((d) => { if (d !== except) { d.classList.remove("is-open"); $(".dd-trigger", d)?.setAttribute("aria-expanded", "false"); } });
}
function ddSelect(id, value) {
  if (id === "weeks") {
    const n = value === "all" ? 99 : Number(value) || 2;
    const total = (clientDoc(PL.client)?.sourcing || []).length || 8;
    PL.weekSel = Array.from({ length: Math.min(n, total) }, (_, i) => i);
    PL.weeksAll = false;
    saveViewPrefs({ pipelineWeekSel: PL.weekSel }); renderSheet(); return;
  }
  if (id === "tr-course") { TRS.teamCourse = value; renderTeam(); return; }
  if (id === "range") {
    PL.range.preset = value;
    if (value === "custom" && !PL.range.from && !PL.range.to) { const t = new Date(), a = new Date(); a.setDate(a.getDate() - 29); PL.range.from = isoDay(a); PL.range.to = isoDay(t); }
    saveRange(); PL.animate = true; renderPipeline(); return;
  }
  if (id.startsWith("sd-")) { sdFilter(id.slice(3), value); return; }
  if (id.startsWith("in-")) { onInsightsSelect(id.slice(3), value); }
}

/* ==========================================================================
   Client Pipeline (Workable)
   ========================================================================== */
const WK = CFG.workable || {};
const PSTATUS = {
  passed:       { label: "Client has passed on this candidate", short: "Client passed", fill: "FFFFFF", bar: "#A3B1C6" },
  in_process:   { label: "In Process", short: "In process", fill: "FFF2CC", bar: "#E0A800" },
  no_show:      { label: "Interview No Show", short: "No show", fill: "FA8E8E", bar: "#E5484D" },
  hired:        { label: "Hired", short: "Hired", fill: "D9EAD3", bar: "#2F9E44" },
  fell_through: { label: "Hired no-show or quit/fired/declined offer", short: "Fell through", fill: "CFE2F3", bar: "#3B82C4" }
};
// Every column a person can show. The first nine are the spreadsheet's columns, in its order.
const PL_COLS = [
  { key: "name",        label: "Name of Candidate Submitted",     w: 12,   xw: 24, locked: true },
  { key: "role",        label: "Role Submitted for (Job Title)",  w: 12,   xw: 30 },
  { key: "dAM",         label: "Date Submitted to AM",            w: 7.9,  xw: 14, date: true },
  { key: "submitted",   label: "Date Submitted to HM",            w: 7.9,  xw: 14, date: true },
  { key: "dIR",         label: "Date HM Interview Requested",     w: 7.9,  xw: 14, date: true },
  { key: "dIS",         label: "Date HM Interview Scheduled",     w: 7.9,  xw: 14, date: true },
  { key: "dOP",         label: "Date Moved to Offer Prep",        w: 7.9,  xw: 14, date: true },
  { key: "dOA",         label: "Date Offer Accepted",             w: 7.9,  xw: 14, date: true },
  { key: "startDate",   label: "Start Date",                      w: 8.5,  xw: 16, date: true, manual: true },
  { key: "recruiter",   label: "Recruiter",                       w: 8.5,  xw: 16 },
  { key: "stage",       label: "Workable Status",                 w: 10,   xw: 22 },
  { key: "notes",       label: "Recruiter Notes",                 w: 13.5,   xw: 60, wrap: true },
  { key: "statusLabel", label: "Status",                          w: 8,    xw: 18 },
  { key: "daysOpen",    label: "Days since submitted",            w: 6,    xw: 12, extra: true, num: true },
  { key: "hm",          label: "Hiring Manager",                  w: 9,    xw: 18, extra: true, manual: true },
  { key: "reqCode",     label: "Requisition #",                   w: 8,    xw: 12, extra: true, manual: true },
  // Client-only column: shown just for that client (typed in by the account manager).
  { key: "appStatus",   label: "Application Status",              w: 13,   xw: 24, manual: true, only: "Phoenix Products" }
];
const colForClient = (def, client = PL.client) => !def.only || sameName(def.only, client || "");
const COL_BY_KEY = Object.fromEntries(PL_COLS.map((c) => [c.key, c]));
const defaultCols = () => PL_COLS.map((c) => ({ key: c.key, on: !c.extra }));

function cellValue(r, key) {
  if (key === "statusLabel") return PSTATUS[r.status]?.short || "";
  if (key === "startDate" || key === "hm" || key === "reqCode" || key === "appStatus") return PL.edits?.[r.id]?.[key] || "";   // typed in by the account manager
  if (key === "stage") return r.stage ? r.stage + (r.dq ? " (disqualified)" : "") : "";
  if (key === "daysOpen") {
    if (!r.submitted) return "";
    const [y, m, d] = r.submitted.slice(0, 10).split("-").map(Number);
    return Math.max(0, Math.floor((Date.now() - new Date(y, m - 1, d)) / 86400e3));
  }
  return r[key] ?? "";
}
function visibleCols(client = PL.client) {
  const list = (PL.cols || defaultCols()).filter((c) => c.on && COL_BY_KEY[c.key] && colForClient(COL_BY_KEY[c.key], client)).map((c) => COL_BY_KEY[c.key]);
  return list.length ? list : [COL_BY_KEY.name];
}

/* ---- per-person column layout: saved to their account (and cached in this browser) ---- */
function normalizeCols(saved) {
  if (Array.isArray(saved) && saved.some((c) => ["interview", "hired", "roleHired"].includes(c?.key))) return defaultCols();
  const known = (Array.isArray(saved) ? saved : []).filter((c) => COL_BY_KEY[c?.key]);
  const missing = PL_COLS.filter((c) => !known.some((k) => k.key === c.key)).map((c) => ({ key: c.key, on: !c.extra && (!known.length || Boolean(c.only)) }));
  const out = [...known.map((c) => ({ key: c.key, on: Boolean(c.on) }))];
  for (const m of missing) {   // a new client-only column goes right after Requisition #
    const at = COL_BY_KEY[m.key].only ? out.findIndex((c) => c.key === "reqCode") : -1;
    at >= 0 ? out.splice(at + 1, 0, m) : out.push(m);
  }
  const name = out.find((c) => c.key === "name"); if (name) name.on = true;
  return out;
}
async function loadColPrefs() {
  const key = "hra_cols_" + state.user.uid;
  try { const cached = JSON.parse(localStorage.getItem(key)); if (cached) PL.cols = normalizeCols(cached); } catch {}
  try {
    const v = JSON.parse(localStorage.getItem("hra_view_" + state.user.uid)) || {};
    if (Array.isArray(v.pipelineWeekSel) && v.pipelineWeekSel.length) PL.weekSel = v.pipelineWeekSel.map(Number);
    if (Array.isArray(v.pipelineCollapsed)) PL.collapsed = new Set(v.pipelineCollapsed);
    if (Array.isArray(v.pipelineHidden)) PL.hidden = new Set(v.pipelineHidden);
    if (Array.isArray(v.pipelinePinned)) PL.pinned = v.pipelinePinned.filter((x) => typeof x === "string");
    if (v.pipelineRange?.preset) PL.range = { preset: v.pipelineRange.preset, from: v.pipelineRange.from || "", to: v.pipelineRange.to || "" };
  } catch {}
  if (!PL.cols) PL.cols = defaultCols();
  try {
    const prefs = await state.store.getPrefs(state.user.uid);
    if (Array.isArray(prefs?.pipelineWeekSel) && prefs.pipelineWeekSel.length) { PL.weekSel = prefs.pipelineWeekSel.map(Number); if (PL.started) renderSheet(); }
    if (Array.isArray(prefs?.pipelineCollapsed)) { PL.collapsed = new Set(prefs.pipelineCollapsed); if (PL.started) renderSheet(); }
    if (Array.isArray(prefs?.pipelinePinned)) { PL.pinned = prefs.pipelinePinned.filter((x) => typeof x === "string"); if (PL.started) renderPipeline(); }
    if (prefs?.pipelineColumns) { PL.cols = normalizeCols(prefs.pipelineColumns); try { localStorage.setItem(key, JSON.stringify(PL.cols)); } catch {} if (PL.started) renderSheet(); }
  } catch (e) { console.warn("Column preferences not loaded", e); }
}
function saveViewPrefs(data) {
  try { localStorage.setItem("hra_view_" + state.user.uid, JSON.stringify({ ...(JSON.parse(localStorage.getItem("hra_view_" + state.user.uid)) || {}), ...data })); } catch {}
  state.store.setPrefs(state.user.uid, data).catch((e) => console.warn(e));
}
let colSaveTimer = null;
function saveColPrefs() {
  try { localStorage.setItem("hra_cols_" + state.user.uid, JSON.stringify(PL.cols)); } catch {}
  clearTimeout(colSaveTimer);
  colSaveTimer = setTimeout(() => state.store.setPrefs(state.user.uid, { pipelineColumns: PL.cols }).catch((e) => console.warn(e)), 600);
}
const PL = { colFilters: {}, hidden: new Set(), pinned: [], pinFlash: null, clQ: "", clShowHidden: false, range: { preset: "all", from: "", to: "" }, weekSel: [0, 1], weeksAll: false, collapsed: new Set(), pop: null, cols: null, animate: true, started: false, clients: [], meta: null, ams: [], am: null, client: null, filter: new Set(), search: "", newest: false, unsub: null, timer: null };

const fmtDay = (iso) => { if (!iso) return ""; const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return y ? `${m}/${d}/${y}` : String(iso); };
const sameName = (a, b) => lower(a) === lower(b);

function buildAms() {
  let ams = PL.store === "demo" ? demoAms() : (WK.accountManagers || []).map((a) => ({ ...a, clients: [...(a.clients || [])] }));
  // account managers from Workable (owner of each client's latest requisition); config.js assignments win
  const fromWk = PL.store === "demo" ? {} : PL.meta?.ams || {};
  const taken = new Set(ams.flatMap((a) => (a.clients || []).map(lower)));
  for (const c of PL.clients) {
    const who = fromWk[c.name]; if (!who || taken.has(lower(c.name))) continue;
    let am = ams.find((a) => sameName(a.name, who));
    if (!am) { am = { name: who, email: "", clients: [], fromWorkable: true }; ams.push(am); }
    am.clients.push(c.name); taken.add(lower(c.name));
  }
  ams = ams.filter((a) => (a.clients || []).length || !a.fromWorkable);
  const assigned = new Set(ams.flatMap((a) => (a.clients || []).map(lower)));
  const loose = PL.clients.filter((c) => !assigned.has(lower(c.name))).map((c) => c.name);
  if (loose.length) ams.push({ name: "Unassigned", email: "", clients: loose, unassigned: true });
  ams.forEach((a) => { a.isMe = Boolean(a.email) && lower(a.email) === state.user.email; });
  return ams;
}

function startPipeline() {
  if (PL.started) return;
  PL.started = true;
  PL.cols = null;
  loadColPrefs();
  PL.testData = !state.store.demo && Boolean(WK.testData);
  PL.store = state.store.demo || PL.testData ? "demo" : "firebase";
  renderPipelineLoading();
  if (PL.store === "demo") {
    const synced = new Date(Date.now() - 11 * 60e3).toISOString();
    setTimeout(() => onPipelineData(demoClients().map((c) => ({ ...c, updatedAt: synced })), { ok: true, lastSync: synced, demo: true, test: PL.testData }), 160);
  } else {
    PL.unsub = state.store.watchPipeline(onPipelineData);
  }
  clearInterval(PL.timer);
  PL.timer = setInterval(renderSync, 30e3);
}

/* Leaving Client Pipeline: drop the live connection (data stays on screen for Insights/helper).
   Coming back within 30 minutes only costs the documents that changed, thanks to offline persistence. */
function pausePipeline() {
  PL.unsub?.(); PL.unsub = null; PL.started = false;
  clearInterval(PL.timer);
}

function stopPipeline() {
  Object.assign(IN, { am: "", client: "", recruiter: "", showAll: false, animate: true, data: null, pop: null, removed: defaultRemoved(), loadedAt: null, loading: false });
  insightsLayoutLoaded = false;
  PL.unsub?.(); PL.unsub = null; clearInterval(PL.timer);
  Object.assign(PL, { pop: null, cols: null, started: false, clients: [], meta: null, ams: [], am: null, client: null, filter: new Set(), search: "", pinned: [], hidden: new Set() });
}

function onPipelineData(clients, meta) {
  if (!PL.clients.length) PL.animate = true;
  PL.clients = clients || [];
  PL.meta = meta || null;
  PL.ams = buildAms();
  if (!PL.am || !PL.ams.some((a) => a.name === PL.am)) {
    // open on: me → an account manager with synced clients (or "Unassigned" if that's where the data is) → the first one
    const hasData = (a) => (a.clients || []).some((n) => PL.clients.some((c) => sameName(c.name, n) && (c.candidates || []).length));
    PL.am = (PL.ams.find((a) => a.isMe && hasData(a)) || PL.ams.find(hasData) || PL.ams.find((a) => a.isMe) || PL.ams[0])?.name || null;
  }
  renderPipeline();
  if (currentTool === "insights") renderInsights();
}

function amObj() { return PL.ams.find((a) => a.name === PL.am); }
function amClients() {
  const am = amObj();
  return (am?.clients || []).map((n) => PL.clients.find((c) => sameName(c.name, n)) || { name: n, candidates: [], sourcing: [], empty: true });
}

const clientDoc = (name) => PL.clients.find((c) => sameName(c.name, name));
function freshness() {
  const times = [PL.meta?.lastSync, PL.meta?.lastClientSync?.at, clientDoc(PL.client)?.updatedAt].filter(Boolean).map((t) => new Date(t).getTime());
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

/* Large clients are saved in parts (<id>__p2, __p3…) to stay under Firestore's 1 MB record limit; join them back. */
function mergeClientParts(list) {
  const parts = new Map();
  for (const d of list) if (d.partOf) { if (!parts.has(d.partOf)) parts.set(d.partOf, []); parts.get(d.partOf).push(d); }
  return list.filter((d) => !d.partOf).map((d) => {
    const extra = (parts.get(d.id) || []).sort((a, b) => (a.part || 0) - (b.part || 0));
    return extra.length ? { ...d, candidates: [...(d.candidates || []), ...extra.flatMap((p) => p.candidates || [])] } : d;
  });
}

function renderSync() {
  const el = $("#pl-sync"); if (!el) return;
  const m = PL.meta ? { ...PL.meta, lastSync: freshness() || PL.meta.lastSync } : null;
  el.className = "sync-chip";
  if (m?.running) {
    el.classList.add("is-running");
    $("span", el).textContent = "Updating from Workable";
    return;
  }
  if (m?.error === "permission-denied") { el.classList.add("is-bad"); $("span", el).textContent = "No access to Workable data"; return; }
  if (m?.mode === "first-load" && m.firstLoad?.total) { el.classList.add("is-wait"); $("span", el).textContent = `First load in progress: ${m.firstLoad.done} of ${m.firstLoad.total} jobs`; return; }
  if (!m || !m.lastSync) {
    if (m && PL.clients.length) { $("span", el).textContent = `${PL.clients.length} client${PL.clients.length === 1 ? "" : "s"} loaded, full sync pending`; el.title = "Some clients were refreshed one at a time; the first full load hasn't run yet."; return; }
    el.classList.add("is-wait"); $("span", el).textContent = PL.store === "demo" ? "Demo data" : "Waiting for first sync"; return;
  }
  if (m.ok === false) { el.classList.add("is-bad"); $("span", el).textContent = `Last sync failed, showing ${ago(m.lastSync)} data`; el.title = m.message || ""; return; }
  const mins = (Date.now() - new Date(m.lastSync)) / 60e3;
  if (mins > (WK.syncEveryMinutes || 30) * 6) el.classList.add("is-wait");
  $("span", el).textContent = m.test ? "Test data (made up)" : `${m.demo ? "Demo data, synced" : "Synced"} ${ago(m.lastSync)}`;
  el.title = m.lastSync ? `Last Workable sync: ${fullDate(m.lastSync)}` : "";
}

function renderPipelineLoading() {
  $("#pl-ams").innerHTML = `<span class="am-trigger is-skel"><span class="sk" style="width:150px"></span></span>`;
  $("#pl-clients").innerHTML = "";
  $("#pl-sheet").innerHTML = `<div class="sheet-card">${skeleton()}</div>`;
  renderSync();
}

function renderPipeline() {
  renderSync();
  const panel = $('[data-tool-panel="pipeline"]');
  let tb = $(".pl-testbar", panel);
  if (PL.meta?.test) {
    if (!tb) { panel.insertAdjacentHTML("afterbegin", `<div class="pl-testbar"><span class="pl-testbar-ico">${MSGR_ICONS.info}</span><div><strong>Test data</strong><span>These clients and candidates are made up, so you can try everything safely.${state.isAdmin ? " Admins: set <code>workable.testData</code> to <code>false</code> in config.js once Workable is connected." : ""}</span></div></div>`); }
  } else tb?.remove();
  const amsEl = $("#pl-ams");
  if (!PL.ams.length) {
    amsEl.innerHTML = "";
    $("#pl-clients").innerHTML = "";
    $("#pl-sheet").innerHTML = `<div class="sheet-card">${empty("No account managers set up yet", "Add account managers and their clients in config.js, under workable.accountManagers.").replace(/<li/g, "<div").replace(/<\/li>/g, "</div>")}</div>`;
    return;
  }
  const cur = amObj();
  const open = PL.pop === "am";
  const amLine = (a) => `<span class="am-avatar">${esc(a.unassigned ? "?" : initials(a.name))}</span>
      <span class="am-text"><span class="am-name">${esc(a.name)}</span><span class="am-sub">${(a.clients || []).length} client${(a.clients || []).length === 1 ? "" : "s"}</span></span>
      ${a.isMe ? `<span class="am-you">You</span>` : ""}`;
  amsEl.innerHTML = `
    <div class="am-select${open ? " is-open" : ""}">
      <button type="button" class="am-trigger${cur?.isMe ? " is-me" : ""}" data-pop="am" aria-haspopup="listbox" aria-expanded="${open}" aria-labelledby="pl-am-label">
        ${cur ? amLine(cur) : ""}
        <span class="am-chev" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span>
      </button>
      <div class="am-menu pop" role="listbox" aria-label="Account managers" ${open ? "" : "hidden"}>
        ${PL.ams.map((a, i) => `
          <button type="button" role="option" class="am-option${a.name === PL.am ? " is-selected" : ""}${a.isMe ? " is-me" : ""}${a.unassigned ? " is-loose" : ""}" data-am="${esc(a.name)}" aria-selected="${a.name === PL.am}" style="--i:${i}">
            ${amLine(a)}
            <span class="am-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
          </button>`).join("")}
      </div>
    </div>`;

  const list = amClients();
  const visible = list.filter((c) => !PL.hidden.has(c.name));
  if (!PL.client || !list.some((c) => sameName(c.name, PL.client)) || (PL.hidden.has(PL.client) && visible.length)) PL.client = (visible[0] || list[0])?.name || null;
  renderClientPicker(list);
  $("#pl-download").disabled = !list.length;
  renderSheet();
}

/* ---------- Drag a column header left or right to move it (saved to your account, like the Columns menu) ---------- */
let thDrag = null;
document.addEventListener("dragstart", (e) => { const th = e.target instanceof Element && e.target.closest("th[data-th-key]"); if (!th) return; thDrag = th.dataset.thKey; th.classList.add("is-th-drag"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", thDrag); } catch {} });
document.addEventListener("dragover", (e) => { const th = e.target instanceof Element && e.target.closest("th[data-th-key]"); if (!th || !thDrag) return; e.preventDefault(); const r = th.getBoundingClientRect(), before = e.clientX < r.left + r.width / 2; $$("th.is-th-over-l, th.is-th-over-r").forEach((x) => x.classList.remove("is-th-over-l", "is-th-over-r")); if (th.dataset.thKey !== thDrag) th.classList.add(before ? "is-th-over-l" : "is-th-over-r"); });
document.addEventListener("drop", (e) => {
  const th = e.target instanceof Element && e.target.closest("th[data-th-key]"); if (!th || !thDrag) return; e.preventDefault();
  const to = th.dataset.thKey, r = th.getBoundingClientRect(), before = e.clientX < r.left + r.width / 2;
  if (to !== thDrag) { const i = PL.cols.findIndex((c) => c.key === thDrag); const [it] = PL.cols.splice(i, 1); let j = PL.cols.findIndex((c) => c.key === to); if (!before) j++; PL.cols.splice(j, 0, it); saveColPrefs(); renderSheet(); }
  thDrag = null;
});
document.addEventListener("dragend", () => { thDrag = null; $$("th.is-th-drag, th.is-th-over-l, th.is-th-over-r").forEach((x) => x.classList.remove("is-th-drag", "is-th-over-l", "is-th-over-r")); });

/* ---------- Column filters: a small list of the values that exist in that column ---------- */
const COLF_BLANK = "(Blank)";
function colfValue(r, key) {
  const col = COL_BY_KEY[key]; let v = cellValue(r, key);
  if (col?.date) { if (!v || !/^\d{4}-\d{2}/.test(v)) return COLF_BLANK; const [y, m] = v.split("-"); return new Date(+y, +m - 1, 1).toLocaleDateString([], { month: "short", year: "numeric" }); }
  v = String(v ?? "").split("\n")[0].trim();
  return v ? (v.length > 70 ? v.slice(0, 70) + "…" : v) : COLF_BLANK;
}
function colfRows() {
  const c = clientDoc(PL.client); const rb = rangeBounds();
  return (c?.candidates || []).filter((r) => !rb || inRange(r, rb));
}
function openColf(key, anchor) {
  closeColf();
  const col = COL_BY_KEY[key]; if (!col) return;
  const counts = new Map();
  for (const r of colfRows()) { const v = colfValue(r, key); counts.set(v, (counts.get(v) || 0) + 1); }
  let vals = [...counts.entries()];
  if (col.date) vals.sort((a, b) => a[0] === COLF_BLANK ? 1 : b[0] === COLF_BLANK ? -1 : new Date("1 " + b[0]) - new Date("1 " + a[0]));
  else vals.sort((a, b) => a[0] === COLF_BLANK ? 1 : b[0] === COLF_BLANK ? -1 : b[1] - a[1] || a[0].localeCompare(b[0]));
  const sel = new Set(PL.colFilters[key] || []);
  const pop = document.createElement("div");
  pop.className = "colf-pop pop"; pop.id = "colf-pop"; pop.dataset.key = key;
  pop.innerHTML = `<div class="colf-head"><strong>${esc(col.label)}</strong>${sel.size ? `<button type="button" class="link-btn" data-colf-reset>Clear</button>` : ""}</div>
    ${vals.length > 8 ? `<label class="search colf-search"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg><input type="search" id="colf-q" placeholder="Search" autocomplete="off"/></label>` : ""}
    <div class="colf-list">${vals.length ? vals.map(([v, n], i) => `<button type="button" class="colf-opt${sel.has(v) ? " is-on" : ""}" data-colf-val="${esc(v)}" style="--i:${Math.min(i, 12)}"><span class="st-box"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="colf-v${v === COLF_BLANK ? " is-blank" : ""}" title="${esc(v)}">${esc(v)}</span><span class="st-n">${n}</span></button>`).join("") : `<p class="colf-none">Nothing to filter yet.</p>`}</div>`;
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect(), w = 300;
  pop.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w + 8)) + "px";
  pop.style.top = Math.min(r.bottom + 8, window.innerHeight - 140) + "px";
  pop.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 24) + "px";
  anchor.classList.add("is-open");
  setTimeout(() => $("#colf-q")?.focus(), 30);
}
function closeColf() { $("#colf-pop")?.remove(); $$(".colf-btn.is-open").forEach((b) => b.classList.remove("is-open")); }
function toggleColfValue(key, v) {
  const set = new Set(PL.colFilters[key] || []); set.has(v) ? set.delete(v) : set.add(v);
  if (set.size) PL.colFilters[key] = [...set]; else delete PL.colFilters[key];
  renderSheet();
  const btn = $(`[data-colf="${key}"]`); if (btn) openColf(key, btn);
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  const b = t.closest("[data-colf]"); if (b) { e.stopPropagation(); $("#colf-pop")?.dataset.key === b.dataset.colf ? closeColf() : openColf(b.dataset.colf, b); return; }
  const pop = t.closest("#colf-pop");
  if (pop) { const o = t.closest("[data-colf-val]"); if (o) toggleColfValue(pop.dataset.key, o.dataset.colfVal); if (t.closest("[data-colf-reset]")) { delete PL.colFilters[pop.dataset.key]; renderSheet(); closeColf(); } return; }
  if ($("#colf-pop")) closeColf();
}, true);
document.addEventListener("input", (e) => { if (e.target.id !== "colf-q") return; const q = lower(e.target.value); $$("#colf-pop .colf-opt").forEach((o) => { o.hidden = q && !lower(o.dataset.colfVal).includes(q); }); });
document.addEventListener("keydown", (e) => {
  if (e.target.id === "cv-text" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendComment(); return; }
  if (e.key === "Escape" && $("#colf-pop")) closeColf();
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "tn-text") { e.preventDefault(); $("[data-tn-add]")?.click(); }
});
document.addEventListener("scroll", (e) => { if ($("#colf-pop") && !e.target?.closest?.("#colf-pop")) closeColf(); }, true);

const slug = (s) => lower(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "client";
/* ---------- Manual start dates: one small Firebase record per client, read only for the client on screen ---------- */
function watchClientEdits() {
  const id = PL.client ? slug(PL.client) : "";
  if (id === PL.editsFor) return;
  PL.editsUnsub?.(); PL.edits = {}; PL.teamNotes = {}; PL.editsFor = id;
  if (!id) return;
  PL.editsUnsub = state.store.watchEdits(id, (d) => {
    PL.edits = d?.starts || {}; PL.teamNotes = d?.notes || {};
    if (currentTool === "pipeline") renderSheet();
    if (PL.noteOpen && !$("#note-modal")?.hidden) renderNoteBody(PL.noteOpen);
  });
}
/* Manual fields the account manager types in (Start Date, Hiring Manager, Requisition #, and Application Status for Phoenix Products). Saved per client in Firebase, never touched by the Workable sync. */
const MANUAL = { startDate: { label: "Start date", type: "date" }, hm: { label: "Hiring manager", type: "text", max: 80, ph: "Name" }, reqCode: { label: "Requisition #", type: "text", max: 40, ph: "Req #" }, appStatus: { label: "Application status", type: "combo", max: 60, ph: "Or type a label", options: ["In Process", "Completed", "Needs to be contacted"] } };
// Application Status colors: the three standard choices; anything typed in is a custom label (blue).
const asTone = (v) => ({ "in process": "amber", completed: "green", "needs to be contacted": "red" })[lower(v || "")] || "blue";
function openStartPicker(btn) {
  const id = btn.dataset.sd, key = btn.dataset.sdKey || "startDate", f = MANUAL[key] || MANUAL.startDate, cur = PL.edits?.[id]?.[key] || "";
  const td = btn.closest("td");
  const A = `data-sd-input="${esc(id)}" data-sd-key="${key}" aria-label="${f.label}"`;
  if (f.type === "combo") {   // pick a standard choice, or type a custom label in the same field
    const custom = cur && !f.options.includes(cur) ? cur : "";
    td.innerHTML = `<span class="sd-edit is-combo"><span class="as-opts">${f.options.map((o) => `<button type="button" class="as-pill as-opt tone-${asTone(o)}${o === cur ? " is-cur" : ""}" data-as-pick="${esc(id)}" data-sd-key="${key}" data-val="${esc(o)}"><i></i>${esc(o)}</button>`).join("")}</span><span class="as-type"><input type="text" value="${esc(custom)}" maxlength="${f.max}" placeholder="${f.ph}" autocomplete="off" ${A}/>${cur ? `<button type="button" class="sd-clear" data-sd-clear="${esc(id)}" data-sd-key="${key}" aria-label="Remove ${f.label.toLowerCase()}" title="Remove">×</button>` : ""}</span></span>`;
  } else
  td.innerHTML = `<span class="sd-edit${f.type !== "date" ? " is-text" : ""}">${f.type === "date" ? `<input type="date" value="${esc(cur)}" ${A}/>` : `<input type="text" value="${esc(cur)}" maxlength="${f.max}" placeholder="${f.ph}" autocomplete="off" ${A}/>`}${cur ? `<button type="button" class="sd-clear" data-sd-clear="${esc(id)}" data-sd-key="${key}" aria-label="Remove ${f.label.toLowerCase()}" title="Remove">×</button>` : ""}</span>`;
  const inp = td.querySelector("input"); inp.focus();
  if (f.type === "date") { try { inp.showPicker?.(); } catch {} } else inp.select();
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); inp.blur(); }
    else if (e.key === "Escape") { e.stopPropagation(); inp.dataset.cancel = "1"; inp.value = cur; renderSheet(); }
  });
  inp.addEventListener("blur", () => setTimeout(() => { if (!td.contains(document.activeElement) && td.querySelector(".sd-edit")) renderSheet(); }, 150));
}
async function saveStartDate(id, value, key = "startDate") {
  const f = MANUAL[key] || MANUAL.startDate, cur = PL.edits?.[id]?.[key] || "";
  if ((value || "") === cur) { renderSheet(); return; }
  const cid = slug(PL.client || "");
  const e = { ...(PL.edits?.[id] || {}) }; if (value) e[key] = value; else delete e[key];
  PL.edits = { ...PL.edits, [id]: { ...e, by: state.user.name } };
  renderSheet();
  try { await state.store.saveStart(cid, id, value, state.user.name, key); toast(value ? `${f.label} saved` : `${f.label} removed`, "var(--s-done)"); }
  catch (err) { console.error(err); toast(err?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : `Couldn't save the ${f.label.toLowerCase()}.`, "#E2632B"); }
}

/* ---------- One client selector (replaces the row of tabs) ---------- */
function clientStats(c) {
  const inR = (c.candidates || []).filter((r) => inRange(r));
  const last = (c.candidates || []).map((r) => r.submitted || "").filter(Boolean).sort().pop() || "";
  const days = last ? Math.floor((Date.now() - new Date(last + "T12:00:00")) / 86400e3) : null;
  return { n: inR.length, live: inR.filter((r) => r.status === "in_process").length, last, days, inactive: days == null || days > 60 };
}
function clientRowHTML(c, isHidden) {
  const st = clientStats(c), cur = sameName(c.name, PL.client);
  const when = st.last ? (st.days === 0 ? "today" : st.days === 1 ? "yesterday" : st.days < 60 ? `${st.days} days ago` : new Date(st.last + "T12:00:00").toLocaleDateString([], { month: "short", year: "numeric" })) : "no submissions";
  return `<div class="cl-row${cur ? " is-current" : ""}${isHidden ? " is-hidden" : ""}">
    <button type="button" class="cl-pick" data-cl-pick="${esc(c.name)}" role="option" aria-selected="${cur}">
      <span class="cl-name">${esc(c.name)}${st.inactive && !isHidden ? `<em class="cl-inactive">Inactive</em>` : ""}</span>
      <span class="cl-meta">${st.live ? `<b><i></i>${st.live} in process</b> · ` : ""}${st.n} submitted · last ${esc(when)}</span>
    </button>
    <button type="button" class="cl-pin${isPinned(c.name) ? " is-on" : pinnedClients().length >= PIN_MAX ? " is-full" : ""}" data-cl-pin="${esc(c.name)}" aria-pressed="${isPinned(c.name)}" title="${isPinned(c.name) ? "Unpin" : pinnedClients().length >= PIN_MAX ? `${PIN_MAX} clients pinned: unpin one first` : "Pin next to the client menu (only for you)"}" aria-label="${isPinned(c.name) ? "Unpin" : "Pin"} ${esc(c.name)}">${isPinned(c.name) ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5z"/><path d="M12 14v6" fill="none"/></svg>` : `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5z"/><path d="M12 14v6"/></svg>`}</button>
    <button type="button" class="cl-hide" data-cl-hide="${esc(c.name)}" title="${isHidden ? "Show this client again" : "Hide this client (only for you)"}" aria-label="${isHidden ? "Show" : "Hide"} ${esc(c.name)}">${isHidden ? `<span>Show</span>` : `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3.2 3.8M6.4 7.6C4.2 9.2 3 12 3 12s4 6 9 6a8.6 8.6 0 0 0 3.4-.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>`}</button>
  </div>`;
}
function renderClientList(list) {
  const box = $("#cl-list"); if (!box) return;
  const q = lower(PL.clQ.trim());
  const match = (c) => !q || lower(c.name).includes(q);
  const shown = list.filter((c) => !PL.hidden.has(c.name) && match(c));
  const hidden = list.filter((c) => PL.hidden.has(c.name) && match(c));
  box.innerHTML = (shown.length ? shown.map((c) => clientRowHTML(c, false)).join("") : `<p class="cl-empty">${q ? "No clients match." : "All clients are hidden."}</p>`)
    + (hidden.length ? `<button type="button" class="cl-hidden-head${PL.clShowHidden || q ? " is-open" : ""}" data-cl-hidden>Hidden clients <b>${hidden.length}</b><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
      ${PL.clShowHidden || q ? hidden.map((c) => clientRowHTML(c, true)).join("") : ""}` : "");
}
function renderClientPicker(list) {
  const el = $("#pl-clients"); if (!el) return;
  const c = list.find((x) => sameName(x.name, PL.client));
  const open = PL.pop === "client";
  const st = c ? clientStats(c) : null;
  const hiddenN = list.filter((x) => PL.hidden.has(x.name)).length;
  el.innerHTML = list.length || pinnedClients().length ? `<div class="cl-bar">${list.length ? `<div class="cl-select${open ? " is-open" : ""}">
      <button type="button" class="cl-trigger" data-pop="client" aria-haspopup="listbox" aria-expanded="${open}">
        <span class="cl-trigger-label">Client <em>${list.length - hiddenN} of ${list.length}</em></span>
        <span class="cl-trigger-name">${esc(c?.name || "Choose a client")}</span>
        ${st?.live ? `<span class="cl-live"><i></i>${st.live}</span>` : ""}
        <svg class="cl-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="cl-menu pop" ${open ? "" : "hidden"}>
        <label class="search cl-search"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg><input id="cl-q" type="search" placeholder="Find a client" value="${esc(PL.clQ)}" autocomplete="off"/></label>
        <div class="cl-list" id="cl-list" role="listbox" aria-label="Clients"></div>
        <p class="cl-foot">Pin a client to keep it one click away. Pins and hidden clients only change your own view.</p>
      </div>
    </div>` : ""}${pinsHtml()}</div>` : "";
  if (open) { renderClientList(list); setTimeout(() => { const q = $("#cl-q"); if (q && document.activeElement !== q) q.focus(); $(".cl-row.is-current")?.scrollIntoView({ block: "nearest" }); }, 30); }
}
/* ---------- Pinned clients: one-click chips next to the client menu (saved to your account) ---------- */
const isPinned = (name) => (PL.pinned || []).some((n) => sameName(n, name));
const amOfClient = (name) => (PL.ams || []).find((a) => (a.clients || []).some((n) => sameName(n, name)));
const PIN_MAX = 5;   // enough to fit next to the client menu without scrolling
const pinnedClients = () => (PL.pinned || []).filter((n) => amOfClient(n)).slice(0, PIN_MAX);   // a renamed or removed client quietly drops out
function pinsHtml() {
  const pins = pinnedClients();
  if (!pins.length) return "";   // nothing pinned: no extra UI
  return `<div class="cl-pins" role="toolbar" aria-label="Pinned clients">${pins.map((n, i) => {
    const c = clientDoc(n), st = c ? clientStats(c) : null, cur = sameName(n, PL.client), am = amOfClient(n);
    return `<span class="cl-chip${cur ? " is-current" : ""}${PL.pinFlash && sameName(PL.pinFlash, n) ? " is-new" : ""}" style="--i:${i}">
      <button type="button" class="cl-chip-go" data-pin-go="${esc(n)}" aria-pressed="${cur}" title="${esc(n)}${am && am.name !== PL.am ? ` · ${esc(am.name)}` : ""}"><span class="cl-chip-name">${esc(n)}</span>${st?.live ? `<b class="cl-chip-live" title="${st.live} in process"><i></i>${st.live}</b>` : ""}</button>
      <button type="button" class="cl-chip-x" data-pin-x="${esc(n)}" aria-label="Unpin ${esc(n)}" title="Unpin">×</button>
    </span>`; }).join("")}</div>`;
}
function togglePin(name) {
  const on = !isPinned(name);
  if (on && pinnedClients().length >= PIN_MAX) {
    toast(`You can pin up to ${PIN_MAX} clients. Unpin one first.`, "#E2632B");
    $$(".cl-chip").forEach((c) => { c.classList.remove("is-full"); void c.offsetWidth; c.classList.add("is-full"); });
    return false;
  }
  PL.pinned = on ? [...pinnedClients(), name] : (PL.pinned || []).filter((n) => !sameName(n, name));
  PL.pinFlash = on ? name : null;
  saveViewPrefs({ pipelinePinned: PL.pinned });
  toast(on ? `${name} pinned` : `${name} unpinned`, "var(--s-progress)");
  setTimeout(() => { PL.pinFlash = null; }, 900);
  return true;
}
function goPinned(name) {
  const am = amOfClient(name); if (!am) return;
  if (am.name !== PL.am) { PL.am = am.name; PL.filter.clear(); PL.search = ""; PL.colFilters = {}; }
  PL.client = name; PL.pop = null; PL.animate = true; renderPipeline();
}
function toggleHiddenClient(name) {
  PL.hidden.has(name) ? PL.hidden.delete(name) : PL.hidden.add(name);
  saveViewPrefs({ pipelineHidden: [...PL.hidden] });
  toast(PL.hidden.has(name) ? `${name} hidden. Find it under “Hidden clients”.` : `${name} is visible again`, "var(--s-progress)");
}

/* re-render the table when crossing the compact-date width */
{ let wasCompact = null, t = null; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { const c = compactDates(); if (wasCompact !== null && c !== wasCompact && currentTool === "pipeline") renderSheet(); wasCompact = c; }, 150); }); }

/* ---------- Candidate table inner scroll: fades + back-to-top ---------- */
function plScrollState(el) {
  const box = el?.closest(".pl-scroll-box"); if (!box) return;
  const up = el.scrollTop > 4, down = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
  box.classList.toggle("can-up", up); box.classList.toggle("can-down", down); box.classList.toggle("show-top", el.scrollTop > 320);
}
document.addEventListener("scroll", (e) => { if (e.target?.matches?.("[data-pl-scroll]")) plScrollState(e.target); }, true);
new MutationObserver(() => $$("[data-pl-scroll]").forEach(plScrollState)).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("resize", () => $$("[data-pl-scroll]").forEach(plScrollState));

/* ---------- Date range ---------- */
const RANGE_OPTS = [
  { value: "all", label: "All dates" }, { value: "week", label: "This week" }, { value: "30", label: "Last 30 days" },
  { value: "month", label: "This month" }, { value: "lastmonth", label: "Last month" }, { value: "90", label: "Last 90 days" },
  { value: "year", label: "This year" }, { value: "custom", label: "Custom dates…" }
];
function rangeBounds(r = PL.range || {}) {
  const t = new Date(), iso = isoDay;
  const mk = (a, b) => ({ s: iso(a), e: iso(b) });
  switch (r.preset) {
    case "week": { const a = new Date(t); a.setDate(a.getDate() - ((a.getDay() + 6) % 7)); return mk(a, t); }
    case "30": { const a = new Date(t); a.setDate(a.getDate() - 29); return mk(a, t); }
    case "90": { const a = new Date(t); a.setDate(a.getDate() - 89); return mk(a, t); }
    case "month": return mk(new Date(t.getFullYear(), t.getMonth(), 1), t);
    case "lastmonth": return mk(new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0));
    case "year": return mk(new Date(t.getFullYear(), 0, 1), t);
    case "custom": return (r.from || r.to) ? { s: r.from || "0000-01-01", e: r.to || "9999-12-31" } : null;
    default: return null;
  }
}
const inRange = (row, b = rangeBounds()) => !b || (row.submitted && row.submitted.slice(0, 10) >= b.s && row.submitted.slice(0, 10) <= b.e);
function rangeLabel(b = rangeBounds()) {
  if (!b) return "";
  const f = (d) => d.startsWith("0000") || d.startsWith("9999") ? "" : new Date(d + "T12:00:00").toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  const a = f(b.s), z = f(b.e);
  return a && z ? `${a} – ${z}` : a ? `From ${a}` : `Until ${z}`;
}
function saveRange() { saveViewPrefs({ pipelineRange: PL.range }); }
const shortRange = (b) => {
  if (!b) return "";
  const f = (d, y) => new Date(d + "T12:00:00").toLocaleDateString([], { month: "short", day: "numeric", ...(y ? { year: "numeric" } : {}) });
  const sameYear = b.s.slice(0, 4) === b.e.slice(0, 4);
  if (b.s.startsWith("0000")) return `Until ${f(b.e, true)}`;
  if (b.e.startsWith("9999")) return `From ${f(b.s, true)}`;
  return `${f(b.s, !sameYear)} – ${f(b.e, true)}`;
};
const dayCount = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400e3) + 1;
function rangeButtonLabel() {
  const r = PL.range || {};
  if (r.preset === "custom") return shortRange(rangeBounds()) || "Custom dates";
  return (RANGE_OPTS.find((o) => o.value === r.preset) || RANGE_OPTS[0]).label;
}
function rangePopHTML() {
  const r = PL.range || {}, cur = rangeBounds();
  const from = r.preset === "custom" ? r.from : cur?.s || "", to = r.preset === "custom" ? r.to : cur?.e || "";
  const presets = RANGE_OPTS.filter((o) => o.value !== "custom");
  return `<div class="range-pop pop" role="dialog" aria-label="Choose a date range">
    <div class="rp-presets" role="listbox" aria-label="Quick ranges">
      ${presets.map((o, i) => { const b = rangeBounds({ preset: o.value }); const on = r.preset === o.value;
        return `<button type="button" role="option" aria-selected="${on}" class="rp-preset${on ? " is-on" : ""}" data-range-preset="${o.value}" style="--i:${i}">
          <span><strong>${esc(o.label)}</strong>${b ? `<small>${esc(shortRange(b))}</small>` : `<small>Every candidate</small>`}</span>
          <svg class="rp-check" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`; }).join("")}
    </div>
    <div class="rp-custom${r.preset === "custom" ? " is-on" : ""}">
      <div class="rp-custom-head"><strong>Custom range</strong><small>By the date each candidate was submitted</small></div>
      <label class="rp-field"><span>From</span><input type="date" id="rp-from" value="${esc(from)}" /></label>
      <label class="rp-field"><span>To</span><input type="date" id="rp-to" value="${esc(to)}" /></label>
      <p class="rp-sum" id="rp-sum">${from && to ? `${dayCount(from <= to ? from : to, from <= to ? to : from)} days selected` : "Pick a start and end date"}</p>
      <div class="rp-actions"><button type="button" class="btn btn-ghost btn-mini" data-range-preset="all">Clear</button><button type="button" class="btn btn-primary btn-mini" data-range-apply>Apply</button></div>
    </div>
  </div>`;
}

function renderSheet() {
  watchClientEdits();
  const el = $("#pl-sheet");
  const c = amClients().find((x) => sameName(x.name, PL.client));
  if (!c) { el.innerHTML = `<div class="sheet-card">${emptyBlock("No clients for this account manager", "Add client names to this account manager in config.js.")}</div>`; return; }
  const extra = (WK.clients || {})[c.name] || {};
  const allRows = c.candidates || [];
  const rb = rangeBounds();
  const rows = rb ? allRows.filter((r) => inRange(r, rb)) : allRows;
  const counts = Object.fromEntries(Object.keys(PSTATUS).map((k) => [k, rows.filter((r) => r.status === k).length]));
  const s = lower(PL.search);
  let shown = rows.filter((r) => (!PL.filter.size || PL.filter.has(r.status)) && (!s || lower([r.name, r.role, r.recruiter, r.notes, r.interview, r.hired].join(" ")).includes(s)));
  // column filters: each column keeps a set of chosen values (dates grouped by month)
  const cf = Object.entries(PL.colFilters).filter(([, v]) => v && v.length);
  if (cf.length) shown = shown.filter((r) => cf.every(([k, vals]) => vals.includes(colfValue(r, k))));
  shown = shown.slice().sort((a, b) => (a.submitted || "").localeCompare(b.submitted || "") * (PL.newest ? -1 : 1));
  // Big clients: draw the first rows only, then add more as you scroll (keeps opening a client fast).
  const viewKey = [c.name, PL.am, [...PL.filter].join(), s, JSON.stringify(PL.colFilters), JSON.stringify(PL.range), PL.newest].join("|");
  if (PL.viewKey !== viewKey) { PL.viewKey = viewKey; PL.limit = PL_PAGE; }
  PL.shownRows = shown; PL.shownCols = null;
  const interviewed = rows.filter((r) => /^y/i.test(r.interview || "")).length;
  const loc = c.location || extra.location, hrs = c.hours || extra.hours;
  const cols = visibleCols();
  const totalW = cols.reduce((n, col) => n + col.w, 0);

  el.innerHTML = `
    <div class="sheet-card">
      <header class="sheet-head">
        <div class="sheet-title">
          <h2>${esc(c.name)}</h2>
          ${histEnabled(c.name) ? `<button type="button" class="hist-btn" data-hist-open="${esc(c.name)}" title="Older records from the weekly hiring spreadsheet">${svgI('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v4h4"/><path d="M12 8v4.5l3 2"/>', 14)}History</button>` : ""}
          ${loc ? `<span class="sheet-tag">${esc(loc)}</span>` : ""}${hrs ? `<span class="sheet-tag">${esc(hrs)}</span>` : ""}
          ${rb ? `<span class="range-chip"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>Submitted ${esc(rangeLabel(rb))}<button type="button" data-range-clear aria-label="Show all dates" title="Show all dates"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span>` : ""}
        </div>
        <dl class="sheet-stats">
          <div><dt>Submitted</dt><dd>${rows.length}</dd></div>
          <div><dt>Interviews</dt><dd>${interviewed}</dd></div>
          <div><dt>In process</dt><dd>${counts.in_process}</dd></div>
          <div class="is-hired"><dt>Hired</dt><dd>${counts.hired}</dd></div>
        </dl>
      </header>

      ${collapseHead("candidates", "Submitted candidates", `${shown.length === rows.length ? rows.length : `${shown.length} of ${rows.length}`}`)}
      ${Object.keys(PL.colFilters).length ? `<div class="colf-bar"><span>Filtered by ${Object.keys(PL.colFilters).length} column${Object.keys(PL.colFilters).length === 1 ? "" : "s"}</span><button type="button" class="btn btn-ghost btn-mini" data-colf-clear>Clear filters</button></div>` : ""}
      <div class="collapse${PL.collapsed.has("candidates") ? " is-closed" : " is-settled"}" data-collapse-body="candidates"><div class="collapse-inner">
      <div class="sheet-tools">
        <div class="st-wrap">
          <button type="button" class="st-btn${PL.filter.size ? " is-active" : ""}" data-pop="status" aria-haspopup="dialog" aria-expanded="${PL.pop === "status"}">
            <span class="st-dots">${(PL.filter.size ? [...PL.filter] : Object.keys(PSTATUS)).slice(0, 5).map((k) => `<i style="--bar:${PSTATUS[k].bar}"></i>`).join("")}</span>
            <span>${PL.filter.size === 0 ? "All statuses" : PL.filter.size === 1 ? esc(PSTATUS[[...PL.filter][0]].short) : `${PL.filter.size} statuses`}</span>
            <svg class="range-chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          ${PL.pop === "status" ? `<div class="st-pop pop" role="dialog" aria-label="Filter by status">
            ${Object.entries(PSTATUS).map(([k, v], i) => `<button type="button" class="st-opt${PL.filter.has(k) ? " is-on" : ""}" data-status-filter="${k}" aria-pressed="${PL.filter.has(k)}" style="--bar:${v.bar};--sw:#${v.fill};--i:${i}"><span class="st-box"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="st-sw"></span><span class="st-name">${esc(v.short)}</span><span class="st-n">${counts[k]}</span></button>`).join("")}
            ${PL.filter.size ? `<button type="button" class="st-clear" data-status-clear>Show all statuses</button>` : ""}
          </div>` : ""}
        </div>
        <div class="sheet-tools-right">
          <div class="range-wrap">
            <button type="button" class="range-btn${rb ? " is-active" : ""}" data-pop="range" aria-haspopup="dialog" aria-expanded="${PL.pop === "range"}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span>${esc(rangeButtonLabel())}</span><svg class="range-chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
            ${PL.pop === "range" ? rangePopHTML() : ""}
          </div>
          <div class="cols-wrap">
            <button type="button" class="btn-mini" data-pop="cols" aria-haspopup="dialog" aria-expanded="${PL.pop === "cols"}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M9.5 4v16M15 4v16"/></svg>Columns<span class="cols-n">${cols.length}</span>
            </button>
            ${PL.pop === "cols" ? colsPopHTML() : ""}
          </div>
          <button type="button" class="btn-mini" data-sort-toggle title="Change order">${PL.newest ? "Newest first" : "Oldest first"}</button>
          <label class="search search-sm">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>
            <input type="search" id="pl-search" value="${esc(PL.search)}" placeholder="Search candidates" aria-label="Search candidates" />
          </label>
        </div>
      </div>

      ${!c.empty && allRows.length && !rows.length
        ? `<div class="range-empty">${emptyBlock("No candidates in this date range", `Nobody was submitted to ${c.name} ${rangeLabel(rb).toLowerCase().startsWith("from") || rangeLabel(rb).toLowerCase().startsWith("until") ? rangeLabel(rb).toLowerCase() : "between " + rangeLabel(rb)}.`)}<button type="button" class="btn btn-ghost" data-range-clear>Show all dates</button></div>`
        : c.empty || !rows.length
        ? emptyBlock("No submitted candidates yet", c.empty ? "Workable has no jobs matched to this client yet. Check the client name or the job's department in Workable." : "Candidates appear here once they reach a submitted stage in Workable.")
        : `<div class="pl-scroll-box"><div class="pl-table-wrap pl-scroll" data-pl-scroll><table class="pl-table${PL.animate ? " is-enter" : ""}" style="--tw:${Math.max(600, Math.round(cols.reduce((t, c) => t + c.w, 0) * 9))}px">
            <colgroup>${cols.map((col) => `<col style="width:${(col.w / totalW * 100).toFixed(2)}%">`).join("")}</colgroup>
            <thead><tr>${cols.map((col) => `<th class="col-${col.key}" scope="col" draggable="true" data-th-key="${col.key}" title="Drag to move this column"><span class="th-in"><span class="th-label">${esc(col.label)}</span><button type="button" class="colf-btn${PL.colFilters[col.key]?.length ? " is-on" : ""}" data-colf="${col.key}" aria-label="Filter ${esc(col.label)}" title="Filter">${PL.colFilters[col.key]?.length ? `<b>${PL.colFilters[col.key].length}</b>` : ""}<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg></button></span></th>`).join("")}</tr></thead>
            <tbody>${shown.length ? plRowsHtml(shown.slice(0, PL.limit), cols, 0) + plMoreRow(cols) : `<tr><td colspan="${cols.length}" class="pl-none">No candidates match. Clear the filters or search.</td></tr>`}
            </tbody></table></div><button type="button" class="pl-top" data-pl-top aria-label="Back to the top of the list" title="Back to top"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>`}
      </div></div>
    </div>

    ${sourcingHTML(c)}`;
  PL.animate = false;
  PL.shownCols = cols;
  plFillCheck();
}
const PL_PAGE = 200;
function plRowsHtml(rows, cols, start) {
  return rows.map((r, i) => `
              <tr class="pl-row" data-status="${r.status}" style="--sw:#${PSTATUS[r.status]?.fill || "FFFFFF"};--bar:${PSTATUS[r.status]?.bar || "#A3B1C6"};--i:${Math.min(start + i, 18)}" title="${esc(PSTATUS[r.status]?.label || "")}">
                ${cols.map((col, ci) => cellHTML(r, col, ci === 0)).join("")}
              </tr>`).join("");
}
function plMoreRow(cols) {
  const total = PL.shownRows?.length || 0; if (PL.limit >= total) return "";
  return `<tr class="pl-more-row"><td colspan="${cols.length}"><button type="button" class="pl-more" data-pl-more>Showing ${PL.limit.toLocaleString()} of ${total.toLocaleString()} · Show more</button></td></tr>`;
}
/* Adds the next rows without redrawing the table. */
function plShowMore() {
  const tb = $("#pl-sheet .pl-table tbody"), rows = PL.shownRows, cols = PL.shownCols;
  if (!tb || !rows || !cols || PL.limit >= rows.length) return;
  const from = PL.limit; PL.limit = Math.min(rows.length, PL.limit + PL_PAGE);
  tb.querySelector(".pl-more-row")?.remove();
  tb.insertAdjacentHTML("beforeend", plRowsHtml(rows.slice(from, PL.limit), cols, 99) + plMoreRow(cols));
}
/* Loads more when you scroll near the bottom of the list. */
function plFillCheck() {
  const sc = $("#pl-sheet [data-pl-scroll]"); if (!sc) return;
  if (sc.scrollTop + sc.clientHeight > sc.scrollHeight - 600) plShowMore();
}
document.addEventListener("scroll", (e) => { if (e.target?.matches?.("#pl-sheet [data-pl-scroll]")) plFillCheck(); }, true);
document.addEventListener("click", (e) => { if (e.target instanceof Element && e.target.closest("[data-pl-more]")) plShowMore(); });

// On narrower screens the 13 columns need compact dates: 11/30/25 instead of 11/30/2025.
const compactDates = () => window.innerWidth < 1700;
function fmtDayFit(v) { const f = fmtDay(v); return compactDates() ? f.replace(/\/(\d{2})(\d{2})$/, "/$2") : f; }
function cellHTML(r, col, first) {
  let v = cellValue(r, col.key);
  if (col.date && /^\d{4}-/.test(v || "")) v = fmtDayFit(v);
  if (first) {
    const inner = col.key === "name" && r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v);
    return `<th scope="row" class="col-${col.key}">${inner}</th>`;
  }
  const tn = (PL.teamNotes?.[r.id] || []).length;
  if (col.key === "notes" && !v && tn) return `<td class="col-notes"><button type="button" class="note-btn" data-note="${esc(r.id)}" aria-label="Team notes for ${esc(r.name)}"><span class="tn-badge" title="${tn} team note${tn === 1 ? "" : "s"}">${tn} team note${tn === 1 ? "" : "s"}</span></button></td>`;
  if (col.key === "notes") return v
    ? `<td class="col-notes"><button type="button" class="note-btn" data-note="${esc(r.id)}" aria-label="Read the full notes for ${esc(r.name)}">${tn ? `<span class="tn-badge" title="${tn} team note${tn === 1 ? "" : "s"}">${tn}</span>` : ""}<span class="notes">${esc(v)}</span><span class="note-open" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></span></button></td>`
    : `<td class="col-notes"></td>`;
  if (MANUAL[col.key]) { const lb = MANUAL[col.key].label.toLowerCase(); return `<td class="col-${col.key}"><button type="button" class="sd-cell${v ? " has-date" : ""}" data-sd="${esc(r.id)}" data-sd-key="${col.key}" title="${v ? `Change the ${lb}` : `Add the ${lb}`}">${v ? (MANUAL[col.key].type === "combo" ? `<span class="as-pill tone-${asTone(v)}"><i></i>${esc(v)}</span>` : esc(v)) : `<span class="sd-add"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Add</span>`}</button></td>`; }
  if (col.key === "statusLabel") return `<td class="col-statusLabel"><span class="st-dot" style="--bar:${PSTATUS[r.status]?.bar}"></span>${esc(v)}</td>`;
  return `<td class="col-${col.key}${col.num ? " num" : ""}${col.date ? " is-date" : ""}">${esc(v)}</td>`;
}

const GRIP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
function colsPopHTML() {
  return `<div class="cols-pop pop" role="dialog" aria-label="Choose columns">
    <div class="cols-head">
      <strong>Columns</strong>
      <button type="button" class="link-btn" data-cols-reset>Reset to spreadsheet</button>
    </div>
    <p class="cols-hint">Drag to reorder, switch to show or hide. Saved to your account.</p>
    <ul class="cols-list" id="cols-list">
      ${PL.cols.filter((c) => colForClient(COL_BY_KEY[c.key])).map((c, i) => {
        const def = COL_BY_KEY[c.key];
        return `<li class="col-item${c.on ? " is-on" : ""}" data-col="${c.key}">
          <button type="button" class="col-grip" data-col-grip aria-label="Move ${esc(def.label)}" title="Drag, or use the arrow keys">${GRIP}</button>
          <span class="col-label">${esc(def.label)}${def.only ? `<span class="col-new">${esc(def.only)} only</span>` : def.extra ? `<span class="col-new">Extra</span>` : ""}</span>
          ${def.locked
            ? `<span class="col-lock" title="Always shown">Always on</span>`
            : `<button type="button" class="switch" role="switch" aria-checked="${c.on}" data-col-toggle="${c.key}" aria-label="Show ${esc(def.label)}"><span></span></button>`}
        </li>`;
      }).join("")}
    </ul>
  </div>`;
}

function moveCol(key, delta) {
  const i = PL.cols.findIndex((c) => c.key === key), j = i + delta;
  if (i < 0 || j < 0 || j >= PL.cols.length) return;
  const [it] = PL.cols.splice(i, 1); PL.cols.splice(j, 0, it);
  saveColPrefs(); renderSheet();
  $(`#cols-list [data-col="${key}"] .col-grip`)?.focus();
}

// Pointer-based drag so it works with mouse, touch and pen.
function startColDrag(e, grip) {
  const li = grip.closest(".col-item"), list = li.parentElement;
  e.preventDefault();
  li.classList.add("is-dragging"); list.classList.add("is-sorting");
  document.body.classList.add("is-col-dragging");
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    ev.preventDefault();
    // auto-scroll the list near its edges
    const lr = list.getBoundingClientRect();
    if (ev.clientY < lr.top + 24) list.scrollTop -= 12; else if (ev.clientY > lr.bottom - 24) list.scrollTop += 12;
    const items = [...list.children].filter((x) => x !== li);
    const after = items.find((x) => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
    const first = [...list.children].map((x) => [x, x.getBoundingClientRect().top]);
    after ? list.insertBefore(li, after) : list.appendChild(li);
    // FLIP: animate the items that moved
    first.forEach(([x, top]) => { if (x === li) return; const d = top - x.getBoundingClientRect().top; if (d) { x.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 180, easing: "cubic-bezier(.16,1,.3,1)" }); } });
  };
  const up = (ev) => {
    if (ev && ev.pointerId !== e.pointerId) return;
    window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
    li.classList.remove("is-dragging"); list.classList.remove("is-sorting");
    document.body.classList.remove("is-col-dragging");
    const order = [...list.children].map((x) => x.dataset.col);
    { // columns not shown in this list (another client's column) keep their place next to the same neighbour
      const old = PL.cols.map((c) => c.key);
      const next = order.map((k) => PL.cols.find((c) => c.key === k)).filter(Boolean);
      PL.cols.filter((c) => !order.includes(c.key)).forEach((h) => { const prev = old[old.indexOf(h.key) - 1]; next.splice(next.findIndex((c) => c.key === prev) + 1, 0, h); });
      PL.cols.splice(0, PL.cols.length, ...next);
    }
    saveColPrefs(); renderSheet();
  };
  window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
}

function openNote(id) {
  PL.noteOpen = String(id);
  if (!renderNoteBody(id)) return;
  openOverlay($("#note-modal"));
  setTimeout(() => $("#note-modal .sheet-close")?.focus(), 60);
}
function renderNoteBody(id) {
  const c = clientDoc(PL.client);
  const r = (c?.candidates || []).find((x) => String(x.id) === String(id));
  if (!r) return false;
  const st = PSTATUS[r.status] || PSTATUS.in_process;
  const D = (k) => (r[k] ? fmtDay(r[k]) : "");
  const fields = [["Submitted to AM", D("dAM")], ["Submitted to HM", D("submitted")], ["Interview requested", D("dIR")], ["Interview scheduled", D("dIS")],
    ["Offer prep", D("dOP")], ["Offer accepted", D("dOA")], ["Start date", cellValue(r, "startDate") ? fmtDay(cellValue(r, "startDate")) : ""], ["Hiring manager", cellValue(r, "hm")], ["Requisition #", cellValue(r, "reqCode")], ["Application status", cellValue(r, "appStatus")], ["Recruiter", r.recruiter], ["Workable status", cellValue(r, "stage")]].filter(([, v]) => v);
  const team = (PL.teamNotes?.[r.id] || []).slice().sort((x, y) => String(y.at).localeCompare(String(x.at)));
  const draft = $("#tn-text")?.value || "";
  $("#note-body").innerHTML = `
    <div class="note-head">
      <span class="note-status" style="--sw:#${st.fill};--bar:${st.bar}"><i></i>${esc(st.short)}</span>
      <h2 id="note-title">${esc(r.name)}</h2>
      <p class="note-sub"><span>${esc(r.role)}</span><span class="note-sep" aria-hidden="true"></span><span>${esc(c.name)}</span></p>
    </div>
    <h3 class="tn-h">Recruiter notes <small>from Workable</small></h3>
    <div class="note-text">${esc(r.notes || "No notes in Workable.")}</div>
    <h3 class="tn-h">Team notes</h3>
    <div class="tn-add"><textarea id="tn-text" rows="2" maxlength="1000" placeholder="Add a note">${esc(draft)}</textarea><button type="button" class="btn btn-primary btn-mini" data-tn-add="${esc(r.id)}">Add note</button></div>
    <div class="tn-list">${team.length ? team.map((n, i) => `<div class="tn-item" style="--i:${i}"><div class="tn-meta"><strong>${esc(n.by || "Someone")}</strong><span>${esc(ago(n.at))}</span>${n.byUid === state.user.uid || state.isAdmin ? `<button type="button" class="tn-del" data-tn-del="${esc(r.id)}" data-tn-at="${esc(n.at)}" aria-label="Delete this note" title="Delete">×</button>` : ""}</div><p>${esc(n.text)}</p></div>`).join("") : `<p class="tn-empty">No team notes yet.</p>`}</div>
    <dl class="note-meta">${fields.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${r.link ? `<a class="btn btn-ghost note-link" href="${esc(r.link)}" target="_blank" rel="noopener">Open in Workable</a>` : ""}`;
  return true;
}
async function addTeamNote(candId, btn) {
  const ta = $("#tn-text"); const text = (ta?.value || "").trim();
  if (!text) { ta?.focus(); return; }
  const note = { text, by: state.user.name, byUid: state.user.uid, at: new Date().toISOString() };
  btn.disabled = true;
  PL.teamNotes = { ...PL.teamNotes, [candId]: [...(PL.teamNotes?.[candId] || []), note] };
  ta.value = ""; renderNoteBody(candId); renderSheet();
  try { await state.store.addTeamNote(slug(PL.client || ""), candId, note); toast("Note added", "var(--s-done)"); }
  catch (e) { console.error(e); toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "Couldn't save the note.", "#E2632B"); }
}
async function deleteTeamNote(candId, at) {
  const note = (PL.teamNotes?.[candId] || []).find((n) => n.at === at); if (!note) return;
  PL.teamNotes = { ...PL.teamNotes, [candId]: (PL.teamNotes[candId] || []).filter((n) => n !== note) };
  renderNoteBody(candId); renderSheet();
  try { await state.store.removeTeamNote(slug(PL.client || ""), candId, note); }
  catch (e) { console.error(e); toast("Couldn't delete the note.", "#E2632B"); }
}

function emptyBlock(title, text) {
  return `<div class="empty"><div class="empty-mark">${ICONS.inbox}</div><strong>${esc(title)}</strong>${esc(text)}</div>`;
}

function collapseHead(key, title, count) {
  const open = !PL.collapsed.has(key);
  return `<button type="button" class="section-toggle" data-collapse="${key}" aria-expanded="${open}">
    <span class="st-title">${esc(title)}</span>${count !== "" ? `<span class="st-count">${esc(count)}</span>` : ""}
    <span class="st-hint">${open ? "Hide" : "Show"}</span>
    <span class="st-chev" aria-hidden="true">${CHEV}</span>
  </button>`;
}

function toggleCollapse(btn) {
  const key = btn.dataset.collapse;
  const body = $(`[data-collapse-body="${key}"]`);
  const open = PL.collapsed.has(key);          // was closed, now opening
  open ? PL.collapsed.delete(key) : PL.collapsed.add(key);
  btn.setAttribute("aria-expanded", String(open));
  $(".st-hint", btn).textContent = open ? "Hide" : "Show";
  if (body) {
    body.classList.remove("is-settled");
    body.classList.toggle("is-closed", !open);
    if (open) setTimeout(() => { if (!PL.collapsed.has(key)) body.classList.add("is-settled"); }, reduceMotion ? 0 : 300);
  }
  saveViewPrefs({ pipelineCollapsed: [...PL.collapsed] });
}

const weekName = (i, iso) => i === 0 ? "This week" : i === 1 ? "Last week" : `Week ending ${fmtDay(iso).replace(/\/\d{4}$/, "")}`;
function selectedWeeks(all) {
  if (PL.weeksAll) return all.map((w, i) => [w, i]);
  const sel = PL.weekSel.filter((i) => i < all.length);
  return (sel.length ? sel : [0]).sort((a, b) => a - b).map((i) => [all[i], i]);
}

function sourcingHTML(c) {
  const all = c.sourcing || [];
  if (!all.length) return "";
  const picked = selectedWeeks(all);
  const selSet = new Set(PL.weekSel);
  const presets = [1, 2, 4].filter((k) => k < all.length).map((k) => ({ value: k, label: k === 1 ? "This week only" : `Last ${k} weeks` }));
  presets.push({ value: "all", label: `All ${all.length} weeks` });
  return `<div class="sourcing">
    ${collapseHead("sourcing", "Weekly sourcing numbers", PL.weeksAll ? `All ${all.length} weeks` : `${picked.length} of ${all.length} weeks`)}
    <div class="collapse${PL.collapsed.has("sourcing") ? " is-closed" : " is-settled"}" data-collapse-body="sourcing"><div class="collapse-inner">
      <div class="week-picker">
        <div class="wk-chips" role="group" aria-label="Weeks to show">
          ${all.map((w, i) => `<button type="button" class="wk-chip${(PL.weeksAll || selSet.has(i)) ? " is-on" : ""}" data-week="${i}" aria-pressed="${PL.weeksAll || selSet.has(i)}">
            <span class="wk-dot" aria-hidden="true"></span><span class="wk-name">${esc(i < 2 ? weekName(i) : fmtDay(w.weekEnding).replace(/\/\d{4}$/, ""))}</span>
          </button>`).join("")}
        </div>
        ${ddHTML("weeks", { label: "Quick pick", value: "", align: "right", options: presets, triggerText: "Choose" })}
      </div>
      <div class="sourcing-grid">
        ${picked.map(([w, i], k) => `
          <div class="sheet-card sourcing-card" style="--i:${k}">
            <div class="sourcing-week"><span>${esc(i < 2 ? weekName(i) + ", ending " + fmtDay(w.weekEnding) : "Week ending " + fmtDay(w.weekEnding))}</span><span class="sourcing-total">${(w.rows || []).reduce((t, r) => t + (Number(r.sourced) || 0), 0)} sourced</span></div>
            ${w.rows?.length ? `<div class="pl-table-wrap"><table class="pl-table pl-mini">
              <thead><tr><th scope="col">Day and role</th><th scope="col"># Sourced</th><th scope="col">Screened</th><th scope="col">Submitted</th></tr></thead>
              <tbody>${w.rows.map((r) => `<tr><th scope="row">${esc(r.day)} <span class="muted">${esc(r.role)}</span></th><td class="num">${r.sourced || ""}</td><td>${esc((r.screened || []).join(", "))}</td><td>${esc((r.submitted || []).join(", "))}</td></tr>`).join("")}</tbody>
            </table></div>` : `<p class="muted sourcing-none">No sourcing activity recorded this week.</p>`}
          </div>`).join("")}
      </div>
      ${all.length > 1 ? `<button type="button" class="show-all-weeks" data-weeks-all>${PL.weeksAll ? `Show only my selected weeks (${PL.weekSel.length})` : `Show all ${all.length} weeks`}
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${PL.weeksAll ? 180 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg></button>` : ""}
    </div></div>
  </div>`;
}

/* ---------- Excel export (same layout as the Weekly Hiring Update) ---------- */
let excelLib = null;
function loadExcel() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  if (excelLib) return excelLib;
  excelLib = new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
    sc.onload = () => res(window.ExcelJS);
    sc.onerror = () => { excelLib = null; rej(new Error("ExcelJS failed to load")); };
    document.head.appendChild(sc);
  });
  return excelLib;
}

async function downloadWorkbook(btn) {
  const am = amObj(), clients = amClients();
  if (!am || !clients.length) return;
  btn.classList.add("is-loading");
  try {
    const ExcelJS = await loadExcel();
    const wb = new ExcelJS.Workbook();
    wb.creator = "HRA Dashboard";
    const thin = { style: "thin", color: { argb: "FFB7B7B7" } };
    const box = { top: thin, left: thin, bottom: thin, right: thin };
    const fill = (hex) => ({ type: "pattern", pattern: "solid", fgColor: { argb: "FF" + hex } });
    const used = new Set();

    // manual start dates live in Firebase per client: load them for every client in this workbook
    const editsByClient = {};
    await Promise.all(clients.map(async (c) => { try { editsByClient[c.name] = (await state.store.getEdits(slug(c.name)))?.starts || {}; } catch { editsByClient[c.name] = {}; } }));
    const screenEdits = PL.edits;
    for (const c of clients) {
      PL.edits = editsByClient[c.name] || {};
      let name = c.name.replace(/[\[\]:*?/\\]/g, " ").slice(0, 31).trim() || "Client";
      while (used.has(name)) name = name.slice(0, 28) + " " + (used.size + 1);
      used.add(name);
      const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 2 }] });
      const xcols = visibleCols(c.name);
      const lastCol = String.fromCharCode(64 + Math.min(xcols.length, 26));
      ws.columns = xcols.map((col) => ({ width: col.xw }));
      const extra = (WK.clients || {})[c.name] || {};
      const loc = c.location || extra.location, hrs = c.hours || extra.hours;

      ws.mergeCells(`A1:${xcols.length > 1 ? lastCol : "B"}1`);
      const t = ws.getCell("A1");
      t.value = `${c.name}${loc ? ` (${loc})` : ""}${hrs ? ` ${hrs}` : ""}${rangeBounds() ? `  ·  Submitted ${rangeLabel()}` : ""}`;
      t.font = { bold: true, size: 16, name: "Arial" }; t.fill = fill("FFF2CC");
      ws.getRow(1).height = 26;

      const head = ws.getRow(2);
      xcols.forEach((col, i) => { const cell = head.getCell(i + 1); cell.value = col.label; cell.font = { bold: true, name: "Arial" }; cell.fill = fill("CFE2F3"); cell.border = box; cell.alignment = { vertical: "middle", wrapText: true }; });
      head.height = 32;

      let r = 3;
      for (const row of (c.candidates || []).filter((r) => inRange(r)).sort((a, b) => (a.submitted || "").localeCompare(b.submitted || ""))) {
        const xr = ws.getRow(r++);
        xcols.forEach((col, i) => {
          const k = col.key;
          const cell = xr.getCell(i + 1);
          let v = cellValue(row, k);
          if (v === "" || v == null) v = "";
          if (col.date && /^\d{4}-\d{2}-\d{2}/.test(v)) { const [y, m, d] = v.slice(0, 10).split("-").map(Number); v = new Date(Date.UTC(y, m - 1, d)); cell.numFmt = "m/d/yyyy"; }
          cell.value = v;
          cell.font = { name: "Arial", size: 10 };
          cell.fill = fill(PSTATUS[row.status]?.fill || "FFFFFF");
          cell.border = box;
          cell.alignment = { vertical: "top", wrapText: Boolean(col.wrap) };
        });
      }

      r += 3;
      for (const v of Object.values(PSTATUS)) {
        ws.mergeCells(`A${r}:B${r}`);
        const cell = ws.getCell(`A${r}`);
        cell.value = v.label; cell.fill = fill(v.fill); cell.border = box; cell.font = { name: "Arial", size: 10 };
        r++;
      }

      for (const [w] of selectedWeeks(c.sourcing || [])) {
        r += 2;
        ws.mergeCells(`A${r}:E${r}`);
        ws.getCell(`A${r}`).value = "Weekly Sourcing Numbers"; ws.getCell(`A${r}`).font = { bold: true, name: "Arial" };
        r++;
        const hdr = ws.getRow(r++);
        [`WE ${fmtDay(w.weekEnding)}`, "# Candidates Sourced", "Name of Candidates Screened", "Name of Candidates Submitted", "Recruiter Notes"].forEach((v, i) => {
          const cell = hdr.getCell(i + 1); cell.value = v; cell.font = { bold: true, name: "Arial", size: 10 }; cell.fill = fill("CFE2F3"); cell.border = box; cell.alignment = { wrapText: true };
        });
        for (const sr of w.rows || []) {
          const xr = ws.getRow(r++);
          [`${sr.day} - ${sr.role}`, sr.sourced || "", (sr.screened || []).join(", "), (sr.submitted || []).join(", "), ""].forEach((v, i) => {
            const cell = xr.getCell(i + 1); cell.value = v; cell.border = box; cell.font = { name: "Arial", size: 10 }; cell.alignment = { wrapText: true, vertical: "top" };
          });
        }
      }
      r += 2;
      ws.getCell(`A${r}`).value = `Generated from Workable on ${new Date().toLocaleString()}${PL.meta?.lastSync ? ` (data synced ${fullDate(PL.meta.lastSync)})` : ""}`;
      ws.getCell(`A${r}`).font = { italic: true, size: 9, color: { argb: "FF7A869A" }, name: "Arial" };
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const d = new Date();
    const rbx = rangeBounds();
    PL.edits = screenEdits;
    const fname = `Weekly Hiring Update - ${am.name}${rbx ? ` - ${rangeLabel(rbx).replace(/,/g, "")}` : ""} - ${d.getMonth() + 1}-${d.getDate()}-${d.getFullYear()}.xlsx`.replace(/[\\/:*?"<>|]/g, "-");
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: fname });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`Downloaded ${clients.length} client sheet${clients.length > 1 ? "s" : ""}`, "var(--s-done)");
  } catch (e) {
    console.error(e);
    toast("The spreadsheet couldn't be created. Check your connection and try again.", "#E2632B");
  } finally { btn.classList.remove("is-loading"); }
}

/* ---------- demo data (fictional; real candidate data never ships with the page) ---------- */
function demoAms() {
  return [
    { name: "Jennifer Whittle", email: "jennifer.whittle@demo.local", clients: ["Northwind Plumbing", "Summit Heating & Air", "Harbor Drain & Sewer"] },
    { name: "Jen Omohundro",    email: state.store?.demo ? (MEMBERS[0] || "employee@demo.local") : "jomohundro@hunterrecruitment.net", clients: ["Bright Spark Electric", "Evergreen Climate", "Copperline Plumbing"] },
    { name: "Katlin O’Steen",  email: "katlin.osteen@demo.local",    clients: ["Lakeside Home Builders", "Redwood Roofing"] },
    { name: "Megan Whitmyer",   email: "mwhitmyer@hunterrecruitment.net", clients: ["Blue Ridge HVAC", "Keystone Electric"] }
  ];
}

// A year of fictional activity so the pipeline and Insights have something real-looking to show.
function demoClients() {
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const first = ["Avery", "Blake", "Cameron", "Dakota", "Elliot", "Finley", "Gray", "Harper", "Jules", "Kendall", "Logan", "Morgan", "Noel", "Parker", "Quinn", "Rowan", "Sawyer", "Toby", "Val", "Wren", "Micah", "Reese", "Shay", "Tatum"];
  const last = ["Adler", "Brennan", "Castillo", "Dorsey", "Ellison", "Fairbanks", "Gallo", "Hendrix", "Ibarra", "Jansen", "Kowalski", "Lindqvist", "Marsh", "Novak", "Ortega", "Pruitt", "Quintero", "Rhodes", "Sterling", "Thorne", "Vance", "Whitaker"];
  // recruiter: [name, skill] (skill nudges interview and hire odds so the leaderboard has a story)
  const R = { sam: ["Sam Carter", 1.25], riley: ["Riley Park", 1.0], casey: ["Casey Nguyen", .85], jordan: ["Jordan Ellis", 1.1], dana: ["Dana Ruiz", .95], avery: ["Avery Cole", 1.15] };
  const defs = [
    ["Northwind Plumbing", "Austin, TX", "15 hours/wk", ["Residential Service Plumber", "CSR", "Inside Sales"], ["sam", "riley"], 1.2],
    ["Summit Heating & Air", "Quincy, MA", "20 hours/wk", ["HVAC Service Technician", "HVAC Comfort Advisor"], ["casey", "sam"], 1.0],
    ["Harbor Drain & Sewer", "Buffalo, NY", "4 hours/wk", ["Sewer Technician", "Dispatcher"], ["dana"], .6],
    ["Bright Spark Electric", "Romeo, MI", "10 hours/wk", ["Journeyman Electrician", "Generator Technician"], ["jordan", "casey"], .9],
    ["Evergreen Climate", "Elgin, IL", "20 hours/wk", ["HVAC Tech", "Lead HVAC Installer"], ["avery", "jordan"], 1.1],
    ["Copperline Plumbing", "Arlington Heights, IL", "30 hours/wk", ["Service Plumber", "Sewer Technician"], ["sam", "avery"], 1.3],
    ["Lakeside Home Builders", "Chattanooga, TN", "20 hours/wk", ["Project Manager", "Production Manager"], ["riley"], .7],
    ["Redwood Roofing", "Sacramento, CA", "10 hours/wk", ["Roofing Foreman", "Estimator"], ["dana", "riley"], .8],
    ["Blue Ridge HVAC", "Asheville, NC", "15 hours/wk", ["HVAC Service Technician", "CSR"], ["avery", "casey"], 1.0],
    ["Keystone Electric", "Harrisburg, PA", "15 hours/wk", ["Residential Electrician", "Service Manager"], ["jordan", "dana"], .9]
  ];
  const notesBy = {
    passed: ["HM passed. Rejection sent.", "Pass, not enough residential experience.", "Commute too far per client.", "Client passed after phone screen.", "Salary expectations too high for the role."],
    in_process: ["Submitted to HM, waiting for feedback.", "Client likes the resume, scheduling next step.", "2nd interview being scheduled.", "Background check in progress."],
    no_show: ["No show to in person interview.", "No call no show to Zoom.", "Confirmed the day before, then didn't show."],
    hired: ["Offer accepted. Great culture fit, the team loved him.", "Started Monday, going well.", "Offer accepted after second interview with the owner."],
    fell_through: ["Declined offer for higher pay elsewhere.", "Accepted, then no show on first day.", "Current employer countered and he stayed."]
  };
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const iso = (d) => { const x = new Date(today.getTime() - d * 86400e3); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const md = (d) => { const x = new Date(today.getTime() - d * 86400e3); return `${x.getMonth() + 1}/${x.getDate()}`; };

  return defs.map(([name, location, hours, roles, recs, volume], ci) => {
    const n = Math.round((22 + rnd() * 20) * volume);
    const candidates = Array.from({ length: n }, (_, i) => {
      // more activity in recent months, plus a spring bump
      const daysAgo = Math.floor(Math.pow(rnd(), 1.35) * 360);
      const [recruiter, skill] = R[pick(recs)];
      const role = pick(roles);
      const interviewed = rnd() < .5 * skill;
      let status;
      if (daysAgo < 14) status = rnd() < .75 ? "in_process" : "passed";
      else if (!interviewed) status = rnd() < .9 ? "passed" : "in_process";
      else {
        const r = rnd() / skill;
        status = r < .30 ? "hired" : r < .40 ? "fell_through" : r < .54 ? "no_show" : r < .64 && daysAgo < 45 ? "in_process" : "passed";
      }
      const ivDay = daysAgo - (2 + Math.floor(rnd() * 6));
      const hireDay = ivDay - (5 + Math.floor(rnd() * 16));
      const reachedInterview = interviewed && ivDay >= 0;
      const isHire = (status === "hired" || status === "fell_through") && hireDay >= 0;
      if ((status === "hired" || status === "fell_through") && !isHire) status = "in_process";
      return {
        id: `d${ci}-${i}`, name: `${pick(first)} ${pick(last)}`, role, submitted: iso(daysAgo),
        interview: reachedInterview ? `Y - ${pick(["In person", "Zoom", "Phone"])} ${md(ivDay)}` : status === "passed" && rnd() < .6 ? "N" : "",
        interviewAt: reachedInterview ? iso(ivDay) : "",
        hired: status === "hired" ? "Y" : status === "fell_through" ? "N - " + pick(["declined offer", "no show day 1", "stayed with employer"]) : "",
        hiredAt: isHire ? iso(hireDay) : "",
        roleHired: status === "hired" ? role : "",
        startDate: status === "hired" ? iso(Math.max(hireDay - 14, -21)) : "",
        recruiter, notes: pick(notesBy[status]) + (rnd() < .3 ? `\n${md(Math.max(daysAgo - 3, 0))} Follow-up: ${pick(["candidate confirmed availability", "client asked for a second interview", "sent reminder text", "references checked, all positive"])}.` : ""),
        status, link: "",
        dAM: iso(daysAgo + 1 + Math.floor(rnd() * 3)),
        dIR: reachedInterview ? iso(ivDay + 1) : "",
        dIS: reachedInterview ? iso(ivDay) : "",
        dOP: isHire ? iso(hireDay + 3) : "",
        dOA: status === "hired" ? iso(hireDay + 1) : "",
        stage: status === "hired" ? "Hired" : status === "in_process" ? (reachedInterview ? "Hiring Mgr Interview Scheduled" : "Submitted to Hiring Manager") : status === "fell_through" ? "Offer Prep/Made" : "Submitted to Hiring Manager",
        dq: status === "passed" || status === "no_show" || status === "fell_through"
      };
    }).sort((a, b) => a.submitted.localeCompare(b.submitted));

    const weekEnd = new Date(today); weekEnd.setDate(weekEnd.getDate() + ((5 - weekEnd.getDay() + 7) % 7));
    const sourcing = Array.from({ length: 8 }, (_, w) => {
      const end = new Date(weekEnd.getTime() - w * 7 * 86400e3);
      return {
        weekEnding: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`,
        rows: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].flatMap((day) => roles.slice(0, 2).map((role) => ({
          day, role, sourced: Math.floor(rnd() * 14 * volume), screened: rnd() < .35 ? [`${pick(first)} ${pick(last)}`] : [], submitted: rnd() < .2 ? [`${pick(first)} ${pick(last)}`] : []
        })))
      };
    });
    return { id: `demo-${ci}`, name, location, hours, candidates, sourcing };
  });
}

/* ==========================================================================
   Insights (admins only): a summary of the Client Pipeline data
   ========================================================================== */
const IN_WIDGETS = [
  { id: "k_submitted", label: "Submitted", group: "Numbers" },
  { id: "k_interviews", label: "Interviews", group: "Numbers" },
  { id: "k_hires", label: "Hires", group: "Numbers" },
  { id: "k_rate", label: "Hire rate", group: "Numbers" },
  { id: "k_ivrate", label: "Interview rate", group: "Numbers", off: true },
  { id: "k_days", label: "Days to hire", group: "Numbers" },
  { id: "k_noshows", label: "No-shows", group: "Numbers" },
  { id: "k_fell", label: "Fell through", group: "Numbers", off: true },
  { id: "trend", label: "Activity over time", group: "Charts and tables" },
  { id: "funnel", label: "Hiring funnel", group: "Charts and tables" },
  { id: "board", label: "Leaderboard", group: "Charts and tables" },
  { id: "donut", label: "Where candidates ended up", group: "Charts and tables" },
  { id: "table", label: "Performance table", group: "Charts and tables", off: true }
];
const defaultRemoved = () => new Set(IN_WIDGETS.filter((w) => w.off).map((w) => w.id));
const IN = { removed: defaultRemoved(), pop: null, tsort: { key: "hires", dir: -1 }, period: "180d", am: "", client: "", recruiter: "", dim: "recruiter", metric: "hires", hidden: new Set(), showAll: false, ro: null, animate: true };
const PERIODS = [
  { value: "30d", label: "Last 30 days", days: 30 }, { value: "90d", label: "Last 90 days", days: 90 },
  { value: "180d", label: "Last 6 months", days: 182 }, { value: "365d", label: "Last 12 months", days: 365 },
  { value: "ytd", label: "Year to date" }, { value: "all", label: "All time" }
];
const METRICS = {
  hires:      { label: "Hires", short: "hires", color: "#F26A26", fmt: "int" },
  submitted:  { label: "Submitted", short: "submitted", color: "#00377F", fmt: "int" },
  interviews: { label: "Interviews", short: "interviews", color: "#2D6BFF", fmt: "int" },
  rate:       { label: "Hire rate", short: "hire rate", color: "#0E9F7E", fmt: "pct" }
};
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDay = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1, 12); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return isoDay(d); };
const dayDiff = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400e3);

function insightRows() {
  const amOf = (client) => PL.ams.find((a) => !a.unassigned && (a.clients || []).some((n) => sameName(n, client)))?.name || "Unassigned";
  return PL.clients.flatMap((c) => (c.candidates || []).map((r) => ({ ...r, client: c.name, am: amOf(c.name), recruiter: (r.recruiter || "").trim() || "Not recorded" })));
}
function periodRange(rows) {
  const e = isoDay(new Date());
  const p = PERIODS.find((x) => x.value === IN.period) || PERIODS[2];
  let s;
  if (p.days) s = addDays(e, -(p.days - 1));
  else if (p.value === "ytd") s = `${new Date().getFullYear()}-01-01`;
  else s = rows.reduce((m, r) => (r.submitted && r.submitted < m ? r.submitted : m), e);
  const len = dayDiff(s, e) + 1;
  return { s, e, len, prev: p.value === "all" ? null : { s: addDays(s, -len), e: addDays(s, -1) } };
}
function filteredRows(rows) {
  return rows.filter((r) => (!IN.am || r.am === IN.am) && (!IN.client || sameName(r.client, IN.client)) && (!IN.recruiter || r.recruiter === IN.recruiter));
}
const isY = (r) => /^y/i.test(r.interview || "") || Boolean(r.interviewAt);
function metricsFor(rows, rg) {
  const inR = (d) => Boolean(d) && d >= rg.s && d <= rg.e;
  const cohort = rows.filter((r) => inR(r.submitted));
  const hiresRows = rows.filter((r) => r.status === "hired" && inR(r.hiredAt || r.submitted));
  const days = hiresRows.filter((r) => r.hiredAt && r.submitted).map((r) => dayDiff(r.submitted, r.hiredAt)).filter((d) => d >= 0);
  return {
    submitted: cohort.length,
    interviews: rows.filter((r) => inR(r.interviewAt || (isY(r) ? r.submitted : ""))).length,
    hires: hiresRows.length,
    rate: cohort.length ? cohort.filter((r) => r.status === "hired").length / cohort.length : null,
    days: days.length ? days.reduce((a, b) => a + b, 0) / days.length : null,
    noShows: rows.filter((r) => r.status === "no_show" && inR(r.interviewAt || r.submitted)).length,
    fell: rows.filter((r) => r.status === "fell_through" && inR(r.hiredAt || r.submitted)).length,
    cohort
  };
}
function bucketsFor(rg) {
  const out = [];
  if (rg.len <= 120) {
    let d = parseDay(rg.s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));     // Monday
    while (isoDay(d) <= rg.e) {
      const s = isoDay(d), e = addDays(s, 6);
      out.push({ s, e, label: `${d.getMonth() + 1}/${d.getDate()}`, long: `Week of ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}` });
      d.setDate(d.getDate() + 7);
    }
  } else {
    let d = parseDay(rg.s); d.setDate(1);
    while (isoDay(d) <= rg.e) {
      const s = isoDay(d), end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12);
      out.push({ s, e: isoDay(end), label: d.toLocaleDateString(undefined, { month: "short" }), long: d.toLocaleDateString(undefined, { month: "long", year: "numeric" }) });
      d.setMonth(d.getMonth() + 1);
    }
  }
  return out;
}
function seriesFor(rows, buckets) {
  return {
    submitted: buckets.map((b) => rows.filter((r) => r.submitted >= b.s && r.submitted <= b.e).length),
    interviews: buckets.map((b) => rows.filter((r) => { const d = r.interviewAt || (isY(r) ? r.submitted : ""); return d && d >= b.s && d <= b.e; }).length),
    hires: buckets.map((b) => rows.filter((r) => r.status === "hired" && (r.hiredAt || r.submitted) >= b.s && (r.hiredAt || r.submitted) <= b.e).length)
  };
}
const fmtMetric = (v, fmt) => v == null ? "–" : fmt === "pct" ? `${Math.round(v * 100)}%` : fmt === "days" ? `${Math.round(v)}` : String(Math.round(v));

let insightsLayoutLoaded = false;
function startInsights() {
  // Insights reads the pipeline data once (no live connection) unless Client Pipeline is already live in this session.
  if (!PL.started && !IN.loadedAt) loadInsightsData();
  if (!insightsLayoutLoaded) { insightsLayoutLoaded = true; loadInsightsLayout(); }
  renderInsights();
}
async function loadInsightsData(btn) {
  const demo = state.store.demo || Boolean(WK.testData);
  if (PL.started || demo) {                       // live or demo data is already current: just recalculate
    if (!PL.started) startPipeline();
    IN.loadedAt = new Date().toISOString(); IN.animate = true;
    if (btn) { await new Promise((r) => setTimeout(r, 450)); toast("Insights is up to date", "var(--s-done)"); }
    renderInsights(); return;
  }
  IN.loading = true; btn?.classList.add("is-loading"); renderInsights();
  try {
    const { clients, meta } = await state.store.getPipelineOnce();
    PL.store = "firebase";
    IN.loadedAt = new Date().toISOString(); IN.animate = true;
    onPipelineData(clients, meta);
    if (btn) toast("Insights updated with the latest data", "var(--s-done)");
  } catch (e) {
    console.error(e); toast("Couldn't load the latest data. Check your connection and try again.", "#E2632B");
  } finally { IN.loading = false; btn?.classList.remove("is-loading"); renderInsights(); }
}

function onInsightsSelect(key, value) {
  if (key === "export") { exportInsights(value); return; }
  if (key === "period") IN.period = value;
  if (key === "am") { IN.am = value; IN.client = ""; IN.recruiter = ""; }
  if (key === "client") { IN.client = value; IN.recruiter = ""; }
  if (key === "recruiter") IN.recruiter = value;
  if (key === "metric") IN.metric = value;
  IN.showAll = false; IN.animate = true;
  renderInsights();
}

function renderInsights() {
  const root = $("#insights-root");
  if (!root || currentTool !== "insights") return;
  if (!PL.clients.length) {
    root.innerHTML = `<div class="in-hero"><div><h1 class="hero-title">Insights</h1><p class="hero-sub">Loading pipeline data</p></div></div><div class="kpis">${Array.from({ length: 6 }, () => `<div class="kpi"><span class="sk" style="width:60%"></span><span class="sk" style="width:40%;height:28px;margin-top:12px"></span></div>`).join("")}</div>`;
    return;
  }
  const all = insightRows();
  const rows = filteredRows(all);
  const rg = periodRange(all);
  const cur = metricsFor(rows, rg);
  const prevRaw = rg.prev ? metricsFor(rows, rg.prev) : null;
  const prev = prevRaw && prevRaw.submitted ? prevRaw : null;     // no comparison when the previous period has no data
  const buckets = bucketsFor(rg);
  const series = seriesFor(rows, buckets);
  IN.data = { rows, rg, buckets, series, cur };

  // filter options
  const amOpts = [{ value: "", label: "All account managers" }, ...PL.ams.filter((a) => !a.unassigned).map((a) => ({ value: a.name, label: a.name, sub: `${(a.clients || []).length} clients` }))];
  const clientPool = all.filter((r) => !IN.am || r.am === IN.am);
  const clientOpts = [{ value: "", label: "All clients" }, ...[...new Set(clientPool.map((r) => r.client))].sort().map((n) => ({ value: n, label: n }))];
  const recPool = clientPool.filter((r) => !IN.client || sameName(r.client, IN.client));
  const recOpts = [{ value: "", label: "All recruiters" }, ...[...new Set(recPool.map((r) => r.recruiter))].sort().map((n) => ({ value: n, label: n }))];
  const chips = [["am", IN.am], ["client", IN.client], ["recruiter", IN.recruiter]].filter(([, v]) => v);

  const kpi = (key, label, value, prevValue, fmt, opts = {}) => {
    let delta = "";
    if (prevValue != null && value != null && !opts.noDelta && !(fmt !== "pct" && prevValue === 0 && value > 0)) {
      const diff = fmt === "pct" ? (value - prevValue) * 100 : prevValue ? ((value - prevValue) / prevValue) * 100 : 0;
      const good = opts.lowerBetter ? diff < 0 : diff > 0;
      const flat = Math.abs(diff) < 0.5;
      delta = `<span class="kpi-delta ${flat ? "is-flat" : good ? "is-up" : "is-down"}" title="Compared with the previous ${rg.len} days">${flat ? "No change" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(Math.round(diff))}${fmt === "pct" ? " pts" : "%"}`}</span>`;
    }
    return `<div class="kpi" style="--accent:${opts.color || "#00377F"};--i:${opts.i || 0}">
      <div class="kpi-top"><span class="kpi-label">${esc(label)}</span></div>
      <div class="kpi-row"><div class="kpi-value" data-count="${value == null ? "" : value}" data-fmt="${fmt}">${fmtMetric(value, fmt)}</div>${delta}</div>
      <div class="kpi-foot">${opts.foot || ""}</div>
      ${opts.spark ? `<svg class="kpi-spark" data-spark="${opts.spark}" preserveAspectRatio="none" viewBox="0 0 100 30" aria-hidden="true"></svg>` : ""}
    </div>`;
  };

  const removeBtn = (id, label) => `<button type="button" class="w-remove" data-w-remove="${id}" aria-label="Remove ${esc(label)}" title="Remove from my dashboard"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const kpiW = (id, ...args) => IN.removed.has(id) ? "" : kpi(...args).replace('<div class="kpi"', `<div class="kpi" data-widget="${id}"`).replace('<div class="kpi-top">', `${removeBtn(id, args[1])}<div class="kpi-top">`);
  const ivRate = (r) => r.submitted ? r.cohort.filter(isY).length / r.submitted : null;
  const kpisHTML = [
    kpiW("k_submitted", "submitted", "Submitted", cur.submitted, prev?.submitted, "int", { color: "#00377F", spark: "submitted", i: 0, foot: "candidates sent to clients" }),
    kpiW("k_interviews", "interviews", "Interviews", cur.interviews, prev?.interviews, "int", { color: "#2D6BFF", spark: "interviews", i: 1, foot: "client interviews held" }),
    kpiW("k_hires", "hires", "Hires", cur.hires, prev?.hires, "int", { color: "#F26A26", spark: "hires", i: 2, foot: "offers accepted" }),
    kpiW("k_rate", "rate", "Hire rate", cur.rate, prev?.rate, "pct", { color: "#0E9F7E", i: 3, foot: "of submitted candidates hired" }),
    kpiW("k_ivrate", "ivrate", "Interview rate", ivRate(cur), prev ? ivRate(prev) : null, "pct", { color: "#4F7BD9", i: 4, foot: "of submitted candidates interviewed" }),
    kpiW("k_days", "days", "Days to hire", cur.days, prev?.days, "days", { color: "#7C5CFF", i: 5, lowerBetter: true, foot: "average, submitted to hired" }),
    kpiW("k_noshows", "noShows", "No-shows", cur.noShows, prev?.noShows, "int", { color: "#E5484D", i: 6, lowerBetter: true, foot: "missed client interviews" }),
    kpiW("k_fell", "fell", "Fell through", cur.fell, prev?.fell, "int", { color: "#3B82C4", i: 7, lowerBetter: true, foot: "declined, no-show or left after offer" })
  ].join("");
  const card = (id, cls, inner) => IN.removed.has(id) ? "" : `<section class="in-card ${cls}" data-widget="${id}">${inner.replace('<header class="in-card-head">', `<header class="in-card-head">${removeBtn(id, IN_WIDGETS.find((w) => w.id === id).label)}`)}</section>`;
  const cardsHTML = [
    card("trend", "in-trend w-wide", `
        <header class="in-card-head">
          <div><h2>Activity over time</h2><p>${buckets.length && rg.len <= 120 ? "Weekly" : "Monthly"}, ${esc((PERIODS.find((p) => p.value === IN.period) || {}).label || "").toLowerCase()}</p></div>
          <div class="legend-toggles">
            ${["submitted", "interviews", "hires"].map((k) => `<button type="button" class="lt${IN.hidden.has(k) ? " is-off" : ""}" data-series="${k}" style="--c:${METRICS[k].color}" aria-pressed="${!IN.hidden.has(k)}"><i></i>${METRICS[k].label}</button>`).join("")}
          </div>
        </header>
        <div class="chart" id="in-chart"></div>`),
    card("funnel", "in-funnel", `
        <header class="in-card-head"><div><h2>Hiring funnel</h2><p>What happened to candidates submitted in this period</p></div></header>
        ${funnelHTML(cur.cohort)}`),
    card("board", "in-board w-wide", `
        <header class="in-card-head">
          <div><h2>Leaderboard</h2><p>Select a name to filter everything by it</p></div>
          <div class="in-board-tools">
            ${dimSegHTML()}
            ${ddHTML("in-metric", { label: "By", value: IN.metric, align: "right", options: Object.entries(METRICS).map(([k, m]) => ({ value: k, label: m.label, dot: m.color })) })}
          </div>
        </header>
        ${leaderboardHTML(all, rg)}`),
    card("donut", "in-donut", `
        <header class="in-card-head"><div><h2>Where candidates ended up</h2><p>Current status of this period's submissions</p></div></header>
        ${donutHTML(cur.cohort)}`),
    card("table", "in-table w-full", `
        <header class="in-card-head">
          <div><h2>Performance table</h2><p>Every ${IN.dim === "am" ? "account manager" : IN.dim} side by side. Select a column to sort.</p></div>
          <div class="in-board-tools">${dimSegHTML()}</div>
        </header>
        ${perfTableHTML(all, rg)}`)
  ].join("");
  const nothing = !kpisHTML && !cardsHTML;

  root.innerHTML = `
    <div class="in-hero">
      <div class="in-hero-text">
        <h1 class="hero-title">Insights</h1>
        <p class="hero-sub">How every client, account manager and recruiter is performing. Pick a period and drill in.</p>
      </div>
      <div class="in-hero-actions">
        <span class="sync-chip in-asof"><i></i><span>${PL.meta?.test ? "Test data" : PL.meta?.demo ? "Demo data" : "Data"} as of ${esc(ago(freshness() || new Date().toISOString()))}</span></span>
        <button type="button" class="in-syncnow${IN.loading ? " is-loading" : ""}" data-in-sync title="Load the latest Client Pipeline data into Insights"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-13.7 5.7M4 12a8 8 0 0 1 13.7-5.7"/><path d="M18 3v4h-4M6 21v-4h4"/></svg><span>${IN.loading ? "Syncing…" : "Sync now"}</span></button>
        ${ddHTML("in-export", { value: "", align: "right", primary: true, triggerText: "Export to Excel", triggerIcon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/></svg>', options: [
          { value: "view", label: "This view", sub: "The period and filters selected now" },
          { value: "archive", label: "Full archive", sub: "All time, every client, every candidate" }
        ] })}
      </div>
    </div>

    <div class="in-filters">
      ${ddHTML("in-period", { label: "Period", value: IN.period, options: PERIODS })}
      ${ddHTML("in-am", { label: "Account manager", value: IN.am, options: amOpts })}
      ${ddHTML("in-client", { label: "Client", value: IN.client, options: clientOpts })}
      ${ddHTML("in-recruiter", { label: "Recruiter", value: IN.recruiter, options: recOpts })}
      ${chips.length ? `<button type="button" class="link-btn in-clear" data-in-clear>Clear filters</button>` : ""}
      <div class="cust-wrap">
        <button type="button" class="btn-mini cust-btn" data-in-customize aria-haspopup="dialog" aria-expanded="${IN.pop === "customize"}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M17 14v6M14 17h6"/></svg>
          Customize<span class="cols-n">${IN_WIDGETS.filter((w) => !IN.removed.has(w.id)).length}</span>
        </button>
        ${customizePopHTML()}
      </div>
    </div>

    ${nothing ? `<div class="in-card in-nothing"><div class="empty"><div class="empty-mark">${ICONS.spark}</div><strong>Your dashboard is empty</strong>Use Customize to add numbers and charts back.</div></div>` : ""}
    ${kpisHTML ? (() => { const n = (kpisHTML.match(/data-widget=/g) || []).length; return `<div class="kpis" style="--n:${n};--half:${Math.ceil(n / 2)}">${kpisHTML}</div>`; })() : ""}
    ${cardsHTML ? `<div class="in-grid">${cardsHTML}</div>` : ""}`;

  requestAnimationFrame(() => {
    $$(".in-seg").forEach(moveIndicator);
    drawTrend();
    $$("[data-spark]", root).forEach((svg) => drawSpark(svg, series[svg.dataset.spark], svg.closest(".kpi").style.getPropertyValue("--accent")));
    if (IN.animate && !reduceMotion) {
      root.classList.remove("in-enter"); void root.offsetWidth; root.classList.add("in-enter");
      $$(".kpi-value[data-count]", root).forEach((el) => countUp(el));
      requestAnimationFrame(() => {
        $$(".funnel-bar, .ldr-bar, .pt-bar", root).forEach((b) => b.style.setProperty("--w", b.dataset.w));
        $$(".donut-seg", root).forEach((c) => c.style.strokeDasharray = c.dataset.dash);
      });
    } else {
      $$(".funnel-bar, .ldr-bar, .pt-bar", root).forEach((b) => b.style.setProperty("--w", b.dataset.w));
      $$(".donut-seg", root).forEach((c) => c.style.strokeDasharray = c.dataset.dash);
    }
    IN.animate = false;
  });

  if (!IN.ro && window.ResizeObserver) {
    let t = 0;
    IN.ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (currentTool === "insights") drawTrend(true); }, 120); });
    IN.ro.observe(root);
  }
}

function countUp(el) {
  const to = Number(el.dataset.count), fmt = el.dataset.fmt;
  if (!isFinite(to) || el.dataset.count === "") return;
  const start = performance.now(), dur = 1100;
  const step = (now) => {
    const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 4);
    el.textContent = fmtMetric(to * e, fmt);
    if (k < 1) requestAnimationFrame(step); else el.textContent = fmtMetric(to, fmt);
  };
  requestAnimationFrame(step);
}

function drawSpark(svg, values, color) {
  if (!values?.length) return;
  const max = Math.max(1, ...values), n = values.length;
  const pts = values.map((v, i) => [n === 1 ? 50 : (i / (n - 1)) * 100, 28 - (v / max) * 24]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join("");
  const id = "sg" + Math.random().toString(36).slice(2, 7);
  svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${line}L100,30L0,30Z" fill="url(#${id})" class="spark-area"/><path d="${line}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke" pathLength="1" class="spark-line"/>`;
}

function niceScale(v, ticks = 4) {
  const raw = Math.max(v, 1) / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((f) => f * mag).find((x) => x >= raw && (x >= 1 ? Number.isInteger(x) : true)) || 10 * mag);
  return { step, max: step * Math.ceil(Math.max(v, 1) / step) };
}

function drawTrend(resizing) {
  const el = $("#in-chart"); if (!el || !IN.data) return;
  const { buckets, series } = IN.data;
  const W = Math.max(320, el.clientWidth), H = W < 520 ? 230 : 290;
  const P = { l: 38, r: 14, t: 16, b: 30 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const keys = ["submitted", "interviews", "hires"].filter((k) => !IN.hidden.has(k));
  const { step, max } = niceScale(Math.max(1, ...keys.flatMap((k) => series[k])));
  const n = buckets.length;
  const x = (i) => P.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => P.t + ih - (v / max) * ih;
  const smooth = (vals) => vals.map((v, i) => [x(i), y(v)]).reduce((d, p, i, a) => {
    if (!i) return `M${p[0]},${p[1]}`;
    const [px, py] = a[i - 1], cx = (px + p[0]) / 2;
    return d + ` C${cx},${py} ${cx},${p[1]} ${p[0]},${p[1]}`;
  }, "");
  const every = Math.max(1, Math.ceil(n / Math.floor(iw / 56)));
  const grid = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).map((v) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" class="grid-line"/><text x="${P.l - 8}" y="${y(v) + 4}" class="axis-y">${v}</text>`).join("");
  const xl = buckets.map((b, i) => (i % every === 0 || i === n - 1) ? `<text x="${x(i)}" y="${H - 8}" class="axis-x">${esc(b.label)}</text>` : "").join("");
  const paths = keys.map((k, si) => {
    const c = METRICS[k].color, d = smooth(series[k]);
    const area = k === "submitted" ? `<path d="${d} L${x(n - 1)},${P.t + ih} L${x(0)},${P.t + ih} Z" fill="url(#ga-${k})" class="tr-area"/>` : "";
    const dots = k === "hires" ? series[k].map((v, i) => v ? `<circle cx="${x(i)}" cy="${y(v)}" r="3.6" fill="#fff" stroke="${c}" stroke-width="2.2" class="tr-dot" style="--i:${i}"/>` : "").join("") : "";
    return `${area}<path d="${d}" fill="none" stroke="${c}" stroke-width="${k === "hires" ? 3 : 2.4}" ${k === "interviews" ? 'stroke-dasharray="1 0"' : ""} stroke-linecap="round" pathLength="1" class="tr-line" style="--d:${si * 120}ms"/>${dots}`;
  }).join("");
  el.innerHTML = `<svg class="${resizing ? "no-anim" : ""}" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Activity over time">
      <defs>${["submitted"].map((k) => `<linearGradient id="ga-${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${METRICS[k].color}" stop-opacity=".22"/><stop offset="1" stop-color="${METRICS[k].color}" stop-opacity="0"/></linearGradient>`).join("")}</defs>
      ${grid}${xl}${paths}
      <line class="tr-cross" x1="0" x2="0" y1="${P.t}" y2="${P.t + ih}" opacity="0"/>
      ${buckets.map((b, i) => `<rect class="tr-hit" data-b="${i}" x="${x(i) - (n === 1 ? iw / 2 : iw / (n - 1) / 2)}" y="${P.t}" width="${n === 1 ? iw : iw / (n - 1)}" height="${ih}" fill="transparent"/>`).join("")}
    </svg><div class="tr-tip" hidden></div>`;
  const svg = $("svg", el), tip = $(".tr-tip", el), cross = $(".tr-cross", el);
  const show = (i) => {
    const b = buckets[i];
    cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("opacity", "1");
    tip.innerHTML = `<strong>${esc(b.long)}</strong>${["submitted", "interviews", "hires"].map((k) => `<span><i style="background:${METRICS[k].color}"></i>${METRICS[k].label}<b>${series[k][i]}</b></span>`).join("")}`;
    tip.hidden = false;
    const left = Math.min(Math.max(x(i) / W * el.clientWidth - tip.offsetWidth / 2, 0), el.clientWidth - tip.offsetWidth);
    tip.style.transform = `translate(${left}px, 0)`;
  };
  svg.addEventListener("pointermove", (e) => { const r = e.target.closest?.(".tr-hit"); if (r) show(Number(r.dataset.b)); });
  svg.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("opacity", "0"); });
}

function funnelHTML(cohort) {
  const sub = cohort.length, iv = cohort.filter(isY).length, hired = cohort.filter((r) => r.status === "hired").length;
  const steps = [["Submitted", sub, "#00377F"], ["Interviewed", iv, "#2D6BFF"], ["Hired", hired, "#F26A26"]];
  if (!sub) return `<p class="in-empty">No candidates were submitted in this period.</p>`;
  return `<div class="funnel">${steps.map(([l, v, c], i) => `
    ${i ? `<div class="funnel-conv"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>${steps[i - 1][1] ? Math.round(v / steps[i - 1][1] * 100) : 0}% moved on</div>` : ""}
    <div class="funnel-step" style="--c:${c};--i:${i}">
      <div class="funnel-label"><span>${l}</span><strong>${v}</strong></div>
      <div class="funnel-track"><div class="funnel-bar" data-w="${sub ? Math.max(v / sub * 100, v ? 4 : 0) : 0}%"></div></div>
    </div>`).join("")}</div>`;
}

function donutHTML(cohort) {
  const total = cohort.length;
  if (!total) return `<p class="in-empty">No candidates were submitted in this period.</p>`;
  let off = 0;
  const segs = Object.entries(PSTATUS).map(([k, v]) => {
    const n = cohort.filter((r) => r.status === k).length, pct = n / total * 100;
    const color = k === "passed" ? "#A3B1C6" : v.bar;
    const seg = { k, n, pct, color, label: v.short, off };
    off += pct;
    return seg;
  });
  return `<div class="donut">
    <svg viewBox="0 0 180 180" class="donut-svg" role="img" aria-label="Status breakdown">
      <circle cx="90" cy="90" r="68" class="donut-bg"/>
      ${segs.filter((s) => s.n).map((s, i) => `<circle cx="90" cy="90" r="68" pathLength="100" class="donut-seg" data-seg="${s.k}" stroke="${s.color}" data-dash="${Math.max(s.pct - .6, .4)} ${100 - Math.max(s.pct - .6, .4)}" style="stroke-dashoffset:${25 - s.off};--i:${i}"/>`).join("")}
      <text x="90" y="86" class="donut-total">${total}</text><text x="90" y="106" class="donut-cap">submitted</text>
    </svg>
    <ul class="donut-legend">${segs.map((s) => `<li data-seg-key="${s.k}"><i style="background:${s.color}"></i><span>${esc(s.label)}</span><b>${s.n}</b><em>${Math.round(s.pct)}%</em></li>`).join("")}</ul>
  </div>`;
}

function computeBoard(all, rg, dim = IN.dim) {
  const base = all.filter((r) => (!IN.am || dim === "am" || r.am === IN.am) && (!IN.client || dim === "client" || dim === "am" || sameName(r.client, IN.client)) && (!IN.recruiter || dim === "recruiter" || r.recruiter === IN.recruiter));
  const groups = new Map();
  base.forEach((r) => { const g = r[dim]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });
  return [...groups.entries()].map(([name, rs]) => {
    const m = metricsFor(rs, rg);
    return { name, ...m, ivrate: m.submitted ? m.cohort.filter(isY).length / m.submitted : null };
  }).filter((e) => e.submitted || e.hires || e.interviews);
}

function dimSegHTML() {
  return `<div class="seg in-seg" role="tablist" aria-label="Group by">
    ${[["recruiter", "Recruiters"], ["am", "Account managers"], ["client", "Clients"]].map(([k, l]) => `<button class="seg-btn${IN.dim === k ? " is-active" : ""}" data-in-dim="${k}">${l}</button>`).join("")}
    <span class="seg-indicator" aria-hidden="true"></span>
  </div>`;
}

function leaderboardHTML(all, rg) {
  const key = IN.dim;
  const m = METRICS[IN.metric];
  const list = computeBoard(all, rg);
  list.forEach((e) => { e.value = IN.metric === "rate" ? (e.submitted >= 3 ? e.rate : null) : e[IN.metric]; });
  list.sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || b.hires - a.hires || b.submitted - a.submitted);
  if (!list.length) return `<p class="in-empty">Nothing to rank in this period.</p>`;
  const top = Math.max(...list.map((e) => e.value || 0)) || 1;
  const selected = key === "recruiter" ? IN.recruiter : key === "am" ? IN.am : IN.client;
  const shown = IN.showAll ? list : list.slice(0, 7);
  return `<ol class="ldr">${shown.map((e, i) => `
      <li class="ldr-row${i < 3 && e.value ? " is-top ldr-" + (i + 1) : ""}${selected && e.name === selected ? " is-selected" : ""}" style="--i:${i};--c:${m.color}">
        <button type="button" class="ldr-btn" data-in-pick="${esc(e.name)}" aria-pressed="${selected === e.name}" title="${selected === e.name ? "Remove filter" : `Filter by ${esc(e.name)}`}">
          <span class="ldr-rank">${i < 3 && e.value ? `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 15.6 6.6 18.5l1.2-6L3.3 8.3l6.1-.7z" fill="currentColor"/></svg>` : i + 1}</span>
          <span class="ldr-avatar">${esc(initials(e.name))}</span>
          <span class="ldr-main">
            <span class="ldr-name">${esc(e.name)}</span>
            <span class="ldr-stats"><span>${e.submitted} submitted</span><span>${e.interviews} interview${e.interviews === 1 ? "" : "s"}</span><span>${e.hires} hire${e.hires === 1 ? "" : "s"}</span></span>
            <span class="ldr-track"><span class="ldr-bar" data-w="${e.value == null ? 0 : Math.max(e.value / top * 100, 2)}%"></span></span>
          </span>
          <span class="ldr-value">${fmtMetric(e.value, m.fmt)}<small>${e.value == null && IN.metric === "rate" ? "too few" : esc(e.value === 1 && m.fmt === "int" ? m.short.replace(/s$/, "") : m.short)}</small></span>
        </button>
      </li>`).join("")}</ol>
    ${list.length > 7 ? `<button type="button" class="link-btn ldr-more" data-in-more>${IN.showAll ? "Show top 7" : `Show all ${list.length}`}</button>` : ""}`;
}

const PT_COLS = [
  ["submitted", "Submitted", "int"], ["interviews", "Interviews", "int"], ["hires", "Hires", "int"], ["rate", "Hire rate", "pct"],
  ["ivrate", "Interview rate", "pct"], ["days", "Days to hire", "days"], ["noShows", "No-shows", "int"], ["fell", "Fell through", "int"]
];
function perfTableHTML(all, rg) {
  const list = computeBoard(all, rg);
  if (!list.length) return `<p class="in-empty">Nothing to show in this period.</p>`;
  const { key, dir } = IN.tsort;
  list.sort((a, b) => key === "name" ? a.name.localeCompare(b.name) * dir : ((a[key] ?? -1) - (b[key] ?? -1)) * dir || a.name.localeCompare(b.name));
  const tot = metricsFor(list.length ? filteredRows(insightRows()).filter((r) => list.some((e) => e.name === r[IN.dim])) : [], rg);
  tot.ivrate = tot.submitted ? tot.cohort.filter(isY).length / tot.submitted : null;
  const maxHires = Math.max(1, ...list.map((e) => e.hires));
  const th = (k, label) => `<th scope="col" class="${k === key ? "is-sorted" : ""}${k === "name" ? "" : " num"}"><button type="button" data-tsort="${k}">${esc(label)}<span class="pt-arrow" aria-hidden="true">${k === key ? (dir < 0 ? "▼" : "▲") : ""}</span></button></th>`;
  return `<div class="pl-table-wrap pt-wrap"><table class="pt">
    <thead><tr>${th("name", IN.dim === "am" ? "Account manager" : IN.dim === "client" ? "Client" : "Recruiter")}${PT_COLS.map(([k, l]) => th(k, l)).join("")}</tr></thead>
    <tbody>${list.map((e, i) => `<tr style="--i:${Math.min(i, 15)}">
      <th scope="row"><span class="pt-name"><span class="ldr-avatar pt-av">${esc(initials(e.name))}</span>${esc(e.name)}</span></th>
      ${PT_COLS.map(([k, , f]) => `<td class="num${k === "hires" ? " pt-hires" : ""}">${k === "hires" ? `<span class="pt-bar" data-w="${e.hires / maxHires * 100}%"></span>` : ""}<span>${fmtMetric(e[k], f)}</span></td>`).join("")}
    </tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">Total</th>${PT_COLS.map(([k, , f]) => `<td class="num">${fmtMetric(tot[k], f)}</td>`).join("")}</tr></tfoot>
  </table></div>`;
}

function customizePopHTML() {
  const groups = [...new Set(IN_WIDGETS.map((w) => w.group))];
  return `<div class="cols-pop cust-pop pop" role="dialog" aria-label="Customize dashboard" ${IN.pop === "customize" ? "" : "hidden"}>
    <div class="cols-head"><strong>Customize</strong><button type="button" class="link-btn" data-w-reset>Reset to default</button></div>
    <p class="cols-hint">Switch boxes on or off. Your layout is saved to your account.</p>
    ${groups.map((g) => `<div class="cust-group"><span class="cust-g">${esc(g)}</span>
      <ul class="cols-list">${IN_WIDGETS.filter((w) => w.group === g).map((w) => `
        <li class="col-item${IN.removed.has(w.id) ? "" : " is-on"}"><span class="col-label">${esc(w.label)}${w.off ? `<span class="col-new">New</span>` : ""}</span>
          <button type="button" class="switch" role="switch" aria-checked="${!IN.removed.has(w.id)}" data-w-toggle="${w.id}" aria-label="Show ${esc(w.label)}"><span></span></button></li>`).join("")}</ul></div>`).join("")}
  </div>`;
}

function saveInsightsLayout() {
  saveViewPrefs({ insightsRemoved: [...IN.removed] });
}
async function loadInsightsLayout() {
  try { const v = JSON.parse(localStorage.getItem("hra_view_" + state.user.uid)) || {}; if (Array.isArray(v.insightsRemoved)) IN.removed = new Set(v.insightsRemoved); } catch {}
  try { const p = await state.store.getPrefs(state.user.uid); if (Array.isArray(p?.insightsRemoved)) { IN.removed = new Set(p.insightsRemoved); renderInsights(); } } catch {}
}

function removeWidget(id) {
  const w = IN_WIDGETS.find((x) => x.id === id); if (!w) return;
  const el = $(`[data-widget="${id}"]`);
  const finish = () => { IN.removed.add(id); saveInsightsLayout(); renderInsights(); };
  if (el && !reduceMotion) { el.classList.add("is-removing"); setTimeout(finish, 280); } else finish();
  toast(`Removed ${w.label}`, "var(--muted)", { label: "Undo", fn: () => { IN.removed.delete(id); saveInsightsLayout(); IN.animate = false; renderInsights(); $(`[data-widget="${id}"]`)?.classList.add("is-added"); } });
}

/* ---------- Excel export of Insights ---------- */
async function exportInsights(kind) {
  const btn = $('[data-dd="in-export"] .dd-trigger');
  btn?.classList.add("is-loading");
  try {
    const ExcelJS = await loadExcel();
    const archive = kind === "archive";
    const allRows = insightRows();
    const saved = { period: IN.period, am: IN.am, client: IN.client, recruiter: IN.recruiter };
    if (archive) Object.assign(IN, { period: "all", am: "", client: "", recruiter: "" });
    const rows = filteredRows(allRows);
    const rg = periodRange(allRows);
    const cur = metricsFor(rows, rg);
    const prevRaw = rg.prev ? metricsFor(rows, rg.prev) : null;
    const prev = prevRaw && prevRaw.submitted ? prevRaw : null;
    const buckets = bucketsFor(archive ? { ...rg, len: 999 } : rg);
    const series = seriesFor(rows, buckets);
    const boards = { recruiter: computeBoard(allRows, rg, "recruiter"), am: computeBoard(allRows, rg, "am"), client: computeBoard(allRows, rg, "client") };
    const filters = { period: (PERIODS.find((p) => p.value === IN.period) || {}).label, am: IN.am, client: IN.client, recruiter: IN.recruiter };
    Object.assign(IN, saved);

    const wb = new ExcelJS.Workbook(); wb.creator = "HRA Dashboard"; wb.created = new Date();
    const NAVY = "FF00377F", thin = { style: "thin", color: { argb: "FFD5DEEA" } }, box = { top: thin, left: thin, bottom: thin, right: thin };
    const fill = (hex) => ({ type: "pattern", pattern: "solid", fgColor: { argb: hex.length === 6 ? "FF" + hex : hex } });
    const header = (ws, rowNum, labels) => { const r = ws.getRow(rowNum); labels.forEach((l, i) => { const c = r.getCell(i + 1); c.value = l; c.font = { bold: true, color: { argb: "FFFFFFFF" }, name: "Arial", size: 10 }; c.fill = fill(NAVY); c.border = box; c.alignment = { vertical: "middle", wrapText: true }; }); r.height = 24; };
    const body = (cell, fmt) => { cell.border = box; cell.font = { name: "Arial", size: 10 }; if (fmt === "pct") cell.numFmt = "0%"; if (fmt === "days") cell.numFmt = "0"; };
    const val = (v, fmt) => v == null ? "" : fmt === "days" ? Math.round(v) : v;
    const title = (ws, text, sub) => {
      ws.getCell("A1").value = text; ws.getCell("A1").font = { bold: true, size: 16, name: "Arial", color: { argb: NAVY } };
      ws.getCell("A2").value = sub; ws.getCell("A2").font = { italic: true, size: 10, name: "Arial", color: { argb: "FF62789A" } };
    };
    const subtitle = `Period: ${fmtDay(rg.s)} to ${fmtDay(rg.e)} (${filters.period})${filters.am ? `, account manager: ${filters.am}` : ""}${filters.client ? `, client: ${filters.client}` : ""}${filters.recruiter ? `, recruiter: ${filters.recruiter}` : ""}. Exported ${new Date().toLocaleString()}.`;

    // Summary
    const sum = wb.addWorksheet("Summary");
    sum.columns = [{ width: 30 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 46 }];
    title(sum, archive ? "HRA Insights, full archive" : "HRA Insights", subtitle);
    header(sum, 4, ["Measure", "This period", prev ? "Previous period" : "Previous period (no data)", "Change", "What it means"]);
    const K = [
      ["Submitted", cur.submitted, prev?.submitted, "int", "Candidates sent to clients"],
      ["Interviews", cur.interviews, prev?.interviews, "int", "Client interviews held"],
      ["Hires", cur.hires, prev?.hires, "int", "Offers accepted in the period"],
      ["Hire rate", cur.rate, prev?.rate, "pct", "Share of submitted candidates who were hired"],
      ["Interview rate", cur.submitted ? cur.cohort.filter(isY).length / cur.submitted : null, prev?.submitted ? prev.cohort.filter(isY).length / prev.submitted : null, "pct", "Share of submitted candidates who interviewed"],
      ["Average days to hire", cur.days, prev?.days, "days", "From submitted to hired"],
      ["No-shows", cur.noShows, prev?.noShows, "int", "Missed client interviews"],
      ["Fell through", cur.fell, prev?.fell, "int", "Declined, no-show or left after offer"]
    ];
    K.forEach(([l, a, b, f, note], i) => {
      const r = sum.getRow(5 + i);
      const cells = [l, val(a, f), prev ? val(b, f) : "", prev && a != null && b != null ? (f === "pct" ? a - b : b ? (a - b) / b : "") : "", note];
      cells.forEach((v, j) => { const c = r.getCell(j + 1); c.value = v; body(c, j === 1 || j === 2 ? f : null); if (j === 3) c.numFmt = f === "pct" ? '+0" pts";-0" pts"' : "+0%;-0%"; if (j === 3 && f === "pct" && v !== "") c.value = Math.round(v * 100); });
      r.getCell(1).font = { bold: true, name: "Arial", size: 10 };
    });
    const fr = 15;
    header(sum, fr, ["Hiring funnel", "Candidates", "Share of submitted"]);
    const sub = cur.cohort.length;
    [["Submitted", sub], ["Interviewed", cur.cohort.filter(isY).length], ["Hired", cur.cohort.filter((r) => r.status === "hired").length]].forEach(([l, n], i) => {
      const r = sum.getRow(fr + 1 + i); [l, n, sub ? n / sub : ""].forEach((v, j) => { const c = r.getCell(j + 1); c.value = v; body(c, j === 2 ? "pct" : null); });
    });
    const sr = fr + 6;
    header(sum, sr, ["Status of submitted candidates", "Candidates", "Share"]);
    Object.entries(PSTATUS).forEach(([k, st], i) => {
      const n = cur.cohort.filter((r) => r.status === k).length;
      const r = sum.getRow(sr + 1 + i); [st.label, n, sub ? n / sub : ""].forEach((v, j) => { const c = r.getCell(j + 1); c.value = v; body(c, j === 2 ? "pct" : null); });
      r.getCell(1).fill = fill(st.fill);
    });

    // Over time
    const ot = wb.addWorksheet("Over time");
    ot.columns = [{ width: 24 }, { width: 14 }, { width: 14 }, { width: 14 }];
    title(ot, "Activity over time", subtitle);
    header(ot, 4, [buckets.length && (archive ? false : rg.len <= 120) ? "Week" : "Month", "Submitted", "Interviews", "Hires"]);
    buckets.forEach((b, i) => { const r = ot.getRow(5 + i); [b.long, series.submitted[i], series.interviews[i], series.hires[i]].forEach((v, j) => body(Object.assign(r.getCell(j + 1), { value: v }))); });

    // Leaderboards
    const boardSheet = (name, list, label) => {
      const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 4 }] });
      ws.columns = [{ width: 28 }, ...PT_COLS.map(() => ({ width: 15 }))];
      title(ws, name, subtitle);
      header(ws, 4, [label, ...PT_COLS.map(([, l]) => l)]);
      list.sort((a, b) => b.hires - a.hires || b.submitted - a.submitted).forEach((e, i) => {
        const r = ws.getRow(5 + i);
        body(Object.assign(r.getCell(1), { value: e.name }));
        PT_COLS.forEach(([k, , f], j) => body(Object.assign(r.getCell(j + 2), { value: val(e[k], f) }), f));
      });
    };
    boardSheet("By recruiter", boards.recruiter, "Recruiter");
    boardSheet("By account manager", boards.am, "Account manager");
    boardSheet("By client", boards.client, "Client");

    // Candidates (raw data)
    const cw = wb.addWorksheet("Candidates", { views: [{ state: "frozen", ySplit: 4 }] });
    const CC = [["client", "Client", 26], ["am", "Account manager", 18], ["name", "Candidate", 22], ["role", "Role submitted", 26], ["submitted", "Date submitted", 13, "date"], ["interview", "Wants to interview, when", 24], ["interviewAt", "Interview date", 13, "date"], ["hired", "Hired (Y/N)", 18], ["hiredAt", "Hire date", 13, "date"], ["roleHired", "Role hired for", 22], ["startDate", "Start date", 13, "date"], ["recruiter", "Recruiter", 16], ["status", "Status", 16], ["stage", "Workable stage", 18], ["notes", "Notes", 60]];
    cw.columns = CC.map(([, , w]) => ({ width: w }));
    title(cw, archive ? "All candidates" : "Candidates in this view", subtitle);
    header(cw, 4, CC.map(([, l]) => l));
    const inR = (d) => d && d >= rg.s && d <= rg.e;
    const exportRows = rows.filter((r) => archive || inR(r.submitted) || inR(r.interviewAt) || inR(r.hiredAt)).sort((a, b) => (a.client.localeCompare(b.client)) || (a.submitted || "").localeCompare(b.submitted || ""));
    exportRows.forEach((row, i) => {
      const r = cw.getRow(5 + i);
      CC.forEach(([k, , , t], j) => {
        const c = r.getCell(j + 1);
        let v = k === "status" ? (PSTATUS[row.status]?.short || row.status) : row[k] ?? "";
        if (t === "date" && /^\d{4}-\d{2}-\d{2}/.test(v || "")) { const [y, m, d] = v.slice(0, 10).split("-").map(Number); v = new Date(Date.UTC(y, m - 1, d)); c.numFmt = "m/d/yyyy"; }
        c.value = v; body(c);
        c.fill = fill(PSTATUS[row.status]?.fill || "FFFFFF");
        c.alignment = { vertical: "top", wrapText: k === "notes" };
      });
    });
    cw.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: CC.length } };

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const fname = archive ? `HRA Insights - Full archive - ${stamp}.xlsx` : `HRA Insights - ${filters.period}${filters.am ? " - " + filters.am : ""}${filters.client ? " - " + filters.client : ""}${filters.recruiter ? " - " + filters.recruiter : ""} - ${stamp}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: fname.replace(/[\\/:*?"<>|]/g, "-") });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(archive ? `Archive exported: ${exportRows.length} candidates` : `Exported ${exportRows.length} candidates and all summaries`, "var(--s-done)");
  } catch (e) {
    console.error(e);
    toast("The Excel file couldn't be created. Check your connection and try again.", "#E2632B");
  } finally { btn?.classList.remove("is-loading"); }
}

/* ==========================================================================
   Who to contact (directory from config.js → contacts)
   ========================================================================== */
const DIR = CFG.contacts || { categories: [], topics: [] };
const CT = { q: "", cat: "", open: null, built: false, hintTimer: null };
const CAT_ICONS = {
  chip:   '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/></svg>',
  key:    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></svg>',
  people: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2A5 5 0 0 1 21.5 19"/></svg>',
  brief:  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12.5h18"/></svg>',
  help:   '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5v.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>'
};
const CT_ICONS = {
  teams: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 9h7M8.5 12h4.5"/></svg>',
  mail:  '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  copy:  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
};
function hl(text, words) {
  let out = esc(text);
  for (const w of words.filter((x) => x.length > 1)) {
    out = out.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?![^<]*>)`, "gi"), "<mark>$1</mark>");
  }
  return out;
}
const PEOPLE = () => DIR.people || [];
function personScore(p, words) {
  if (!words.length) return 1;
  const name = lower(p.name), sum = lower([p.summary, p.role].join(" ")), handles = (p.handles || []).map(lower), keys = (p.keywords || []).map(lower);
  let score = 0;
  for (const w of words) {
    let hit = 0;
    if (name.includes(w)) hit = 6;
    else if (handles.some((h) => h.includes(w))) hit = 5;
    else if (keys.some((k) => k.startsWith(w) || (k.length >= 4 && w.startsWith(k)) || (w.length >= 4 && k.includes(w)))) hit = 5;
    else if (sum.includes(w)) hit = 3;
    if (!hit && w.length <= 2) continue;          // ignore tiny words like "my", "is"
    if (!hit) return 0;
    score += hit;
  }
  return score;
}
const CT_COLORS = { navy: ["#00377F", "#2D6BFF"], teal: ["#038387", "#36B6BA"], orange: ["#F26A26", "#FF9A5C"], purple: ["#7C3AED", "#A78BFA"], green: ["#0E9F7E", "#34C79E"] };
const ARROW_R = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const telHref = (v) => "tel:" + String(v).replace(/[^\d+]/g, "");

function renderContacts() {
  const root = $("#contacts-root");
  if (!root || currentTool !== "contacts") return;
  if (!CT.built) {
    CT.built = true;
    const hasExamples = PEOPLE().some((p) => p.example);
    root.innerHTML = `
      <div class="ct-hero">
        <h1 class="hero-title">Who to contact</h1>
        <p class="hero-sub">Find the right person in seconds. Search, or pick someone below to see how to reach them.</p>
        <label class="ct-search">
          <span class="ct-search-ico">${CT_ICONS.search}</span>
          <input type="search" id="ct-q" autocomplete="off" placeholder="What do you need help with?" aria-label="What do you need help with?" />
          <kbd class="ct-kbd" aria-hidden="true">/</kbd>
          <span class="ct-search-glow" aria-hidden="true"></span>
        </label>
        <div class="ct-try"><span>Try:</span>${["laptop", "password", "payroll", "time off", "dashboard"].map((x) => `<button type="button" class="ct-try-btn" data-ct-try="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      </div>
      ${hasExamples && state.isAdmin ? `<div class="ct-note"><strong>Some details are placeholders</strong> (marked “Example”). Update them in <code>config.js</code> → <code>contacts</code>. Only admins see this note.</div>` : ""}
      <div class="fc-grid" id="ct-list" aria-live="polite"></div>
      <p class="ppl-foot" id="ct-foot"></p>`;
  }
  renderContactList();
}

function renderContactList() {
  const words = lower(CT.q).split(/\s+/).filter(Boolean);
  const list = PEOPLE().map((p, i) => ({ p, i, s: personScore(p, words) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
  const am = DIR.accountManager;
  const amScore = am ? personScore({ name: am.title, summary: am.summary, handles: [], keywords: am.keywords }, words) : 0;
  const autoFlip = words.length && list.length === 1 ? list[0].i : null;   // one match: flip it automatically
  if (autoFlip === null && words.length) CT.open = null;
  const el = $("#ct-list");
  el.innerHTML = `
    ${list.length ? list.map((x, k) => personHTML(x.p, x.i, k, words)).join("") : amScore ? "" : `<div class="ppl-none"><strong>No one matches “${esc(CT.q)}”</strong><span>Your account manager can point you in the right direction.</span></div>`}
    ${am && (!words.length || amScore || !list.length) ? `
      <article class="fc fc-am" style="--i:${list.length};--c1:#F26A26;--c2:#FF9A5C">
        <div class="fc-inner"><div class="fc-face fc-front fc-static">
          <span class="fc-shine" aria-hidden="true"></span>
          <span class="fc-av"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg></span>
          <span class="fc-name">${hl(am.title, words)}</span>
          <span class="fc-sum">${hl(am.summary, words)}</span>
          <span class="fc-tags"><span>Process</span><span>Your work</span><span>Job details</span></span>
          <span class="fc-hint fc-hint-am">Reach out to them directly</span>
        </div></div>
      </article>` : ""}`;
  if (autoFlip !== null && CT.open !== autoFlip) { CT.open = null; setTimeout(() => { const c = $(`.fc[data-person="${autoFlip}"]`); if (c && !c.classList.contains("is-flipped")) flipCard(c, true); }, 380); }
  $("#ct-foot").innerHTML = DIR.footer ? `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5v.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>${esc(DIR.footer)}` : "";
}

const FLIP_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>';
function personHTML(p, idx, k, words) {
  const open = CT.open === idx;
  const [c1, c2] = CT_COLORS[p.color] || CT_COLORS.navy;
  return `<article class="fc${open ? " is-flipped" : ""}" style="--i:${k};--c1:${c1};--c2:${c2}" data-person="${idx}">
    <div class="fc-inner">
      <button type="button" class="fc-face fc-front" data-ct-person="${idx}" aria-label="${esc(p.name)}: see how to reach" ${open ? "inert" : ""}>
        <span class="fc-shine" aria-hidden="true"></span>
        ${p.example ? `<span class="ct-example fc-ex">Example</span>` : ""}
        <span class="fc-av">${esc(initials(p.name))}</span>
        <span class="fc-name">${hl(p.name, words)}</span>
        <span class="fc-sum">${hl(p.summary || "", words)}</span>
        <span class="fc-tags">${(p.handles || []).map((h) => `<span>${hl(h, words)}</span>`).join("")}</span>
        <span class="fc-hint">${FLIP_ICON}How to reach</span>
      </button>
      <div class="fc-face fc-back" ${open ? "" : "inert"} role="group" aria-label="How to reach ${esc(p.name)}">
        <span class="fc-shine" aria-hidden="true"></span>
        <div class="fc-back-head">
          <span class="fc-av fc-av-sm">${esc(initials(p.name))}</span>
          <span class="fc-back-title"><strong>${esc(p.name)}</strong><small>How to reach</small></span>
          <button type="button" class="fc-flipback" data-ct-person="${idx}" aria-label="Flip back" title="Flip back">${FLIP_ICON}</button>
        </div>
        <div class="fc-how">${(p.how || []).map((h) => howHTML(h, p)).join("")}</div>
      </div>
    </div>
  </article>`;
}

function flipCard(card, on) {
  const front = $(".fc-front", card), back = $(".fc-back", card);
  card.classList.toggle("is-flipped", on);
  card.classList.remove("is-flipping"); void card.offsetWidth; card.classList.add("is-flipping");
  setTimeout(() => card.classList.remove("is-flipping"), 800);
  if (on) { front.setAttribute("inert", ""); back.removeAttribute("inert"); setTimeout(() => $(".how-btn, .fc-flipback", back)?.focus({ preventScroll: true }), 260); }
  else { back.setAttribute("inert", ""); front.removeAttribute("inert"); setTimeout(() => front.focus({ preventScroll: true }), 260); }
  CT.open = on ? Number(card.dataset.person) : (CT.open === Number(card.dataset.person) ? null : CT.open);
}

function howHTML(h, p) {
  if (h.type === "request") return `<div class="how how-primary">
      <span class="how-ico">${MSGR_ICONS.ticket}</span>
      <span class="how-text"><strong>${esc(h.label || "Send a request")}</strong><small>${esc(h.detail || "Opens a request in the Request Center")}</small></span>
      <button type="button" class="how-btn" data-ct-request>Start request ${ARROW_R}</button></div>`;
  if (h.type === "link") return `<div class="how how-primary">
      <span class="how-ico"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></span>
      <span class="how-text"><strong>${esc(h.label || "Open website")}</strong><small>${esc(h.detail || h.url.replace(/^https?:\/\//, ""))}</small></span>
      <a class="how-btn" href="${esc(h.url)}" target="_blank" rel="noopener">Open ${ARROW_R}</a></div>`;
  if (h.type === "phone") return `<div class="how">
      <span class="how-ico">${CT_ICONS.phone}</span>
      <span class="how-text"><strong>Call on Zoom</strong><small>${esc(h.value)}</small></span>
      <span class="how-acts"><a class="how-btn" href="${esc(telHref(h.value))}">Call</a><button type="button" class="how-copy" data-ct-copy="${esc(h.value)}" aria-label="Copy number">${CT_ICONS.copy}</button></span></div>`;
  if (h.type === "email") return `<div class="how">
      <span class="how-ico">${CT_ICONS.mail}</span>
      <span class="how-text"><strong>Email</strong><small>${esc(h.value)}</small></span>
      <span class="how-acts"><a class="how-btn" href="mailto:${esc(h.value)}?subject=${encodeURIComponent("Question from " + (state.user?.name || "a teammate"))}">Email</a><button type="button" class="how-copy" data-ct-copy="${esc(h.value)}" aria-label="Copy email">${CT_ICONS.copy}</button></span></div>`;
  return "";
}

/* ==========================================================================
   Notifications: messenger-style pop-ups, chime, and Windows notifications
   ========================================================================== */
const NOTIF_KEY = "hra_notif_prefs";
const NP = Object.assign({ mode: "windows", sound: true }, (() => { try { return JSON.parse(localStorage.getItem(NOTIF_KEY)) || {}; } catch { return {}; } })());
if (NP.mode !== "windows" && NP.mode !== "dashboard") NP.mode = "windows";
const windowsReady = () => NP.mode === "windows" && desktopState() === "granted";
const saveNP = () => { try { localStorage.setItem(NOTIF_KEY, JSON.stringify(NP)); } catch {} };
const desktopSupported = () => "Notification" in window;
const desktopState = () => !desktopSupported() ? "unsupported" : Notification.permission;   // default | granted | denied

let audioCtx = null;
function unlockAudio() { if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (audioCtx?.state === "suspended") audioCtx.resume().catch(() => {}); }
addEventListener("pointerdown", unlockAudio, { once: false, passive: true });
let chimeOut = null;
function chimeBus() {
  if (chimeOut) return chimeOut;
  const comp = audioCtx.createDynamicsCompressor();          // keeps overlapping notes from getting harsh
  comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  const master = audioCtx.createGain(); master.gain.value = 1.6; // about 60% louder than before
  master.connect(comp).connect(audioCtx.destination);
  return (chimeOut = master);
}
function chime(kind) {
  if (!NP.sound || !audioCtx) return;
  const bus = chimeBus();
  const t0 = audioCtx.currentTime + 0.02;
  const tone = (freq, at, dur, vol = 0.16, type = "sine") => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0 + at);
    g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    o.connect(g).connect(bus); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
  };
  if (kind === "party") { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .3, .13)); tone(1568, .5, .5, .1); tone(2093, .62, .45, .07); return; }
  if (kind === "alert") { [0, .22, .44].forEach((d) => { tone(880, d, .16, .2, "triangle"); tone(660, d + .1, .14, .16, "triangle"); }); }
  else if (kind === "done") { tone(784, 0, .18); tone(1047, .12, .28); tone(1319, .24, .38, .12); }
  else { tone(988, 0, .2); tone(1319, .14, .36); }      // classic two-note "ding-dong" up
}

const MSGR_ICONS = {
  ticket: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M12 9v4M10 11h4"/></svg>',
  done:   '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/></svg>',
  alert:  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
  info:   '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>',
  party:  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l4.8-12.8 8 8z"/><path d="M8.3 7.7c2.2 2.2 4.6 5.6 4.4 7.6"/><path d="M14 3.5c.4 1.3-.2 2.4-1.4 2.9M20.5 10c-1.3-.4-2.4.2-2.9 1.4M17 3l.4 1.6M21 7l-1.6.4"/><circle cx="14.8" cy="8.8" r=".7" fill="currentColor"/><circle cx="19.5" cy="14.5" r=".7" fill="currentColor"/></svg>'
};

function messengerPopup({ kind = "info", title, body, action, sticky }) {
  const host = $("#msgr"); if (!host) return;
  while (host.children.length >= 3) host.firstElementChild.remove();
  const el = document.createElement("div");
  el.className = `msgr-win msgr-${kind}`;
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <div class="msgr-bar"><span class="msgr-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="14" height="14"><rect width="32" height="32" rx="8" fill="#fff"/><path d="M10 8v16M22 8v16M10 16h12" stroke="#F26A26" stroke-width="3.6" stroke-linecap="round"/></svg></span>
      <span class="msgr-app">HRA Dashboard</span><span class="msgr-time">now</span>
      <button type="button" class="msgr-x" aria-label="Close notification"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <button type="button" class="msgr-body">
      <span class="msgr-ico">${MSGR_ICONS[kind] || MSGR_ICONS.info}</span>
      <span class="msgr-text"><strong></strong><span></span>${action ? `<em>Click to open</em>` : ""}</span>
    </button>
    <span class="msgr-life" aria-hidden="true"></span>`;
  $(".msgr-text strong", el).textContent = title;
  $(".msgr-text span", el).textContent = body || "";
  const close = () => { if (el.classList.contains("is-leaving")) return; el.classList.add("is-leaving"); setTimeout(() => el.remove(), 260); };
  $(".msgr-x", el).onclick = close;
  $(".msgr-body", el).onclick = () => { action?.(); close(); };
  const life = sticky ? 0 : kind === "alert" ? 14000 : 8000;
  if (life) {
    el.style.setProperty("--life", life + "ms");
    let timer = setTimeout(close, life);
    el.addEventListener("pointerenter", () => { clearTimeout(timer); el.classList.add("is-paused"); });
    el.addEventListener("pointerleave", () => { el.classList.remove("is-paused"); timer = setTimeout(close, 2500); });
  }
  host.appendChild(el);
}

function desktopNotify({ kind, title, body, action }, force) {
  if (desktopState() !== "granted") return false;
  if (!force && document.visibilityState === "visible" && document.hasFocus()) return false;   // they're already looking at the dashboard
  try {
    const n = new Notification(title, { body, icon: new URL("assets/logo.png", location.href).href, tag: kind + ":" + Date.now(), renotify: true, requireInteraction: kind === "alert" });
    n.onclick = () => { window.focus(); action?.(); n.close(); };
    return true;
  } catch (e) { console.warn("Notification failed", e); return false; }
}

// Old-Messenger style: flash the browser tab title while the dashboard isn't in front.
const BASE_TITLE = document.title;
let flashTimer = null, unseen = 0;
function flashTitle(text) {
  if (document.visibilityState === "visible" && document.hasFocus()) return;
  unseen++;
  clearInterval(flashTimer);
  let on = false;
  flashTimer = setInterval(() => { on = !on; document.title = on ? `🔴 (${unseen}) ${text}` : BASE_TITLE; }, 1000);
}
function stopFlash() { clearInterval(flashTimer); flashTimer = null; unseen = 0; document.title = BASE_TITLE; }
addEventListener("focus", stopFlash);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") stopFlash(); });

function notify(opts) {
  chime(opts.kind);
  // Windows first: shown in the Windows corner even while the dashboard is in front.
  const shown = windowsReady() && desktopNotify(opts, true);
  if (!shown) messengerPopup(opts);
  flashTitle(opts.kind === "alert" ? "URGENT alert" : opts.kind === "party" ? "🎉 Celebration" : opts.title);
  refreshBell();
}

/* ---- notification center (history) ---- */
const NH = { alerts: [], unsubLog: null, read: { all: null, ids: [], cleared: null }, view: "list" };
const readKey = () => "hra_notif_read_" + (state.user?.uid || "");
function loadRead() {
  try { const r = JSON.parse(localStorage.getItem(readKey())); if (r) NH.read = { all: r.all || null, ids: r.ids || [], cleared: r.cleared || null }; } catch {}
  state.store.getPrefs(state.user.uid).then((p) => { if (p?.notifRead) { NH.read = { all: p.notifRead.all || null, ids: p.notifRead.ids || [], cleared: p.notifRead.cleared || null }; refreshBell(); } }).catch(() => {});
}
function saveRead() {
  NH.read.ids = NH.read.ids.slice(-150);
  try { localStorage.setItem(readKey(), JSON.stringify(NH.read)); } catch {}
  state.store.setPrefs(state.user.uid, { notifRead: NH.read }).catch(() => {});
}
function notifItems() {
  if (!state.user) return [];
  const items = [];
  const since = Date.now() - 45 * 86400e3;
  for (const a of NH.alerts) {
    if (!a?.startedAt) continue;
    items.push({ id: "a:" + a.id, group: "important", kind: a.level === "festive" ? "party" : "alert", level: a.level,
      title: a.title, text: a.message || "", by: a.by, at: a.startedAt, live: alertActive(a), open: () => showTakeover(a, true) });
  }
  for (const t of state.tickets) {
    const created = toDate(t.createdAt).toISOString();
    if (qAdmin() && t.createdBy?.uid !== state.user.uid && new Date(created).getTime() > since)
      items.push({ id: "n:" + t.id, group: "more", kind: "ticket", title: `${t.createdBy?.name || "Someone"} sent a request`, text: t.title, who: t.createdBy?.name, whoUid: t.createdBy?.uid, whoEmail: t.createdBy?.email, at: created, open: () => { setTool("requests"); openTicket(t.id); } });
    for (const c of t.comments || []) {
      if (c.byUid === state.user.uid || !c.at || new Date(c.at).getTime() < since) continue;
      if (t.createdBy?.uid === state.user.uid || qAdmin())
        items.push({ id: "m:" + t.id + ":" + c.id, group: "more", kind: "ticket", title: `${c.by || "Someone"} sent a message`, text: `${ref(t.id)}: ${c.text.slice(0, 90)}`, who: c.by, whoUid: c.byUid, whoEmail: c.byEmail, at: c.at, open: () => { setTool("requests"); openTicket(t.id); } });
    }
    if (t.createdBy?.uid === state.user.uid) {
      const done = [...(t.history || [])].reverse().find((h) => h.status === "completed");
      if (t.status === "completed" && done?.at && new Date(done.at).getTime() > since)
        items.push({ id: "c:" + t.id + ":" + done.at, group: "more", kind: "done", title: "Your request was completed", text: `${ref(t.id)}: ${t.title}`, who: done.by, at: done.at, open: () => { setTool("requests"); openTicket(t.id); } });
    }
  }
  return items.filter((x) => !NH.read.cleared || x.at > NH.read.cleared).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 60);
}
const isUnread = (it) => !(NH.read.all && it.at <= NH.read.all) && !NH.read.ids.includes(it.id);

function refreshBell() {
  const btn = $("#bell-btn"); if (!btn || !state.user) return;
  const n = notifItems().filter(isUnread).length;
  let badge = $(".bell-count", btn);
  if (!badge) { badge = document.createElement("span"); badge.className = "bell-count"; btn.appendChild(badge); }
  const prev = badge.textContent;
  badge.textContent = n > 9 ? "9+" : String(n);
  badge.hidden = !n;
  if (n && prev !== badge.textContent) { badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump"); }
  $(".bell-dot").hidden = Boolean(n) || !(NP.mode === "windows" && desktopState() === "default");
  if (!$("#notif-pop").hidden && NH.view === "list") renderNotifPanel();
}

function itemHTML(it) {
  const av = it.kind === "ticket" ? `<span class="nc-av nc-person">${avatarInner(it.who || "?", it.whoUid, it.whoEmail)}</span>`
    : `<span class="nc-av nc-${it.kind}${it.level ? " lv-" + it.level : ""}">${MSGR_ICONS[it.kind] || MSGR_ICONS.info}</span>`;
  return `<li><button type="button" class="nc-item${isUnread(it) ? " is-unread" : ""}" data-nc="${esc(it.id)}">
    <span class="nc-dot" aria-hidden="true"></span>${av}
    <span class="nc-body"><span class="nc-title">${esc(it.title)}</span>${it.text ? `<span class="nc-text">${esc(it.text)}</span>` : ""}
      <span class="nc-meta">${it.live ? `<span class="nc-live">Live now</span>` : ""}${esc(ago(it.at))}${it.by ? ` · from ${esc(it.by)}` : ""}</span></span>
  </button></li>`;
}

function notifPanelHTML() {
  if (NH.view === "settings") return settingsHTML();
  const items = notifItems();
  const imp = items.filter((x) => x.group === "important"), more = items.filter((x) => x.group === "more");
  const unread = items.filter(isUnread).length;
  const ask = NP.mode === "windows" && desktopState() === "default";
  return `<div class="nc-head"><strong>Notifications</strong>
      <span class="nc-tools">
        ${unread ? `<button type="button" class="link-btn" data-nc-readall>Mark all as read</button>` : ""}
        ${items.length ? `<button type="button" class="icon-btn nc-gear nc-clear" data-nc-clear aria-label="Delete all notifications" title="Delete all notifications"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/></svg></button>` : ""}
        <button type="button" class="icon-btn nc-gear" data-nc-view="settings" aria-label="Notification settings" title="Settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
      </span></div>
    ${ask ? `<div class="nc-ask"><span>${MSGR_ICONS.info}</span><span><strong>Get notifications in Windows</strong><small>See alerts and requests even when you're in another app.</small></span><button type="button" class="btn btn-primary btn-mini" data-np-enable>Turn on</button></div>` : ""}
    ${desktopState() === "denied" && NP.mode === "windows" ? `<div class="nc-ask is-warn"><span>${MSGR_ICONS.alert}</span><span><strong>Windows notifications are blocked</strong><small>Allow notifications for this site in your browser's site settings. Until then they show inside the dashboard.</small></span></div>` : ""}
    <div class="nc-scroll">
      ${items.length ? `
        ${imp.length ? `<div class="nc-sec">Important</div><ul class="nc-list">${imp.map(itemHTML).join("")}</ul>` : ""}
        ${more.length ? `<div class="nc-sec">More notifications</div><ul class="nc-list">${more.map(itemHTML).join("")}</ul>` : ""}`
      : `<div class="nc-empty">${MSGR_ICONS.info}<strong>You're all caught up</strong><span>Alerts and request updates will show up here.</span></div>`}
    </div>`;
}

function settingsHTML() {
  const ds = desktopState();
  const winSub = ds === "granted" ? "On. Shows in the corner of Windows, even when you're in another app." : ds === "denied" ? "Blocked in your browser. Allow notifications for this site in the browser's site settings." : ds === "unsupported" ? "Not supported in this browser." : "Needs your permission. Select it to allow.";
  return `<div class="nc-head"><button type="button" class="icon-btn nc-back" data-nc-view="list" aria-label="Back to notifications"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><strong>Notification settings</strong></div>
    <div class="np-sec">Show notifications in</div>
    <div class="np-modes" role="radiogroup">
      <button type="button" role="radio" class="np-mode${NP.mode === "windows" ? " is-on" : ""}" aria-checked="${NP.mode === "windows"}" data-np-mode="windows" ${ds === "unsupported" ? "disabled" : ""}>
        <span class="np-mode-ico"><svg viewBox="0 0 21 21" width="18" height="18"><rect x="1" y="1" width="9" height="9" fill="currentColor"/><rect x="11" y="1" width="9" height="9" fill="currentColor"/><rect x="1" y="11" width="9" height="9" fill="currentColor"/><rect x="11" y="11" width="9" height="9" fill="currentColor"/></svg></span>
        <span><strong>Windows <em>Recommended</em></strong><small>${winSub}</small></span></button>
      <button type="button" role="radio" class="np-mode${NP.mode === "dashboard" ? " is-on" : ""}" aria-checked="${NP.mode === "dashboard"}" data-np-mode="dashboard">
        <span class="np-mode-ico">${MSGR_ICONS.info}</span>
        <span><strong>Inside the dashboard</strong><small>Pop-up windows in the corner of this page only.</small></span></button>
    </div>
    <ul class="np-list">
      <li class="np-row"><span class="np-label"><strong>Sound</strong><small>A short chime with each notification</small></span>
        <button type="button" class="switch" role="switch" aria-checked="${NP.sound}" data-np="sound" aria-label="Sound"><span></span></button></li>
    </ul>
    <button type="button" class="btn btn-ghost np-test" data-np-test>Send me a test</button>
    ${NP.mode === "windows" && ds === "granted" ? `<p class="np-note"><strong>Not seeing the test?</strong> Open Windows Settings → System → Notifications. Make sure your browser is turned on and Do not disturb is off.</p>` : ""}
    <p class="np-note">Notifications arrive while the dashboard is open in a browser tab, even minimized or behind other windows. Anything you miss is saved here in the notification list.</p>`;
}
function renderNotifPanel() { const p = $("#notif-pop"); if (p) p.innerHTML = notifPanelHTML(); }

async function enableWindows() {
  NP.mode = "windows"; saveNP();
  if (desktopState() === "default") {
    const r = await Notification.requestPermission();
    if (r === "granted") { desktopNotify({ kind: "info", title: "Notifications are on", body: "You'll see HRA Dashboard alerts and request updates here in Windows." }, true); toast("Windows notifications are on", "var(--s-done)"); }
    else toast("Windows notifications weren't allowed. They'll show inside the dashboard instead.", "#E0A800");
  }
  renderNotifPanel(); refreshBell();
}

/* ==========================================================================
   All-employees alert
   ========================================================================== */
const ALERT_LEVELS = {
  critical: { label: "Critical", tag: "URGENT" },
  warning:  { label: "Warning",  tag: "IMPORTANT" },
  info:     { label: "Notice",   tag: "NOTICE" },
  festive:  { label: "Festive",  tag: "CELEBRATE" }
};
const ALERT_DURATIONS = [[5, "5 minutes"], [10, "10 minutes"], [30, "30 minutes"], [60, "1 hour"], [240, "4 hours"], [0, "Until I turn it off"]];
const ALERT_TEMPLATES = [
  { name: "Microsoft outage", level: "critical", minutes: 0, title: "Outlook is down worldwide. It's not your account.",
    message: "Microsoft is having an outage. Please don't reset your password or reinstall anything. Emails will send once it's fixed. Use Zoom chat or text for anything urgent. We'll update you here." },
  { name: "System down", level: "critical", minutes: 60, title: "A system is down. We're working on it.",
    message: "[System name] isn't working right now. No action needed on your part. We'll post an update here when it's back." },
  { name: "Planned maintenance", level: "warning", minutes: 30, title: "Scheduled maintenance in progress",
    message: "[System name] may be unavailable until [time]. Save your work. Thanks for your patience." },
  { name: "🎉 Shout-out", level: "festive", minutes: 240, title: "Shout-out to [Name]! 🎉",
    message: "Huge congratulations to [Name] for [achievement]. Thank you for everything you do for the team!" },
  { name: "🎉 Day off", level: "festive", minutes: 0, title: "Surprise! [Day] is a day off for everyone 🎉",
    message: "Thank you for all your hard work. Enjoy the day, rest up, and we'll see you on [return day]." }
];
const AL = { cur: null, unsub: null, tick: null, seen: null, draft: null };
const alertActive = (a) => Boolean(a && a.active && (!a.endsAt || new Date(a.endsAt).getTime() > Date.now()));
const ackKey = (a) => "hra_alert_ack_" + a.id;
const fmtLeft = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}:${String(x).padStart(2, "0")}`; };

function startAlerts() {
  stopAlerts();
  loadRead();
  NH.unsubLog = state.store.watchAlertLog((list) => { NH.alerts = list || []; refreshBell(); });
  AL.unsub = state.store.watchBroadcast(onAlertData);
  AL.tick = setInterval(tickAlert, 1000);
  renderNotifPanel();
}
function stopAlerts() {
  NH.unsubLog?.(); NH.unsubLog = null; NH.alerts = []; NH.read = { all: null, ids: [], cleared: null }; NH.view = "list";
  AL.unsub?.(); AL.unsub = null; clearInterval(AL.tick); AL.cur = null; AL.seen = null;
  $("#alert-root").innerHTML = ""; document.body.classList.remove("has-alert");
}

function onAlertData(a) {
  const wasId = AL.cur?.id;
  AL.cur = a;
  if (alertActive(a) && a.id !== AL.seen) {
    AL.seen = a.id;
    const mine = a.byUid && a.byUid === state.user?.uid;
    let acked = false; try { acked = Boolean(localStorage.getItem(ackKey(a))); } catch {}
    if (!mine && !acked) {
      // Only Critical (red) alerts take over the screen. Warning, Notice and Festive show the banner only.
      if ((a.level || "critical") === "critical") showTakeover(a);
      else {
        try { localStorage.setItem(ackKey(a), "1"); } catch {}
        setTimeout(() => { const b = $("#alert-root .alert-banner"); if (b) { b.classList.remove("is-landing"); void b.offsetWidth; b.classList.add("is-landing"); setTimeout(() => b.classList.remove("is-landing"), 1200); } }, 700);
      }
      notify({ kind: a.level === "festive" ? "party" : "alert", title: a.level === "festive" ? `🎉 ${a.title}` : `${ALERT_LEVELS[a.level]?.tag || "ALERT"}: ${a.title}`, body: a.message || "", action: () => showTakeover(a, true) });
    }
  }
  if (!alertActive(a) && wasId && AL.cur?.id === wasId && !a?.active) $(".alert-takeover")?.remove();
  renderBanner();
  if ($("#alert-compose")) renderComposerLive();
}

function tickAlert() {
  const a = AL.cur;
  if (!a) return;
  if (a.active && a.endsAt && new Date(a.endsAt).getTime() <= Date.now()) { renderBanner(); $(".alert-takeover")?.remove(); return; }
  const left = $("#alert-left"); if (left && a.endsAt) left.textContent = fmtLeft(new Date(a.endsAt) - Date.now());
  const cl = $("#compose-left"); if (cl && a.endsAt) cl.textContent = fmtLeft(new Date(a.endsAt) - Date.now());
}

function renderBanner() {
  const root = $("#alert-root"); if (!root) return;
  const a = AL.cur, on = alertActive(a) && state.user;
  let bar = $(".alert-banner", root);
  if (!on) {
    if (bar) { bar.classList.add("is-leaving"); setTimeout(() => { bar.remove(); document.body.classList.remove("has-alert"); }, 280); }
    else document.body.classList.remove("has-alert");
    return;
  }
  const lv = ALERT_LEVELS[a.level] ? a.level : "critical";
  const html = `
    <div class="alert-stripes" aria-hidden="true"></div><div class="alert-shine" aria-hidden="true"></div>
    <div class="alert-inner">
      ${lv === "festive" ? `<div class="alert-confetti" aria-hidden="true">${confettiBits(26)}</div>` : ""}
      <span class="alert-siren" aria-hidden="true"><span class="siren-ring"></span><span class="siren-ring r2"></span>${lv === "festive" ? MSGR_ICONS.party : MSGR_ICONS.alert}</span>
      <span class="alert-tag">${esc(ALERT_LEVELS[lv].tag)}</span>
      <span class="alert-copy"><strong class="alert-title">${esc(a.title)}</strong>${a.message ? `<span class="alert-msg">${esc(a.message)}</span>` : ""}</span>
      <span class="alert-side">
        ${a.endsAt ? `<span class="alert-timer" title="This alert ends automatically"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span id="alert-left">${fmtLeft(new Date(a.endsAt) - Date.now())}</span></span>` : ""}
        ${a.message ? `<button type="button" class="alert-more" data-alert-more>Details</button>` : ""}
        ${state.isAdmin ? `<button type="button" class="alert-end" data-alert-end>End alert</button>` : ""}
      </span>
    </div>`;
  if (!bar) {
    bar = document.createElement("div");
    root.appendChild(bar);
  }
  bar.className = `alert-banner lv-${lv}`;
  bar.setAttribute("role", "alert");
  bar.innerHTML = html;
  document.body.classList.add("has-alert");
  const setH = () => { const b = $(".alert-banner:not(.is-leaving)", root); if (b) document.documentElement.style.setProperty("--alert-h", b.offsetHeight + "px"); };
  requestAnimationFrame(setH); setTimeout(setH, 300);
  if (!AL.ro && window.ResizeObserver) { AL.ro = new ResizeObserver(setH); }
  AL.ro?.disconnect(); AL.ro?.observe(bar);
}

function showTakeover(a, past) {
  $(".alert-takeover")?.remove();
  const lv = ALERT_LEVELS[a.level] ? a.level : "critical";
  const fest = lv === "festive";
  const el = document.createElement("div");
  el.className = `alert-takeover lv-${lv}`;
  el.dataset.alertId = a.id;
  el.innerHTML = `<div class="tk-card" role="alertdialog" aria-modal="true" aria-labelledby="tk-title">
      <div class="alert-stripes" aria-hidden="true"></div>
      <span class="tk-siren" aria-hidden="true"><span class="siren-ring"></span><span class="siren-ring r2"></span><span class="siren-ring r3"></span>${fest ? MSGR_ICONS.party : MSGR_ICONS.alert}</span>
      <span class="tk-tag">${esc(ALERT_LEVELS[lv].tag)} · ${past && !alertActive(a) ? "PAST MESSAGE" : "MESSAGE TO ALL EMPLOYEES"}</span>
      <h2 id="tk-title">${esc(a.title)}</h2>
      ${a.message ? `<p>${esc(a.message)}</p>` : ""}
      <span class="tk-from">From ${esc(a.by || "an admin")}, ${esc(past ? fullDate(a.startedAt) : new Date(a.startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))}</span>
      <button type="button" class="tk-ok" data-alert-ack>${fest ? "Woohoo! 🎉" : past ? "Close" : "Got it"}</button>
    </div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("is-open"));
  setTimeout(() => $(".tk-ok", el)?.focus(), 300);
  if (fest) setTimeout(() => confettiBurst(), 250);
}
function ackTakeover() {
  const el = $(".alert-takeover"); if (!el) return;
  if (el.classList.contains("lv-festive")) confettiBurst(true);
  if (el.dataset.alertId) { try { localStorage.setItem("hra_alert_ack_" + el.dataset.alertId, "1"); } catch {} }
  el.classList.add("is-closing");
  setTimeout(() => el.remove(), 340);
  $(".alert-banner")?.classList.add("is-landing");
  setTimeout(() => $(".alert-banner")?.classList.remove("is-landing"), 1200);
}

/* ---- confetti ---- */
const PARTY_COLORS = ["#F26A26", "#FFD23F", "#3BCEAC", "#2D6BFF", "#EE4266", "#9B5DE5", "#FFFFFF"];
function confettiBits(n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const c = PARTY_COLORS[i % PARTY_COLORS.length], left = (i * 37) % 100, dur = 3 + (i % 5) * .7, delay = -((i * 0.53) % dur), round = i % 3 === 0;
    out += `<i style="left:${left}%;background:${c};animation-duration:${dur}s;animation-delay:${delay}s;${round ? "border-radius:50%;width:7px;height:7px;" : ""}"></i>`;
  }
  return out;
}
function confettiBurst(small) {
  if (reduceMotion) return;
  const cv = document.createElement("canvas");
  cv.className = "confetti-canvas";
  document.body.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const N = small ? 90 : 220, parts = [];
  const spawn = (x, y, angle, spread, speed) => {
    const a = angle + (Math.random() - .5) * spread, v = speed * (.55 + Math.random() * .6);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, h: 8 + Math.random() * 10, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
      c: PARTY_COLORS[(Math.random() * PARTY_COLORS.length) | 0], shape: Math.random() < .3 ? "circle" : "rect", wob: Math.random() * 10 });
  };
  for (let i = 0; i < N / 2; i++) spawn(0, H * .75, -Math.PI / 3, .9, 17);          // left cannon
  for (let i = 0; i < N / 2; i++) spawn(W, H * .75, -Math.PI * 2 / 3, .9, 17);      // right cannon
  if (!small) for (let i = 0; i < 70; i++) spawn(Math.random() * W, -20, Math.PI / 2, .6, 3);   // top rain
  const start = performance.now();
  let last = start;
  const frame = (now) => {
    const t = now - start, k = Math.min(3, (now - last) / 16.67);   // time-based, so it looks the same at any frame rate
    last = now;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += .32 * k; p.vx *= Math.pow(.992, k); p.vy *= Math.pow(.992, k);
      p.x += (p.vx + Math.sin((t / 200) + p.wob) * .6) * k; p.y += p.vy * k; p.r += p.vr * k;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (t - 2600) / 1200));
      if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(t / 120 + p.wob)), p.w, p.h * Math.abs(Math.cos(t / 120 + p.wob)) + 1);
      ctx.restore();
    }
    if (t < 3800) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/* ---- composer (admins) ---- */
function openAlertComposer() {
  if (!state.isAdmin) return;
  AL.draft = AL.draft || { level: "critical", minutes: 10, title: "", message: "" };
  swapModal(`<div id="alert-compose">
    <div class="modal-head">
      <span class="type-icon ac-icon">${MSGR_ICONS.alert}</span>
      <div><h2 id="modal-title">Alert all employees</h2><p>Shows a banner on everyone's screen and sends them a notification.</p></div>
    </div>
    <div id="ac-live"></div>
    <div class="ac-templates"><span>Start from:</span>${ALERT_TEMPLATES.map((t, i) => `<button type="button" class="ct-try-btn" data-ac-tpl="${i}">${esc(t.name)}</button>`).join("")}</div>
    <form class="modal-form" id="ac-form" novalidate>
      <label class="field"><span class="field-label">Headline</span><input id="ac-title" maxlength="90" required placeholder="e.g. Outlook is down worldwide. It's not your account." value="${esc(AL.draft.title)}" /></label>
      <label class="field"><span class="field-label">Message<span class="opt">optional</span></span><textarea id="ac-msg" maxlength="320" placeholder="What's happening and what people should do">${esc(AL.draft.message)}</textarea></label>
      <div class="field"><span class="field-label">Look<span class="opt">Critical also shows a full-screen alert. The others show the banner only.</span></span>
        <div class="ac-levels" role="radiogroup" aria-label="Alert style">${Object.entries(ALERT_LEVELS).map(([k, v]) => `<button type="button" role="radio" class="ac-level lv-${k}${AL.draft.level === k ? " is-on" : ""}" aria-checked="${AL.draft.level === k}" data-ac-level="${k}"><i></i>${v.label}</button>`).join("")}</div></div>
      <div class="field"><span class="field-label">Show it for</span>
        <div class="chips">${ALERT_DURATIONS.map(([m, l]) => `<button type="button" class="chip" aria-pressed="${AL.draft.minutes === m}" data-ac-min="${m}">${l}</button>`).join("")}</div></div>
      <div class="field"><span class="field-label">Preview</span><div class="ac-preview" id="ac-preview"></div></div>
      <p class="form-error" id="ac-error" role="alert"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-close>Cancel</button>
        <button type="submit" class="btn ac-send${AL.draft.level === "festive" ? " is-festive" : ""}"><span class="btn-text">${AL.draft.level === "festive" ? "Celebrate with everyone 🎉" : "Send to everyone"}</span><span class="spinner" aria-hidden="true"></span></button>
      </div>
    </form>
  </div>`);
  renderComposerLive(); renderPreview();
  setTimeout(() => $("#ac-title")?.focus(), 300);
}
function renderComposerLive() {
  const box = $("#ac-live"); if (!box) return;
  const a = AL.cur;
  box.innerHTML = alertActive(a) ? `<div class="ac-live lv-${a.level}"><span class="ac-dot"></span><span><strong>Live now:</strong> ${esc(a.title)}${a.endsAt ? `<em>Ends in <span id="compose-left">${fmtLeft(new Date(a.endsAt) - Date.now())}</span></em>` : `<em>Until turned off</em>`}</span><button type="button" class="btn-mini" data-alert-end>End now</button></div>` : "";
}
function renderPreview() {
  const d = AL.draft, el = $("#ac-preview"); if (!el) return;
  el.innerHTML = `<div class="alert-banner is-preview lv-${d.level}"><div class="alert-stripes"></div><div class="alert-shine"></div>${d.level === "festive" ? `<div class="alert-confetti">${confettiBits(16)}</div>` : ""}<div class="alert-inner">
    <span class="alert-siren"><span class="siren-ring"></span>${d.level === "festive" ? MSGR_ICONS.party : MSGR_ICONS.alert}</span><span class="alert-tag">${ALERT_LEVELS[d.level].tag}</span>
    <span class="alert-copy"><strong class="alert-title">${esc(d.title || "Your headline appears here")}</strong>${d.message ? `<span class="alert-msg">${esc(d.message)}</span>` : ""}</span>
    ${d.minutes ? `<span class="alert-side"><span class="alert-timer">${d.minutes >= 60 ? d.minutes / 60 + "h 00m" : d.minutes + ":00"}</span></span>` : ""}</div></div>`;
}
async function sendAlert(btn) {
  const d = AL.draft;
  d.title = $("#ac-title").value.trim(); d.message = $("#ac-msg").value.trim();
  if (!d.title) { $("#ac-error").textContent = "Add a headline so people know what's happening."; $("#ac-title").focus(); return; }
  const yes = await confirmDialog({ title: "Alert everyone now?", body: `Everyone signed in to the dashboard will see <strong>${esc(d.title)}</strong> right away${d.minutes ? `, for ${esc(ALERT_DURATIONS.find(([m]) => m === d.minutes)[1])}` : " until you turn it off"}.`, confirm: "Send alert", danger: false });
  if (!yes) return;
  closeOverlay($("#confirm"));
  btn.classList.add("is-loading");
  const now = new Date();
  const data = { active: true, id: Math.random().toString(36).slice(2, 10) + now.getTime().toString(36), level: d.level, title: d.title, message: d.message,
    startedAt: now.toISOString(), endsAt: d.minutes ? new Date(now.getTime() + d.minutes * 60e3).toISOString() : null, by: state.user.name, byUid: state.user.uid };
  try {
    await state.store.setBroadcast(data);
    state.store.logAlert(data).catch((e) => console.warn("Alert not saved to history", e));
    AL.draft = null;
    closeOverlay($("#modal"));
    toast("Alert sent to everyone", "var(--s-done)");
  } catch (e) {
    console.error(e); btn.classList.remove("is-loading");
    $("#ac-error").textContent = e?.code === "permission-denied" ? "Only admins can send alerts." : "The alert didn't send. Check your connection and try again.";
  }
}
async function endAlert() {
  const a = AL.cur; if (!a) return;
  const yes = await confirmDialog({ title: "End this alert?", body: `The banner <strong>${esc(a.title)}</strong> will disappear for everyone.`, confirm: "End alert", danger: true });
  if (!yes) return;
  closeOverlay($("#confirm"));
  try {
    const ended = { ...a, active: false, endedAt: new Date().toISOString(), endedBy: state.user.name };
    await state.store.setBroadcast(ended);
    state.store.logAlert({ id: a.id, active: false, endedAt: ended.endedAt, endedBy: ended.endedBy }).catch(() => {});
    toast("Alert ended", "var(--muted)");
  }
  catch (e) { console.error(e); toast("Couldn't end the alert. Try again.", "#E2632B"); }
}

/* ==========================================================================
   Helper chat: routes problems to the right person or request form, and
   answers questions about the Client Pipeline
   ========================================================================== */
const HC = CFG.helper || {};
const HP = { msgs: [], open: false, busy: false };
const STOP = new Set(["what", "whats", "is", "our", "the", "a", "an", "for", "to", "of", "how", "do", "we", "where", "can", "find", "get", "hey", "hi", "hello", "please", "need", "about", "with", "on", "in", "and", "or", "it", "there", "this", "that", "you", "your", "does", "should", "be", "are", "any", "have", "has", "help", "question", "questions", "i", "my", "me", "im", "issue", "issues", "problem", "problems", "not", "working", "doesnt", "dont", "cant", "wont", "isnt"]);
const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`´]/g, "").replace(/[^a-z0-9&\s]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w) => w.replace(/(ings|ing|ers|er|es|s)$/i, "");
const qWords = (q) => norm(q).split(" ").filter((w) => w && !STOP.has(w));
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;
const listJoin = (a) => a.length < 2 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

/* ---------- problem routing: people + request forms ---------- */
function personMatch(words, raw) {
  return PEOPLE().map((p, i) => {
    const handles = (p.handles || []).map(norm), keys = (p.keywords || []).map(norm), name = norm(p.name);
    let sc = 0;
    for (const k of keys) if (k.includes(" ") && raw.includes(k)) sc += 6;
    for (const w of words) {
      const st = stem(w);
      if (w.length > 2 && name.split(" ").includes(w)) sc += 6;
      else if (keys.some((k) => k === w || stem(k) === st) || handles.some((h) => h.split(" ").some((x) => stem(x) === st))) sc += 5;
    }
    return { p, i, s: sc };
  }).filter((x) => x.s >= 5).sort((a, b) => b.s - a.s)[0] || null;
}
function requestMatch(words, raw) {
  let best = null;
  for (const [key, t] of Object.entries(CFG.requestTypes)) {
    if (!canUseType(t)) continue;
    const keys = (t.keywords || []).map(norm), label = norm(t.label);
    let sc = 0;
    for (const k of keys) if (k.includes(" ") && raw.includes(k)) sc += 7;
    for (const w of words) { if (w.length > 2 && (keys.includes(w) || label.split(" ").includes(w))) sc += 5; }
    if (sc > (best?.sc || 0)) best = { key, t, sc };
  }
  return best && best.sc >= 5 ? best : null;
}

/* ---------- pipeline questions ---------- */
async function ensurePipeline() {
  if (!PL.started) startPipeline();
  for (let i = 0; i < 50 && !PL.clients.length; i++) await new Promise((r) => setTimeout(r, 100));
  return PL.clients.length > 0;
}
const GENERIC = new Set(["plumbing", "electric", "hvac", "air", "heating", "home", "services", "sewer", "drain", "and", "the", "builders", "roofing", "climate", "co", "inc", "llc"]);
function findEntity(qn, names, { tokens = true } = {}) {
  const padded = ` ${qn} `;
  const full = names.filter((n) => padded.includes(` ${norm(n)} `)).sort((a, b) => b.length - a.length);
  if (full.length) return { name: full[0] };
  if (!tokens) return null;
  const toks = new Set(qn.split(" "));
  const hits = names.filter((n) => norm(n).split(" ").some((t) => t.length >= 3 && !GENERIC.has(t) && toks.has(t)));
  if (hits.length === 1) return { name: hits[0] };
  if (hits.length > 1) return { ambiguous: hits, token: [...toks].find((t) => hits.every((h) => norm(h).split(" ").includes(t))) };
  return null;
}
function parsePeriod(qn) {
  const today = new Date(); const iso = isoDay;
  const mk = (s, e, label) => ({ s: iso(s), e: iso(e), label });
  if (/\btoday\b/.test(qn)) return mk(today, today, "today");
  if (/\bthis week\b/.test(qn)) { const s = new Date(today); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return mk(s, today, "this week"); }
  if (/\blast week\b/.test(qn)) { const e = new Date(today); e.setDate(e.getDate() - ((e.getDay() + 6) % 7) - 1); const s = new Date(e); s.setDate(s.getDate() - 6); return mk(s, e, "last week"); }
  if (/\bthis month\b/.test(qn)) return mk(new Date(today.getFullYear(), today.getMonth(), 1), today, "this month");
  if (/\blast month\b/.test(qn)) return mk(new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0), "last month");
  if (/\b(this year|ytd|year to date)\b/.test(qn)) return mk(new Date(today.getFullYear(), 0, 1), today, "this year");
  if (/\blast year\b/.test(qn)) return mk(new Date(today.getFullYear() - 1, 0, 1), new Date(today.getFullYear() - 1, 11, 31), "last year");
  const m = qn.match(/\b(last|past)\s+(\d{1,3})\s+(day|days|week|weeks|month|months)\b/);
  if (m) { const n = Number(m[2]) * (m[3].startsWith("week") ? 7 : m[3].startsWith("month") ? 30 : 1); const s = new Date(today); s.setDate(s.getDate() - n + 1); return mk(s, today, `the last ${m[2]} ${m[3]}`); }
  if (/\b(last|past) (quarter|3 months)\b/.test(qn)) { const s = new Date(today); s.setDate(s.getDate() - 89); return mk(s, today, "the last 90 days"); }
  return null;
}
const METRIC_WORDS = [
  ["noShows", /\bno ?shows?\b/, "no-show", "no-shows"],
  ["fell", /\bfell through|declined offers?|backed out\b/, "candidate who fell through", "candidates who fell through"],
  ["rate", /\bhire rate|conversion|success rate\b/, "", ""],
  ["hires", /\bhires?\b|\bhired\b|\bplacements?\b|\bplaced\b/, "hire", "hires"],
  ["interviews", /\binterview/, "interview", "interviews"],
  ["inProcess", /\bin process\b|\bactive\b|\bpending\b|\bopen\b|\bstill (in|going)\b/, "candidate in process", "candidates in process"],
  ["submitted", /\bsubmit|\bsubmissions?\b|\bsent\b|\bcandidates?\b/, "candidate submitted", "candidates submitted"]
];
function pipelineIntent(q) {
  const qn = norm(q);
  const rows = insightRows();
  const ams = PL.ams.filter((a) => !a.unassigned).map((a) => a.name);
  const clients = PL.clients.map((c) => c.name);
  const recruiters = [...new Set(rows.map((r) => r.recruiter))].filter((x) => x && x !== "Not recorded");
  const candidates = [...new Set(rows.map((r) => r.name))];
  const me = /\b(i|my|me|mine)\b/.test(qn) ? PL.ams.find((a) => a.isMe)?.name : null;

  const amE = findEntity(qn, ams), clE = findEntity(qn, clients), rcE = findEntity(qn, recruiters.filter((r) => !ams.includes(r))), cdE = findEntity(qn, candidates, { tokens: false });
  for (const e of [amE, rcE, clE]) if (e?.ambiguous) return { kind: "ambiguous", options: e.ambiguous, token: e.token, q };
  const am = amE?.name || (!clE && !rcE && me) || null, client = clE?.name || null, recruiter = rcE?.name || null, cand = cdE?.name || null;
  const metric = METRIC_WORDS.find(([, re]) => re.test(qn));
  const period = parsePeriod(qn);
  const pipeWords = /\b(clients?|accounts?|candidates?|hires?|hired|placements?|placed|submit\w*|interview\w*|pipeline|recruiters?|account managers?|no ?shows?|in process|status)\b/.test(qn);

  if (cand && !am && !client) return { kind: "candidate", name: cand };
  if (/\b(who|which)\b.*\b(account manager|am|manages|managing|handles)\b/.test(qn) && client) return { kind: "clientAm", client };
  if (/\b(most|best|top|leader|leading|highest|winning)\b/.test(qn) && (metric || /\bhires?\b/.test(qn))) {
    const dim = /\bclients?\b/.test(qn) ? "client" : /\baccount managers?\b|\bams?\b/.test(qn) ? "am" : "recruiter";
    return { kind: "top", dim, metric: metric?.[0] === "submitted" ? "submitted" : metric?.[0] || "hires", period, am, client };
  }
  if (/\bclients?\b|\baccounts\b/.test(qn) && (am || me) && !/\bhires?|submit|interview|candidates?\b/.test(qn)) return { kind: "amClients", am: am || me };
  if (metric && (am || client || recruiter || pipeWords)) return { kind: "count", metric: metric[0], period, am, client, recruiter };
  if ((am || client) && pipeWords) return { kind: am && !client ? "amClients" : "count", am, client, metric: "submitted", period };
  if (!am && !client && !recruiter && /\b(clients|account managers)\b/.test(qn) && /\bhow many|list|which|what\b/.test(qn)) return { kind: "overview" };
  return null;
}

function countFor(rows, metric, rg) {
  const m = metricsFor(rows, rg);
  if (metric === "inProcess") return rows.filter((r) => r.status === "in_process").length;
  return m[metric] ?? m.submitted;
}
const metricNoun = (metric, n) => { const w = METRIC_WORDS.find(([k]) => k === metric); return w ? plural(n, w[2], w[3]).replace(/^\d+ /, "") : ""; };

function pipelineAnswer(it) {
  const rows = insightRows();
  const allRg = { s: rows.reduce((m, r) => (r.submitted && r.submitted < m ? r.submitted : m), isoDay(new Date())), e: isoDay(new Date()) };
  const rg = it.period || allRg;
  const when = it.period ? ` ${it.period.label}` : it.metric === "inProcess" ? " right now" : " (all time)";
  const btn = (label, attrs) => `<button type="button" class="hp-action" ${attrs}><span class="hp-doc-ico">${ICONS.pipeline || '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M9 9.5V20"/></svg>'}</span><span class="hp-doc-text"><strong>${esc(label)}</strong><em>Open in Client Pipeline</em></span><span class="hp-doc-go">${ARROW_R}</span></button>`;
  const stat = (n, label) => `<div class="hp-stat"><span class="hp-stat-num" data-count="${n}">${n}</span><span class="hp-stat-label">${esc(label)}</span></div>`;
  const brk = (pairs) => pairs.length ? `<div class="hp-break">${pairs.map(([k, v], i) => `<div style="--i:${i}"><span>${esc(k)}</span><b>${v}</b></div>`).join("")}</div>` : "";

  if (it.kind === "ambiguous") {
    return `<div class="hp-bubble-text">Which one do you mean?</div><div class="hp-chips">${it.options.map((o) => `<button type="button" class="hp-chip" data-hp-ask="${esc(it.token ? norm(it.q).replace(new RegExp(`\\b${it.token}\\b`), norm(o)) : it.q + " " + o)}">${esc(o)}</button>`).join("")}</div>`;
  }
  if (it.kind === "overview") {
    const ams = PL.ams.filter((a) => !a.unassigned);
    return `<div class="hp-bubble-text">We have <strong>${plural(PL.clients.length, "client")}</strong> across <strong>${plural(ams.length, "account manager")}</strong>.</div>${brk(ams.map((a) => [a.name, (a.clients || []).length]))}`;
  }
  if (it.kind === "amClients") {
    const a = PL.ams.find((x) => x.name === it.am);
    if (!a) return null;
    const list = a.clients || [];
    const live = list.map((n) => [n, (clientDoc(n)?.candidates || []).filter((r) => r.status === "in_process").length]);
    return `<div class="hp-bubble-text">${a.isMe ? "You have" : `<strong>${esc(a.name)}</strong> has`} <strong>${plural(list.length, "client")}</strong> right now${list.length ? `: ${esc(listJoin(list))}.` : "."}</div>
      ${stat(list.length, list.length === 1 ? "client" : "clients")}${brk(live.map(([n, k]) => [n, `${k} in process`]))}
      ${btn(`${a.isMe ? "My" : a.name.split(" ")[0] + "’s"} clients`, `data-hp-pipe="${esc(a.name)}|"`)}`;
  }
  if (it.kind === "clientAm") {
    const am = PL.ams.find((a) => (a.clients || []).some((n) => sameName(n, it.client)));
    return `<div class="hp-bubble-text"><strong>${esc(it.client)}</strong> is managed by <strong>${esc(am?.name || "no one yet")}</strong>.</div>${am ? btn(it.client, `data-hp-pipe="${esc(am.name)}|${esc(it.client)}"`) : ""}`;
  }
  if (it.kind === "candidate") {
    const r = rows.filter((x) => x.name === it.name).sort((a, b) => (b.submitted || "").localeCompare(a.submitted || ""))[0];
    if (!r) return null;
    const st = PSTATUS[r.status] || PSTATUS.in_process;
    return `<div class="hp-bubble-text"><strong>${esc(r.name)}</strong> was submitted to <strong>${esc(r.client)}</strong> for ${esc(r.role)} on ${esc(fmtDay(r.submitted))}.</div>
      <div class="hp-cand" style="--sw:#${st.fill};--bar:${st.bar}"><span class="hp-cand-st"><i></i>${esc(st.short)}</span>
        ${[["Interview", r.interview], ["Hired", r.hired], ["Recruiter", r.recruiter]].filter(([, v]) => v).map(([k, v]) => `<span><small>${k}</small>${esc(v)}</span>`).join("")}
        ${r.notes ? `<p>${esc(r.notes.split("\n")[0])}</p>` : ""}</div>
      ${btn("Open their notes", `data-hp-note="${esc(r.client)}|${esc(r.id)}"`)}`;
  }
  if (it.kind === "top") {
    const list = computeBoard(rows, rg, it.dim).map((e) => ({ name: e.name, v: it.metric === "rate" ? e.rate : it.metric === "inProcess" ? null : e[it.metric] })).filter((e) => e.v != null && e.v > 0).sort((a, b) => b.v - a.v);
    if (!list.length) return `<div class="hp-bubble-text">No ${esc(metricNoun(it.metric, 2) || "results")}${esc(when)} yet.</div>`;
    const fmtV = (v) => it.metric === "rate" ? Math.round(v * 100) + "%" : v;
    const who = it.dim === "client" ? "client" : it.dim === "am" ? "account manager" : "recruiter";
    return `<div class="hp-bubble-text">🏆 <strong>${esc(list[0].name)}</strong> is the top ${who} for ${esc(it.metric === "rate" ? "hire rate" : metricNoun(it.metric, 2))}${esc(when)}, with <strong>${fmtV(list[0].v)}</strong>.</div>${brk(list.slice(0, 5).map((e, i) => [`${i + 1}. ${e.name}`, fmtV(e.v)]))}`;
  }
  if (it.kind === "count") {
    let pool = rows, subject = "Across all clients, there", btnHtml = "";
    if (it.client) { pool = rows.filter((r) => sameName(r.client, it.client)); subject = `<strong>${esc(it.client)}</strong>`; const am = PL.ams.find((a) => (a.clients || []).some((n) => sameName(n, it.client))); if (am) btnHtml = btn(it.client, `data-hp-pipe="${esc(am.name)}|${esc(it.client)}"`); }
    else if (it.am) { pool = rows.filter((r) => r.am === it.am); subject = `<strong>${esc(it.am)}</strong>’s clients`; btnHtml = btn(`${it.am.split(" ")[0]}’s clients`, `data-hp-pipe="${esc(it.am)}|"`); }
    if (it.recruiter) { pool = pool.filter((r) => r.recruiter === it.recruiter); subject = it.client || it.am ? `${subject}, recruiter <strong>${esc(it.recruiter)}</strong>,` : `<strong>${esc(it.recruiter)}</strong>`; }
    if (it.metric === "rate") {
      const m = metricsFor(pool, rg);
      return `<div class="hp-bubble-text">${subject} ${m.submitted ? `hired <strong>${Math.round((m.rate || 0) * 100)}%</strong> of submitted candidates` : "had no submitted candidates"}${esc(when)}.</div>${stat(Math.round((m.rate || 0) * 100), "% hire rate")}${btnHtml}`;
    }
    const n = countFor(pool, it.metric, rg);
    const noun = metricNoun(it.metric, n);
    const verbSubject = subject.startsWith("Across") ? `${subject} ${n === 1 ? "was" : "were"} <strong>${n} ${esc(noun)}</strong>` : `${subject} ${it.metric === "inProcess" ? "ha" + (subject.includes("’s clients") ? "ve" : "s") : "had"} <strong>${n} ${esc(noun)}</strong>`;
    const by = it.client ? "recruiter" : it.am || !it.recruiter ? "client" : "client";
    const groups = new Map();
    const inR = (d) => d && d >= rg.s && d <= rg.e;
    pool.forEach((r) => {
      const ok = it.metric === "inProcess" ? r.status === "in_process" : it.metric === "hires" ? r.status === "hired" && inR(r.hiredAt || r.submitted) : it.metric === "interviews" ? inR(r.interviewAt || (isY(r) ? r.submitted : "")) : it.metric === "noShows" ? r.status === "no_show" && inR(r.interviewAt || r.submitted) : it.metric === "fell" ? r.status === "fell_through" && inR(r.hiredAt || r.submitted) : inR(r.submitted);
      if (ok) groups.set(r[by], (groups.get(r[by]) || 0) + 1);
    });
    const pairs = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `<div class="hp-bubble-text">${verbSubject}${esc(when)}.</div>${stat(n, `${noun}${when}`)}${pairs.length > 1 ? brk(pairs) : ""}${btnHtml}`;
  }
  return null;
}

/* ---------- answering ---------- */
async function answerFor(q) {
  const raw = norm(q), words = qWords(q);
  // Client Pipeline questions
  const looksPipeline = /\b(clients?|candidates?|hires?|hired|placements?|placed|submit\w*|interview\w*|pipeline|no ?shows?|in process|status of|account manager for|who manages|top recruiter|most hires|hire rate)\b/.test(raw);
  if (looksPipeline || PL.clients.length) {
    if (looksPipeline) await ensurePipeline();
    if (PL.clients.length) {
      const it = pipelineIntent(q);
      if (it) { const html = pipelineAnswer(it); if (html) return html; }
    }
  }
  // Problems → person and/or request form
  const person = personMatch(words, raw), req = requestMatch(words, raw);
  const out = [];
  if (person && (!req || person.s >= req.sc)) out.push(personAnswer(person.p, person.i));
  if (req) out.push(`<div class="hp-bubble-text">${out.length ? "Or send a request:" : "You can send a request for that:"}</div>
      <button type="button" class="hp-action" data-hp-request="${esc(req.key)}"><span class="hp-doc-ico">${ICONS[req.t.icon] || ICONS.spark}</span><span class="hp-doc-text"><strong>${esc(req.t.label)}</strong><small>${esc(req.t.blurb)}</small><em>Open the request form</em></span><span class="hp-doc-go">${ARROW_R}</span></button>`);
  if (person && req && person.s < req.sc) out.push(personAnswer(person.p, person.i, true));
  if (out.length) return out.join("");
  return `<div class="hp-bubble-text">I'm not sure about that one. I can help you <strong>find who to contact</strong>, <strong>pick the right request</strong>, or <strong>answer questions about the client pipeline</strong>. Try something like “my Outlook login isn't working” or “how many hires did we have this month?”</div>
    <div class="hp-chips"><button type="button" class="hp-chip" data-hp-contacts>See Who to contact</button><button type="button" class="hp-chip" data-hp-tool="requests">Browse requests</button></div>`;
}

function personAnswer(p, i, secondary) {
  const [c1, c2] = CT_COLORS[p.color] || CT_COLORS.navy;
  const acts = (p.how || []).map((h) => {
    if (h.type === "request") return `<button type="button" class="hp-mini" data-hp-request="general">${esc(h.label || "Send a request")}</button>`;
    if (h.type === "link") return `<a class="hp-mini" href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.label || "Open")} ↗</a>`;
    if (h.type === "phone") return `<a class="hp-mini" href="${esc(telHref(h.value))}">Call ${esc(h.value)}</a>`;
    if (h.type === "email") return `<a class="hp-mini hp-mini-ghost" href="mailto:${esc(h.value)}">Email</a>`;
    return "";
  }).join("");
  return `<div class="hp-bubble-text">${secondary ? "You can also reach" : "For that, reach out to"} <strong>${esc(p.name)}</strong>.</div>
    <div class="hp-person" style="--c1:${c1};--c2:${c2}">
      <div class="hp-person-top"><span class="hp-person-av">${esc(initials(p.name))}</span><span class="hp-doc-text"><strong>${esc(p.name)}</strong><small>${esc(p.summary || "")}</small></span></div>
      <div class="hp-person-acts">${acts}<button type="button" class="hp-mini hp-mini-ghost" data-hp-person="${i}">Details</button></div>
    </div>`;
}

function hpMsgHTML(m) {
  if (m.from === "me") return `<div class="hp-msg hp-me"><div class="hp-bubble-text">${esc(m.text)}</div></div>`;
  if (m.typing) return `<div class="hp-msg hp-bot"><div class="hp-bubble-text hp-typing"><i></i><i></i><i></i></div></div>`;
  return `<div class="hp-msg hp-bot">${m.html}</div>`;
}
function renderHelper() {
  const box = $("#hp-msgs"); if (!box) return;
  box.innerHTML = `<div class="hp-msg hp-bot"><div class="hp-bubble-text">${esc(HC.greeting || "Hi! What do you need?")}</div></div>` + HP.msgs.map(hpMsgHTML).join("");
  box.scrollTop = box.scrollHeight;
}
async function askHelper(q) {
  q = String(q || "").trim(); if (!q || HP.busy) return;
  HP.busy = true;
  HP.msgs.push({ from: "me", text: q }, { from: "bot", typing: true });
  renderHelper();
  const started = Date.now();
  let html;
  try { html = await answerFor(q); } catch (e) { console.error(e); html = `<div class="hp-bubble-text">Something went wrong on my side. Please try asking again.</div>`; }
  const wait = Math.max(0, (reduceMotion ? 0 : 600) - (Date.now() - started));
  await new Promise((r) => setTimeout(r, wait));
  HP.msgs.pop();
  HP.msgs.push({ from: "bot", html });
  HP.busy = false;
  renderHelper();
  $$("#hp-msgs .hp-msg:last-child .hp-stat-num").forEach((el) => { const to = Number(el.dataset.count); if (isFinite(to) && !reduceMotion) { el.dataset.fmt = "int"; countUp(el); } });
  try { sessionStorage.setItem("hra_helper_" + (state.user?.uid || ""), JSON.stringify(HP.msgs.slice(-30))); } catch {}
}
function toggleHelper(force) {
  HP.open = force ?? !HP.open;
  const panel = $("#hp-panel"), bubble = $("#hp-bubble");
  bubble.setAttribute("aria-expanded", String(HP.open));
  bubble.classList.toggle("is-open", HP.open);
  if (HP.open) {
    panel.hidden = false; requestAnimationFrame(() => panel.classList.add("is-open"));
    renderHelper();
    try { localStorage.setItem("hra_helper_seen", "1"); } catch {}
    bubble.classList.remove("is-new");
    if (matchMedia("(pointer: fine)").matches) setTimeout(() => $("#hp-q")?.focus(), 250);
  } else {
    panel.classList.remove("is-open"); setTimeout(() => { if (!HP.open) panel.hidden = true; }, 300);
  }
}
function startHelper() {
  const h = $("#helper"); if (!h) return;
  h.hidden = toolAccess("helper") !== "on";
  try { HP.msgs = JSON.parse(sessionStorage.getItem("hra_helper_" + state.user.uid)) || []; } catch { HP.msgs = []; }
  let seen = false; try { seen = Boolean(localStorage.getItem("hra_helper_seen")); } catch {}
  $("#hp-bubble").classList.toggle("is-new", !seen);
  $("#hp-title").textContent = HC.name || "HRA Helper";
}
function stopHelper() { HP.open = false; HP.msgs = []; const h = $("#helper"); if (h) { h.hidden = true; $("#hp-panel").hidden = true; $("#hp-panel").classList.remove("is-open"); } }

/* ==========================================================================
   Training: course catalog, step-by-step player, team progress for managers
   ========================================================================== */
const TR = window.HRA_TRAINING || { courses: [], categories: [], links: {}, trainers: [] };
const TRS = { team: { on: false, loaded: false, progress: [], notes: [], unsub: null }, openQ: [], unsubQ: null, knownQ: null, priv: {}, unsubPriv: null, panelTab: "questions", started: false, unsub: null, progress: [], notes: [], view: "home", course: null, idx: 0, dir: "fwd", local: {}, knownNotes: null, teamCourse: null, askOpen: false, panel: false };
const isTrainerMe = () => Boolean(state.user) && (state.isAdmin || (TR.trainers || []).map(lower).includes(state.user.email));
const svgI = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const TR_ICONS = {
  rocket: svgI('<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c1-4 4.5-8 12-9-1 7.5-5 11-9 12z"/><circle cx="14.5" cy="9.5" r="1.6"/>'),
  book: svgI('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>'),
  search: svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>'),
  clock: svgI('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  layers: svgI('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
  cap: svgI('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'),
  video: svgI('<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3z"/>'),
  grid: svgI('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
  mail: svgI('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>'),
  home: svgI('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  folder: svgI('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  tool: svgI('<path d="M14.5 6.5a4 4 0 0 0 5 5L13 18l-3 3-4-4 3-3 6.5-6.5a4 4 0 0 0-1-1z"/>'),
  play: svgI('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>'),
  coffee: svgI('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>'),
  hands: svgI('<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3 15.5a1.6 1.6 0 0 1 2.5-2L7 15"/>'),
  chart: svgI('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  award: svgI('<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>'),
  flag: svgI('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  check: svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18),
  lock: svgI('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 16),
  chat: svgI('<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/>', 18),
  ext: svgI('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>', 16),
  back: svgI('<path d="M15 6l-6 6 6 6"/>', 18),
  next: svgI('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
  monitor: svgI('<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4"/>'),
  key: svgI('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>')
};
const trColor = (c) => CT_COLORS[c] || CT_COLORS.navy;
const linkUrl = (key) => (TR.links || {})[key] || "";
const courseById = (id) => (TR.courses || []).find((c) => c.id === id && !c.hidden);
const visibleCourses = () => (TR.courses || []).filter((c) => !c.hidden && !(c.draft && sjHidden(c.draft)));   // drafts: only the Super J admin until shown
/* Who sees which course. Admins pick in "Assign courses"; saved in training_assign/main.
   Without a saved choice, a course is only for assigned people (nobody yet), unless training.js says assign: "everyone". */
const TRA = { data: null, unsub: null, known: null };
const isGuide = (c) => c?.kind === "guide";
function assignFor(c) {
  if (isGuide(c)) return { mode: "everyone", emails: [] };   // setup guides are for everyone, always
  const r = TRA.data?.courses?.[c.id];
  if (r && (r.mode === "everyone" || r.mode === "selected")) return { mode: r.mode, emails: (r.emails || []).map(lower) };
  return { mode: c.assign === "everyone" ? "everyone" : "selected", emails: [] };
}
const assignedTo = (c, email) => { const a = assignFor(c); return a.mode === "everyone" || a.emails.includes(lower(email || "")); };
const assignedToMe = (c) => Boolean(state.user) && assignedTo(c, state.user.email);
// What this person sees in Training. Admins see every course (to preview and assign), with a tag on the ones not assigned to them.
const myCourses = () => visibleCourses().filter((c) => state.isAdmin || assignedToMe(c));
const myCourseById = (id) => myCourses().find((c) => c.id === id);
function startAssignWatch() {
  if (TRA.unsub || !state.user) return;
  TRA.unsub = state.store.watchAssign((d) => {
    if (d?.error) { if (!TRA.data) TRA.data = {}; return; }
    TRA.data = d || {};
    const mine = new Set(visibleCourses().filter(assignedToMe).map((c) => c.id));
    if (TRA.known) for (const id of mine) if (!TRA.known.has(id)) { const c = courseById(id); if (c && !c.soon) notify({ kind: "info", title: "New course for you", body: c.title, action: () => { setTool("training"); openCourse(id); } }); }
    TRA.known = mine;
    if (currentTool === "training") {
      if (TRS.view === "player" && TRS.course && !myCourseById(TRS.course.id)) { TRS.view = "home"; TRS.course = null; toast("That course is no longer assigned to you"); }
      if (TRS.view !== "player") renderTraining();
    }
    if ($("#ta-root")) renderAssign();
  });
}
function stopAssignWatch() { TRA.unsub?.(); TRA.unsub = null; TRA.data = null; TRA.known = null; }
function courseSteps(c) {
  const out = [];
  (c?.modules || []).forEach((m, mi) => (m.steps || []).forEach((st, si) => { if (c.kind === "guide" && st.type === "quiz") return; out.push({ ...st, moduleId: m.id, moduleTitle: m.title, mi, si }); }));
  return out;
}
function progDoc(uid) { return TRS.progress.find((p) => p.uid === uid) || TRS.team.progress.find((p) => p.uid === uid) || null; }
function progFor(uid, cid) { return progDoc(uid)?.courses?.[cid] || {}; }
function pctFor(c, p) {
  const steps = courseSteps(c); if (!steps.length) return 0;
  if (p.completedAt) return 100;
  const done = steps.filter((s) => p.done?.[s.id]).length;
  return Math.round(done / steps.length * 100);
}
function ring(pct, size = 54, stroke = 5, color = "var(--orange)") {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg class="tr-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(0,55,127,.1)" stroke-width="${stroke}"/>
    <circle class="tr-ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="--c:${c}"/>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" class="tr-ring-t">${pct}%</text></svg>`;
}

const myNote = (cid, sid) => TRS.priv?.notes?.[cid]?.[sid]?.text || "";
const noteCount = (cid) => Object.values(TRS.priv?.notes?.[cid] || {}).filter((n) => n?.text).length;
let noteTimer = null;
function queueNoteSave(cid, sid, text) {
  TRS.priv.notes = TRS.priv.notes || {}; TRS.priv.notes[cid] = TRS.priv.notes[cid] || {};
  if (text) TRS.priv.notes[cid][sid] = { text, at: new Date().toISOString() }; else delete TRS.priv.notes[cid][sid];
  const st = $(".tp-mynote-status"); if (st) { st.textContent = "Saving…"; st.classList.remove("is-saved"); }
  clearTimeout(noteTimer);
  noteTimer = setTimeout(async () => {
    try { await state.store.savePrivateNote(state.user.uid, cid, sid, text.trim()); const s2 = $(".tp-mynote-status"); if (s2) { s2.textContent = "Saved"; s2.classList.add("is-saved"); } refreshNoteMarks(); }
    catch (e) { trDbError(e, "note"); const s2 = $(".tp-mynote-status"); if (s2) s2.textContent = "Not saved"; }
  }, 650);
}
function refreshNoteMarks() {
  const c = TRS.course; if (!c) return;
  $$(".tp-ol-step").forEach((b) => { const sid = b.dataset.sid; b.classList.toggle("has-note", Boolean(sid && myNote(c.id, sid))); });
  const n = noteCount(c.id); const t = $(".tp-dl-notes"); if (t) t.textContent = n ? `${n} note${n === 1 ? "" : "s"}` : "";
}

let trBlockedShown = false;
function trDbError(e, what) {
  console.error("Training " + (what || "") + " failed:", e);
  const blocked = e?.code === "permission-denied" || /permission|insufficient/i.test(String(e?.message || ""));
  if (blocked) {
    if (trBlockedShown) return; trBlockedShown = true;
    toast(state.isAdmin ? "Firebase blocked Training. Re-publish the latest firestore.rules (it must include training_progress)." : "Training can't save yet. Ask an admin to update the Firebase rules.", "#E2632B");
    const root = $("#training-root");
    if (root && state.isAdmin && !$(".tr-blocked")) root.insertAdjacentHTML("afterbegin", `<div class="tr-blocked">${MSGR_ICONS.alert}<div><strong>Training can't save: Firebase is blocking it.</strong><span>In Firebase → Firestore → Rules, paste the latest <code>firestore.rules</code> (it starts with “RULES VERSION: 2026-11-16”) and click Publish. Then reload this page.</span></div></div>`);
  } else toast("Your progress couldn't be saved. Check your internet connection and try again.", "#E2632B");
}

/* ---------- data ---------- */
function startTraining() {
  startAssignWatch();
  if (TRS.started) return;
  TRS.started = true;
  TRS.unsub = state.store.watchTraining(state.user.uid, false, onTrainingData);
  if (isTrainerMe()) TRS.unsubQ = state.store.watchOpenQuestions(onOpenQuestions);
  TRS.unsubPriv = state.store.watchPrivate(state.user.uid, (d) => {
    TRS.priv = d || {};
    if (currentTool === "training" && TRS.view === "player") { refreshNoteMarks(); if (TRS.panel && TRS.panelTab === "notes") renderQuestionsPanel(); }
  });
}
function stopTraining() {
  stopAssignWatch();
  TRS.unsub?.(); TRS.unsubPriv?.(); TRS.unsubQ?.(); stopTeamWatch(); Object.assign(TRS, { openQ: [], unsubQ: null, knownQ: null, priv: {}, unsubPriv: null, started: false, unsub: null, progress: [], notes: [], view: "home", course: null, idx: 0, local: {}, knownNotes: null, askOpen: false, panel: false });
  const r = $("#training-root"); if (r) r.innerHTML = "";
}
function onTrainingData(progress, notes) {
  const prevKnown = TRS.knownNotes;
  TRS.progress = progress || [];
  TRS.notes = (notes || []).sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""));
  const known = new Map(TRS.notes.map((n) => [n.id, (n.replies || []).length]));
  if (prevKnown) {
    for (const n of TRS.notes) {
      const before = prevKnown.get(n.id);
      const last = (n.replies || []).slice(-1)[0];
      if (before === undefined) {
        if (n.from === "manager" && n.traineeUid === state.user.uid) notify({ kind: "info", title: `Note from ${n.byName || "your manager"}`, body: n.text, action: () => openTrainingQuestions() });
      } else if ((n.replies || []).length > before && last && last.byUid !== state.user.uid) {
        if (n.traineeUid === state.user.uid) notify({ kind: "done", title: "Your training question was answered", body: `${last.by}: ${last.text}`, action: () => openTrainingQuestions() });
      }
    }
  }
  TRS.knownNotes = known;
  updateTrainingBadge();
  if (currentTool === "training" && TRS.view !== "player") renderTraining();
  if (currentTool === "training" && TRS.view === "player" && TRS.panel) renderQuestionsPanel();
}
// Team data streams only while a manager is on the Team progress tab.
function startTeamWatch() {
  if (TRS.team.on || !isTrainerMe()) return;
  TRS.team.on = true; TRS.team.loaded = false;
  TRS.team.unsub = state.store.watchTraining(state.user.uid, true, (progress, notes) => {
    TRS.team.progress = progress || [];
    TRS.team.notes = (notes || []).sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""));
    TRS.team.loaded = true;
    if (currentTool === "training" && TRS.view === "team") renderTeam();
    if (!$("#tr-drawer")?.hidden && TRS.drawerUid) renderTraineeDrawer(TRS.drawerUid);
  });
}
function stopTeamWatch() {
  TRS.team.unsub?.();
  Object.assign(TRS.team, { on: false, loaded: false, progress: [], notes: [], unsub: null });
}
function onOpenQuestions(list) {
  const prev = TRS.knownQ;
  TRS.openQ = (list || []).filter((n) => n.from === "trainee" && n.traineeUid !== state.user.uid);
  if (prev) for (const n of TRS.openQ) {
    const before = prev.get(n.id), last = (n.replies || []).slice(-1)[0];
    const go = () => { setTool("training"); TRS.view = "team"; renderTraining(); };
    if (before === undefined) notify({ kind: "ticket", title: "Training question", body: `${n.traineeName}: ${n.text}`, action: go });
    else if ((n.replies || []).length > before && last && last.byUid !== state.user.uid) notify({ kind: "ticket", title: "Training reply", body: `${n.traineeName}: ${last.text}`, action: go });
  }
  TRS.knownQ = new Map(TRS.openQ.map((n) => [n.id, (n.replies || []).length]));
  updateTrainingBadge();
  if (currentTool === "training" && TRS.view === "home") renderTraining();
}
function updateTrainingBadge() {
  const open = isTrainerMe() ? TRS.openQ.length : 0, txt = open > 9 ? "9+" : String(open);
  const item = $('#rail [data-tool="am"]');
  if (item) { let b = $(".rail-badge", item); if (!b) { b = document.createElement("span"); b.className = "rail-badge"; $(".rail-icon", item).appendChild(b); } b.textContent = txt; b.hidden = !open; }
  const hb = $('[data-hub-badge="training"]'); if (hb) { hb.textContent = txt; hb.hidden = !open; }
}
function saveStep(c, patch) {
  const uid = state.user.uid, now = new Date().toISOString();
  const cur = progFor(uid, c.id);
  const course = { lastAt: now, ...patch };
  if (!cur.startedAt) course.startedAt = now;
  const data = { uid, name: state.user.name, email: state.user.email, lastAt: now, courses: { [c.id]: course } };
  // optimistic local update
  let doc = progDoc(uid);
  if (!doc) { doc = { uid, name: state.user.name, email: state.user.email, courses: {} }; TRS.progress.push(doc); }
  doc.courses = doc.courses || {};
  doc.courses[c.id] = { ...(doc.courses[c.id] || {}), ...course, done: { ...(doc.courses[c.id]?.done || {}), ...(course.done || {}) }, quiz: { ...(doc.courses[c.id]?.quiz || {}), ...(course.quiz || {}) }, watched: { ...(doc.courses[c.id]?.watched || {}), ...(course.watched || {}) } };
  doc.lastAt = now;
  state.store.saveProgress(uid, data).catch((e) => trDbError(e, "save"));
}

/* ---------- home (catalog) ---------- */
function renderTraining() {
  const root = $("#training-root"); if (!root || currentTool !== "training") return;
  root.classList.remove("is-home");
  if (TRS.view !== "player") document.body.classList.remove("in-course");
  startTraining();
  if (TRS.view === "team" && isTrainerMe()) { startTeamWatch(); return renderTeam(); }
  stopTeamWatch();
  if (TRS.view === "player" && TRS.course) return renderPlayer(true);
  TRS.view = "home";
  const avail = myCourses().filter((c) => !c.soon && c.modules && assignedToMe(c) && !isGuide(c));
  const mine = avail.map((c) => ({ c, p: progFor(state.user.uid, c.id) }));
  const resume = mine.filter((x) => x.p.startedAt && !x.p.completedAt).sort((a, b) => (b.p.lastAt || "").localeCompare(a.p.lastAt || ""))[0] || mine.find((x) => !x.p.startedAt) || mine[0] || null;
  const overall = mine.length ? Math.round(mine.reduce((t, x) => t + pctFor(x.c, x.p), 0) / mine.length) : 0;
  const doneCount = mine.filter((x) => x.p.completedAt).length;
  const openQ = TRS.openQ.length;
  root.innerHTML = `
    <div class="tr-hero">
      <div><h1 class="hero-title">Training</h1><p class="hero-sub">Go at your own pace. Your progress saves automatically.</p></div>
      <div class="tr-hero-side">
        ${state.isAdmin ? `<button type="button" class="tr-assign-btn" data-ta-open>${svgI('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>', 17)}Assign courses</button>` : ""}
        ${isTrainerMe() ? `<div class="seg tr-seg"><button class="seg-btn is-active" data-tr-view="home">My training</button><button class="seg-btn" data-tr-view="team">Team progress${openQ ? `<span class="tab-count">${openQ}</span>` : ""}</button><span class="seg-indicator"></span></div>` : ""}
      </div>
    </div>
    ${resume ? continueCard(resume.c, resume.p) : ""}
    ${TRS.notes.some((n) => n.traineeUid === state.user.uid) ? `<button type="button" class="tr-myq" data-tr-questions>${TR_ICONS.chat}My questions and notes<span>${TRS.notes.filter((n) => n.traineeUid === state.user.uid).length}</span></button>` : ""}
    ${(() => {
      const courses = myCourses().filter((c) => !isGuide(c));
      const guides = visibleCourses().filter((c) => isGuide(c));
      const cats = (TR.categories || []).map((cat) => ({ cat, list: courses.filter((c) => c.category === cat.id) })).filter((x) => x.list.length);
      const total = cats.reduce((t, x) => t + x.list.length, 0);
      const setupCat = (TR.categories || []).find((x) => x.id === "setup") || { label: "Account setup" };
      const guideHtml = guides.length ? `<section class="tr-cat is-setup"><div class="tr-cat-head"><span class="tr-cat-ico">${TR_ICONS.key}</span><div><h2>${esc(setupCat.label)}</h2><p>${esc(setupCat.sub || "Step-by-step guides to set up your accounts and apps.")}</p></div></div><div class="tr-grid is-tiles">${guides.map((c, i) => courseCard(c, i)).join("")}</div></section>` : "";
      let courseHtml = "";
      if (!total) courseHtml = `<div class="tr-none">${TR_ICONS.cap}<strong>No courses assigned yet</strong><span>When your manager assigns you a course, it will show up here.</span></div>`;
      else if (total > 1 || state.isAdmin) courseHtml = cats.map(({ cat, list }) => `<section class="tr-cat"><div class="tr-cat-head"><div><h2>${cats.length > 1 ? esc(cat.label) : "Courses"}</h2></div></div><div class="tr-grid">${list.map((c, i) => courseCard(c, i)).join("")}</div></section>`).join("");
      return courseHtml + guideHtml;
    })()}`;
  root.classList.add("is-home");
  requestAnimationFrame(() => $$(".tr-seg").forEach(moveIndicator));
}
function continueCard(c, p) {
  const steps = courseSteps(c), pct = pctFor(c, p);
  const next = steps[Math.min(p.current || 0, steps.length - 1)];
  const [c1, c2] = trColor(c.color);
  return `<button type="button" class="tr-continue" data-tr-open="${esc(c.id)}" style="--c1:${c1};--c2:${c2}">
    <span class="tr-continue-glow" aria-hidden="true"></span>
    <span class="tr-continue-ico">${TR_ICONS[c.icon] || TR_ICONS.book}</span>
    <span class="tr-continue-text"><small>${p.completedAt ? "Completed ✓" : p.startedAt ? "Pick up where you left off" : "Start here"}</small><strong>${esc(c.title)}</strong><span>${p.completedAt ? "Review it anytime" : p.startedAt ? `Next: ${esc(next?.title || "")}` : `${steps.length} short steps, about ${c.minutes || 15} minutes`}</span>
      <span class="tr-bar"><span style="--w:${pct}%"></span></span></span>
    <span class="tr-continue-go">${p.completedAt ? "Review" : p.startedAt ? "Continue" : "Start"} ${TR_ICONS.next}</span>
  </button>`;
}
function courseCard(c, i) {
  const [c1, c2] = trColor(c.color);
  const p = progFor(state.user.uid, c.id), pct = c.soon ? 0 : pctFor(c, p);
  const steps = c.soon ? 0 : courseSteps(c).length;
  const label = c.soon ? "Coming soon" : p.completedAt ? "Review" : p.startedAt ? "Continue" : "Start";
  return `<button type="button" class="tr-card${c.soon ? " is-soon" : ""}${p.completedAt ? " is-done" : ""}" ${c.soon ? 'data-tr-soon' : `data-tr-open="${esc(c.id)}"`} style="--c1:${c1};--c2:${c2};--i:${i}">
    <span class="tr-card-top"><span class="tr-card-ico">${TR_ICONS[c.icon] || TR_ICONS.book}</span>${c.soon ? `<span class="tr-soon">${TR_ICONS.lock}Coming soon</span>` : ring(pct, 46, 4, c1)}</span>
    <strong class="tr-card-title">${esc(c.title)}</strong>
    <span class="tr-card-sum">${esc(c.summary || "")}</span>
    <span class="tr-card-meta">${c.soon ? "" : `<span>${steps} steps</span><span>~${c.minutes || 15} min</span>`}${p.completedAt ? `<span class="tr-done-tag">${TR_ICONS.check}Completed</span>` : ""}${isGuide(c) ? `<span class="tr-aud is-guide">${TR_ICONS.key}Setup guide · everyone</span>` : state.isAdmin ? `<span class="tr-aud${assignedToMe(c) ? "" : " is-preview"}">${svgI('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/>', 13)}${esc(audienceText(c))}${assignedToMe(c) ? "" : " · you're previewing"}</span>` : ""}</span>
    ${c.soon ? "" : `<span class="tr-card-go">${label} ${TR_ICONS.next}</span>`}
  </button>`;
}

/* ---------- player ---------- */
function openCourse(id, fromStart) {
  const c = myCourseById(id); if (!c || c.soon) return;
  const p = progFor(state.user.uid, id), steps = courseSteps(c);
  TRS.course = c; TRS.view = "player"; TRS.local = {}; TRS.askOpen = false; TRS.panel = false;
  TRS.idx = fromStart || p.completedAt ? 0 : Math.min(p.current || 0, steps.length - 1);
  TRS.dir = "fwd";
  if (!p.startedAt) saveStep(c, { current: TRS.idx });
  renderPlayer();
  window.scrollTo({ top: 0 });
}
function watchedSet(st) {
  const saved = progFor(state.user.uid, TRS.course?.id).watched?.[st.id] || [];
  return new Set([...saved, ...((TRS.local[st.id] || {}).watched || [])]);
}
// "7.51" = a video length (7:51). A whole number = minutes ("87" → "1 h 27 min").
const fmtMin = (m) => { if (m == null) return ""; const v = String(m); if (v.includes(".")) { const [a, b] = v.split("."); return `${a}:${b.padEnd(2, "0").slice(0, 2)}`; } const n = Number(v); return n >= 60 ? `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ""}` : `${n} min`; };
function stepDone(c, st) { return Boolean(progFor(state.user.uid, c.id).done?.[st.id]); }
function canContinue(st) {
  const L = TRS.local[st.id] || {};
  if (stepDone(TRS.course, st) && st.type !== "complete") return true;
  if (st.type === "action") return Boolean(L.confirmed);
  if (st.type === "quiz") return Boolean(L.correct);
  if (st.type === "values") return (L.revealed || []).length >= (st.items || []).length;
  if (st.type === "steps") return (L.shown || 1) >= (st.items || []).length;
  if (st.type === "resources") return st.optional || watchedSet(st).size >= (st.items || []).length;
  return true;
}
function renderPlayer(keepAnim) {
  const root = $("#training-root"); const c = TRS.course; if (!root || !c) return;
  root.classList.remove("is-home");
  document.body.classList.add("in-course");
  const steps = courseSteps(c), st = steps[TRS.idx], p = progFor(state.user.uid, c.id);
  const [c1, c2] = trColor(c.color);
  const pct = Math.round(TRS.idx / Math.max(1, steps.length - 1) * 100);
  const myQ = TRS.notes.filter((n) => n.traineeUid === state.user.uid && n.courseId === c.id).length;
  const note = st.type === "complete" ? "" : myNote(c.id, st.id);
  const noteOpen = TRS.noteOpen || Boolean(note);
  root.innerHTML = `
    <div class="tp tp-simple" style="--c1:${c1};--c2:${c2}">
      <header class="tp-top">
        <button type="button" class="tp-exit" data-tr-exit aria-label="Back to all courses">${TR_ICONS.back}<span>Courses</span></button>
        <div class="tp-title"><strong>${esc(c.title)}</strong><small>Step ${TRS.idx + 1} of ${steps.length} · ${esc(st.moduleTitle)}</small></div>
        <div class="tp-more-wrap">
          <button type="button" class="tp-more" data-tr-more aria-label="More options" aria-expanded="${Boolean(TRS.moreOpen)}">${svgI('<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>', 20)}${myQ ? `<i>${myQ}</i>` : ""}</button>
          <div class="tp-menu" ${TRS.moreOpen ? "" : "hidden"}>
            <button type="button" data-tr-open-panel="outline">${svgI('<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>', 17)}${isGuide(c) ? "Guide outline" : "Course outline"}</button>
            <button type="button" data-tr-open-panel="notes">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', 17)}My notes</button>
            <button type="button" data-tr-open-panel="questions">${TR_ICONS.chat}My questions${myQ ? `<em>${myQ}</em>` : ""}</button>
            ${c.pdf ? `<a href="${esc(c.pdf)}" download="${esc(c.title)}.pdf" data-tr-pdf>${svgI('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>', 17)}Download as PDF</a>` : `<button type="button" data-tr-pptx="${esc(c.id)}">${svgI('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>', 17)}Download as PowerPoint</button>`}
          </div>
        </div>
      </header>
      <div class="tp-progress" aria-hidden="true"><span style="width:${Math.max(pct, 2)}%"></span></div>
      <main class="tp-stage">
        <article class="tp-card tp-${st.type} ${keepAnim ? "is-static" : "dir-" + TRS.dir}" data-step="${esc(st.id)}">${stepHTML(c, st)}</article>
        ${st.type === "complete" ? "" : `
        <div class="tp-tools">
          <button type="button" class="tp-tool${noteOpen ? " is-on" : ""}" data-tr-note-toggle aria-expanded="${noteOpen}">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', 16)}${note ? "My note" : "Add a note"}</button>
          <button type="button" class="tp-tool${TRS.askOpen ? " is-on" : ""}" data-tr-ask aria-expanded="${Boolean(TRS.askOpen)}">${svgI('<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/>', 16)}Ask a question</button>
        </div>
        <section class="tp-mynote${noteOpen ? " is-open" : ""}">
          <div class="tp-mynote-body"><div><small class="tp-mynote-priv">Only you can see this</small><textarea id="tr-mynote" rows="3" maxlength="3000" placeholder="Write anything that helps you remember this step.">${esc(note)}</textarea><span class="tp-mynote-status">${note ? "Saved" : ""}</span></div></div>
        </section>
        <div class="tp-askbox" ${TRS.askOpen ? "" : "hidden"}><textarea id="tr-ask-text" rows="3" maxlength="600" placeholder="Ask your manager anything about “${esc(st.title)}”"></textarea><div><button type="button" class="btn btn-ghost btn-mini" data-tr-ask-cancel>Cancel</button><button type="button" class="btn btn-primary btn-mini" data-tr-ask-send>Send question</button></div></div>`}
      </main>
      ${st.type === "complete" ? "" : `<footer class="tp-nav">
        <button type="button" class="btn btn-ghost" data-tr-prev ${TRS.idx === 0 ? "disabled" : ""}>${TR_ICONS.back}Back</button>
        <button type="button" class="btn btn-primary tp-next" data-tr-next ${canContinue(st) ? "" : "disabled"}>${TRS.idx === steps.length - 2 ? "Finish" : "Continue"}${TR_ICONS.next}</button>
      </footer>`}
    </div>
    ${TRS.panel ? `<div class="tp-panel-scrim" data-tr-panel-close></div><aside class="tp-panel" id="tp-panel"></aside>` : ""}`;
  if (TRS.panel) renderQuestionsPanel();
  if (st.type === "complete" && !keepAnim) setTimeout(() => confettiBurst(), 350);
}
function linkBtn(l, primary) {
  if (!l) return "";
  if (l.course) return `<button type="button" class="${primary ? "tp-link is-primary" : "tp-link"}" data-tr-open="${esc(l.course)}">${esc(l.label)}${TR_ICONS.next}</button>`;
  if (l.url) return `<a class="${primary ? "tp-link is-primary" : "tp-link"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}${TR_ICONS.ext}</a>`;
  const url = linkUrl(l.key) || linkUrl("teamSite");
  const fallback = !linkUrl(l.key);
  return `<a class="${primary ? "tp-link is-primary" : "tp-link"}" href="${esc(url)}" target="_blank" rel="noopener">${esc(l.label)}${TR_ICONS.ext}</a>${fallback && l.key !== "teamSite" && state.isAdmin ? `<small class="tp-fallback">Admins: this opens the Team Site until you add the direct link in training.js</small>` : ""}`;
}
function callout(co) { return co ? `<div class="tp-callout is-${co.tone || "info"}"><span>${co.tone === "warn" ? MSGR_ICONS.alert : MSGR_ICONS.info}</span><p>${esc(co.text)}</p></div>` : ""; }
function stepHTML(c, st) {
  const L = TRS.local[st.id] || (TRS.local[st.id] = {});
  const done = stepDone(c, st);
  const head = `<div class="tp-head"><span class="tp-kicker">${esc(st.moduleTitle)}</span><h2>${esc(st.title)}</h2>${st.text ? `<p class="tp-text">${esc(st.text)}</p>` : ""}</div>`;
  const vis = st.visual ? `<div class="tp-visual">${trVisual(st.visual)}</div>` : "";
  const bullets = st.bullets ? `<ul class="tp-bullets">${st.bullets.map((b, i) => `<li style="--i:${i}">${esc(b)}</li>`).join("")}</ul>` : "";
  const shotList = st.images || (st.image ? [st.image] : []);
  const shots = shotList.length ? `<div class="tp-shots${shotList.length > 1 ? " is-two" : ""}">${shotList.map((im, i) => `<button type="button" class="tp-shot" data-tr-zoom="${esc(im.src)}" data-alt="${esc(im.alt || "")}" style="--i:${i}" aria-label="Enlarge screenshot: ${esc(im.alt || "")}"><img src="${esc(im.src)}" alt="${esc(im.alt || "")}" loading="lazy" decoding="async"/><span class="tp-shot-zoom">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>', 16)}</span></button>`).join("")}</div>` : "";
  const chips = st.chips ? `<div class="tp-chips">${st.chips.map((x, i) => `<span style="--i:${i}"><b>${i + 1}</b>${esc(x)}</span>`).join("")}</div>` : "";
  if (st.type === "content") return `${vis}${head}${shots}${bullets}${chips}${callout(st.callout)}${st.link ? `<div class="tp-links">${linkBtn(st.link, true)}</div>` : ""}`;
  if (st.type === "action") {
    const on = L.confirmed || done;
    return `${vis}${head}${shots}${bullets}${callout(st.callout)}
      <div class="tp-links">${st.link ? linkBtn(st.link, true) : ""}${(st.links || []).map((l) => linkBtn(l)).join("")}</div>
      <button type="button" class="tp-confirm${on ? " is-on" : ""}" data-tr-confirm aria-pressed="${on}"><span class="tp-check">${TR_ICONS.check}</span>${esc(st.confirm || "I've done this")}</button>`;
  }
  if (st.type === "quiz") {
    const answered = L.correct || done;
    return `${head}<p class="tp-q">${esc(st.question)}</p>
      <div class="tp-opts" role="radiogroup">${st.options.map((o, i) => {
        const cls = answered && i === st.answer ? " is-right" : L.wrong === i ? " is-wrong" : L.pick === i ? " is-pick" : "";
        return `<button type="button" role="radio" aria-checked="${L.pick === i}" class="tp-opt${cls}" data-tr-pick="${i}" ${answered ? "disabled" : ""}><span class="tp-opt-key">${String.fromCharCode(65 + i)}</span>${esc(o)}${answered && i === st.answer ? `<span class="tp-opt-ok">${TR_ICONS.check}</span>` : ""}</button>`;
      }).join("")}</div>
      ${answered ? `<div class="tp-feedback is-right">${TR_ICONS.check}<p><strong>${L.attempts > 1 ? "Got it!" : "Correct!"}</strong> ${esc(st.explain || "")}</p></div>`
        : L.wrong !== undefined ? `<div class="tp-feedback is-wrong">${MSGR_ICONS.alert}<p><strong>Not quite.</strong> Give it another try.</p></div>` : ""}
      ${answered ? "" : `<button type="button" class="btn btn-primary tp-checkbtn" data-tr-check ${L.pick === undefined ? "disabled" : ""}>Check answer</button>`}`;
  }
  if (st.type === "resources") {
    const w = watchedSet(st);
    return `${vis}${head}${bullets}<div class="tp-res">${st.items.map((it, i) => {
      const on = w.has(i) || done;
      const inner = `<span class="tp-res-ico">${it.url ? (/youtu|loom|video/i.test(it.url) ? TR_ICONS.play : TR_ICONS.ext) : TR_ICONS.book}</span>
        <span class="tp-res-text">${it.q ? `<small>${esc(it.q)}</small>` : ""}<strong>${esc(it.title)}</strong>${it.note ? `<em>${esc(it.note)}</em>` : ""}</span>
        ${it.minutes != null ? `<span class="tp-res-min">${esc(fmtMin(it.minutes))}</span>` : ""}<span class="tp-res-check">${TR_ICONS.check}</span>`;
      return it.url
        ? `<a class="tp-res-item${on ? " is-on" : ""}" href="${esc(it.url)}" target="_blank" rel="noopener" data-tr-watch="${i}" style="--i:${i}">${inner}</a>`
        : `<button type="button" class="tp-res-item${on ? " is-on" : ""}" data-tr-watch="${i}" style="--i:${i}">${inner}</button>`;
    }).join("")}</div>
      <p class="tp-hint">${st.optional ? `${w.size} of ${st.items.length} started. You can keep going and come back to these.` : w.size < st.items.length ? `Open each one to continue (${w.size} of ${st.items.length})` : "All done. Nice work!"}</p>${callout(st.callout)}${st.link ? `<div class="tp-links">${linkBtn(st.link, true)}</div>` : ""}`;
  }
  if (st.type === "values") {
    const rev = new Set(done ? st.items.map((_, i) => i) : (L.revealed || []));
    return `${vis}${head}<div class="tp-vals-grid" style="--n:${st.items.length}">${st.items.map((it, i) => `<button type="button" class="tp-val${rev.has(i) ? " is-open" : ""}" data-tr-reveal="${i}" style="--i:${i}">
        <span class="tp-val-inner"><span class="tp-val-front"><b class="${String(it.key).length > 2 ? "is-long" : ""}">${esc(it.key)}</b>${it.label ? `<span class="tp-val-label">${esc(it.label)}</span>` : ""}<small>Tap to reveal</small></span>
        <span class="tp-val-back"><span class="tp-val-ico">${TR_ICONS[it.icon] || TR_ICONS.flag}</span><strong>${esc(it.label || it.name)}</strong>${it.label && it.name && it.name !== it.label ? `<em class="tp-val-sub">${esc(it.name)}</em>` : ""}<span>${esc(it.text)}</span></span></span></button>`).join("")}</div>
      <p class="tp-hint">${rev.size < st.items.length ? `${st.items.length - rev.size} left to reveal` : "Nice! You've revealed them all."}</p>${rev.size >= st.items.length ? callout(st.callout) : ""}`;
  }
  if (st.type === "steps") {
    const shown = done ? st.items.length : (L.shown || 1);
    return `${head}<ol class="tp-walk">${st.items.map((it, i) => `<li class="${i < shown ? "is-shown" : ""}${i === shown - 1 && !done ? " is-now" : ""}"><span class="tp-walk-n">${i + 1}</span><span><strong>${esc(it.title)}</strong><small>${esc(it.text)}</small></span></li>`).join("")}</ol>
      ${shown < st.items.length ? `<button type="button" class="btn btn-ghost tp-walknext" data-tr-walk>Next step ${TR_ICONS.next}</button>` : ""}${shown >= st.items.length ? callout(st.callout) : ""}`;
  }
  if (st.type === "complete") {
    const p = progFor(state.user.uid, c.id), steps = courseSteps(c);
    const quizzes = steps.filter((x) => x.type === "quiz"), first = quizzes.filter((q) => p.quiz?.[q.id]?.firstTry).length;
    const mins = p.startedAt ? Math.max(1, Math.round((new Date(p.completedAt || Date.now()) - new Date(p.startedAt)) / 60000)) : null;
    return `<div class="tp-finish"><div class="tp-trophy">${TR_ICONS.award}</div><h2>${esc(st.title)}</h2><p class="tp-text">${esc(st.text)}</p>
      <div class="tp-stats"><div><b>${steps.length - 1}</b><small>steps completed</small></div>${quizzes.length ? `<div><b>${first}/${quizzes.length}</b><small>quiz answers first try</small></div>` : ""}${mins ? `<div><b>${mins < 120 ? mins + " min" : Math.round(mins / 60) + " h"}</b><small>total time</small></div>` : ""}</div>
      <div class="tp-finish-acts">${c.pdf ? `<a class="btn btn-ghost" href="${esc(c.pdf)}" download="${esc(c.title)}.pdf" data-tr-pdf>${svgI('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>', 16)}Download as PDF</a>` : `<button type="button" class="btn btn-ghost" data-tr-pptx="${esc(c.id)}">${svgI('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>', 16)}Download as PowerPoint</button>`}<button type="button" class="btn btn-ghost" data-tr-restart>Review again</button><button type="button" class="btn btn-primary" data-tr-exit>Back to training ${TR_ICONS.next}</button></div></div>`;
  }
  return head;
}

/* ---------- mini illustrations ---------- */
function trVisual(v) {
  const [name, hi] = String(v).split(":");
  if (name === "hello") return `<div class="vz-hello${hi ? " is-" + hi : ""}"><span class="vz-orb o1"></span><span class="vz-orb o2"></span><span class="vz-orb o3"></span><img src="assets/icon-512.png" alt="" class="vz-hello-mark"/><span class="vz-hello-word">${esc(hi === "navy" ? "Let's learn" : hi === "teal" ? "Let's go" : "Welcome")}</span></div>`;
  if (name === "invoice") return `<div class="vz-invoice"><div class="vz-inv-head"><strong>HRA Invoice</strong><span>Contract Employees</span></div>
      <div class="vz-inv-grid"><span>Invoice date</span><b class="is-y">Monday you submit</b><span>Period of engagement</span><b class="is-y">Sunday – Saturday</b><span>Description</span><b class="is-y">Recruiting</b><span>Hours × rate</span><b class="is-y">40 × $00.00</b><span>Total</span><b class="is-calc">Calculates for you</b></div>
      <div class="vz-inv-send">${TR_ICONS.mail}<span>accounting@hunterrecruitment.net <small>cc Mindy · by 10:30 AM ET every Monday</small></span></div></div>`;
  if (name === "qb-timecard") {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    return `<div class="vz-qb"><div class="vz-qb-top"><strong>Time Entries</strong><span class="vz-qb-tab">Manual Time Card</span></div>
      <div class="vz-qb-row"><span>Customer</span><b>HRA</b><span>Service item</span><b>Operational Activities: HRA Time</b><span>Billable</span><b class="is-no">No</b></div>
      <div class="vz-qb-days">${days.map((d, i) => `<span style="--i:${i}"><small>${d}</small><b>8:00</b><em>HRA Training</em></span>`).join("")}<span class="vz-qb-total"><small>Total</small><b>40:00</b></span></div>
      <span class="vz-btn is-blue sm vz-qb-save">Save</span></div>`;
  }
  if (name === "jazz-portals") return `<div class="vz-portals"><div class="vz-portal"><span class="vz-portal-ico">HRA</span><strong>JazzHRA</strong><small>HRA reporting, and clients that don't have JazzHR</small></div><span class="vz-portal-or">or</span><div class="vz-portal is-b"><span class="vz-portal-ico">${TR_ICONS.home}</span><strong>Jazz Accounts Portal</strong><small>Clients that have their own JazzHR</small></div></div>`;
  if (name === "jazz-sig") return `<div class="vz-sigs"><div class="vz-sig sm"><span class="vz-sig-tag is-b">Client JazzHR</span><em>I look forward to speaking with you!</em><span>Sincerely,</span><strong>Your Name</strong><span>Recruitment Consultant</span><span>Client Zoom phone number</span><span>Client name</span><a>Scheduling link</a></div>
      <div class="vz-sig sm"><span class="vz-sig-tag">HRA JazzHR</span><em>I look forward to speaking with you!</em><span>Sincerely,</span><strong>Your Name</strong><span>Recruitment Consultant</span></div></div>`;
  if (name === "trades") return `<div class="vz-trades">${[["HVAC", "Heating, ventilation and air conditioning", "M4 14a8 8 0 0 1 16 0M12 6v2M5 9l1.5 1.5M19 9l-1.5 1.5M8 20h8M12 14v6"], ["Plumbing", "Water, drains, gas and water heaters", "M5 4h6v6H5zM8 10v6a3 3 0 0 0 3 3h8"], ["Electrical", "The longest trade to master", "M13 2L4 14h7l-1 8 9-12h-7z"]].map(([t, d, ic], i) => `<div style="--i:${i}"><span>${svgI(`<path d="${ic}"/>`, 26)}</span><strong>${t}</strong><small>${d}</small></div>`).join("")}</div>`;
  if (name === "levels") return `<div class="vz-levels">${["Apprentice", "Journeyman", "Master"].map((l, i) => `<div style="--i:${i};--h:${40 + i * 30}%"><span></span><strong>${l}</strong></div>`).join("")}</div>`;
  if (name === "lms-email") return `<div class="vz-split"><div class="vz-login"><span class="vz-brand">ZYWAVE</span><span class="vz-field">Username</span><span class="vz-btn is-blue">Log in</span><span class="vz-or">or</span><span class="vz-btn is-no">Continue with Microsoft</span><span class="vz-btn is-no">Continue with Google</span></div>
    <div class="vz-mail"><span class="vz-mail-from">notifications@learning.zywave.com</span><strong>New Learning Task Assigned</strong><span class="vz-line w80"></span><span class="vz-line w60"></span><span class="vz-line w70"></span><span class="vz-btn is-blue sm">Take training</span></div></div>`;
  if (name === "roadmap") return `<div class="vz-road"><svg viewBox="0 0 400 70" preserveAspectRatio="none"><path d="M10 50 C 80 10, 140 70, 200 35 S 320 10, 390 30" fill="none" stroke="url(#rg)" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 8" class="vz-road-path"/><defs><linearGradient id="rg"><stop offset="0" stop-color="#F26A26"/><stop offset="1" stop-color="#2D6BFF"/></linearGradient></defs></svg><span class="vz-flag">${TR_ICONS.flag}</span></div>`;
  if (name === "teamsite") {
    const tabs = ["HRA Team Site", "Recruiting", "Marketing", "Sales", "Human Resources", "Training", "Management", "Executive Team"];
    const btns = ["Our Team", "Community Passwords", "HRA Team Meetings"];
    return `<div class="vz-browser"><div class="vz-bar"><span></span><span></span><span></span><em>hunterrecruitmentnet.sharepoint.com</em></div>
      <div class="vz-sp"><span class="vz-sp-logo">RECRUITMENT ADVISORS</span><span class="vz-sp-name">SharePoint</span><span class="vz-sp-search"></span></div>
      <div class="vz-tabs">${tabs.map((t) => `<span class="${t === hi ? "is-hi" : ""}">${esc(t)}</span>`).join("")}</div>
      <div class="vz-page"><div class="vz-page-l"><span class="vz-hra">HRA</span><strong>HRA Team Site</strong><small>Welcome to All Things HRA!</small></div>
      <div class="vz-page-r">${btns.map((b) => `<span class="vz-spbtn${b === hi ? " is-hi" : ""}">${esc(b)}</span>`).join("")}</div></div>
      ${hi ? `<span class="vz-cursor" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 3l14 8-6 1.5L10 19z" fill="#0A1E3F" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg></span>` : ""}</div>`;
  }
  if (name === "signature") return `<div class="vz-sig"><strong>Your Name</strong><span>Your Title</span><span>(000) 000-0000</span><a>you@hunterrecruitment.net</a><a>www.hunterrecruitment.net</a><em>“A New Way to Hire. Hunt with Distinction!”</em><img src="assets/logo.png" alt="Hunter Recruitment Advisors logo"/><span class="vz-sig-tag">Links ✓</span></div>`;
  if (name === "zoom-app") return `<div class="vz-zoom"><span class="vz-zoom-icon">zoom</span><div><strong>Zoom Workplace</strong><small>Phone, meetings and chat</small><span class="vz-btn is-blue sm">Download</span></div><span class="vz-zoom-check">${TR_ICONS.check}Already installed? You're set!</span></div>`;
  if (name === "zoom-bg") return `<div class="vz-cam"><span class="vz-cam-mark">Hunter</span><span class="vz-cam-person"></span><span class="vz-cam-bar"><i></i><i></i><i class="is-red"></i></span></div>`;
  if (name === "recruiting") return `<div class="vz-tiles">${["Workable", "JazzHR", "Indeed", "LinkedIn", "Canva", "Weekly Schedule"].map((t, i) => `<span class="${i === 0 ? "is-hi" : ""}" style="--i:${i}">${svgI('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', 18)}${esc(t)}</span>`).join("")}</div>`;
  if (name === "it-flow") return `<div class="vz-flow"><span class="vz-node"><b>1</b>${TR_ICONS.hands}Your manager or Mindy</span><span class="vz-arrow"></span><span class="vz-node is-2"><b>2</b>${TR_ICONS.mail}it@hunterrecruitment.net</span></div>`;
  if (name === "explore") return `<div class="vz-explore">${["Our Team", "Training", "Recruiting", "Human Resources", "Marketing", "Sales"].map((t, i) => `<span style="--i:${i}">${esc(t)}</span>`).join("")}</div>`;
  return "";
}

/* ---------- player actions ---------- */
function goStep(i, dir) {
  const steps = courseSteps(TRS.course);
  TRS.idx = Math.max(0, Math.min(i, steps.length - 1)); TRS.dir = dir || "fwd"; TRS.askOpen = false; TRS.noteOpen = false; TRS.moreOpen = false;
  renderPlayer();
  $(".tp-stage")?.scrollTo?.({ top: 0 });
}
function nextStep() {
  const c = TRS.course, steps = courseSteps(c), st = steps[TRS.idx];
  if (!canContinue(st)) return;
  const now = new Date().toISOString(), patch = { done: { [st.id]: now }, current: Math.max(progFor(state.user.uid, c.id).current || 0, TRS.idx + 1) };
  const L = TRS.local[st.id];
  if (st.type === "quiz" && L && !progFor(state.user.uid, c.id).quiz?.[st.id]) patch.quiz = { [st.id]: { firstTry: (L.attempts || 1) === 1, attempts: L.attempts || 1 } };
  if (TRS.idx + 1 === steps.length - 1) { patch.completedAt = now; patch.done[steps[steps.length - 1].id] = now; }
  saveStep(c, patch);
  goStep(TRS.idx + 1, "fwd");
}

/* ---------- questions ---------- */
function openTrainingQuestions() {
  setTool("training");
  if (TRS.view !== "player") { const mineCourse = TRS.notes.find((n) => n.traineeUid === state.user.uid)?.courseId || (TR.courses || []).find((c) => !c.soon)?.id; if (mineCourse) openCourse(mineCourse); }
  TRS.panel = true; renderPlayer(true);
}
function renderQuestionsPanel() {
  const el = $("#tp-panel"); if (!el) return;
  const mine = TRS.notes.filter((n) => n.traineeUid === state.user.uid);
  const c = TRS.course, steps = c ? courseSteps(c) : [];
  const notes = c ? steps.map((x, i) => ({ x, i, t: myNote(c.id, x.id) })).filter((n) => n.t) : [];
  const tab = TRS.panelTab;
  const p = c ? progFor(state.user.uid, c.id) : {};
  const outline = c ? c.modules.map((m, mi) => `<div class="tp-ol-mod${steps[TRS.idx]?.mi === mi ? " is-now" : ""}"><span class="tp-ol-title">${esc(m.title)}</span>${steps.filter((x) => x.mi === mi).map((x) => {
      const i = steps.indexOf(x), done = p.done?.[x.id], reach = done || i <= (p.current || 0) || i <= TRS.idx;
      return `<button type="button" class="tp-ol-step${i === TRS.idx ? " is-now" : ""}${done ? " is-done" : ""}${myNote(c.id, x.id) ? " has-note" : ""}" data-sid="${esc(x.id)}" ${reach ? `data-tr-goto="${i}" data-tr-panel-go` : "disabled"}><span class="tp-ol-dot">${done ? TR_ICONS.check : ""}</span>${esc(x.title)}</button>`;
    }).join("")}</div>`).join("") : "";
  el.innerHTML = `<div class="tp-panel-head"><div class="seg tp-panel-seg"><button class="seg-btn${tab === "outline" ? " is-active" : ""}" data-tr-ptab="outline">Outline</button><button class="seg-btn${tab === "questions" ? " is-active" : ""}" data-tr-ptab="questions">Questions${mine.length ? `<span class="tab-count">${mine.length}</span>` : ""}</button><button class="seg-btn${tab === "notes" ? " is-active" : ""}" data-tr-ptab="notes">My notes${notes.length ? `<span class="tab-count">${notes.length}</span>` : ""}</button><span class="seg-indicator"></span></div>
    <button type="button" class="icon-btn" data-tr-panel-close aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="tp-panel-list">${tab === "outline" ? `<div class="tp-outline-list">${outline}</div>` : tab === "notes"
      ? (notes.length ? `<p class="tp-panel-note">Only you can see these. They're included when you download the course as PowerPoint.</p>${notes.map((n) => `<button type="button" class="tp-noteitem" data-tr-goto="${n.i}" data-tr-panel-go><span>${esc(n.x.moduleTitle)} · ${esc(n.x.title)}</span><p>${esc(n.t)}</p></button>`).join("")}`
        : `<div class="nc-empty">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', 30)}<strong>No notes yet</strong><span>Use “Add a personal note” under any step. Only you can see them.</span></div>`)
      : (mine.length ? mine.map((n) => noteThreadHTML(n, false)).join("") : `<div class="nc-empty">${TR_ICONS.chat}<strong>No questions yet</strong><span>Use “Have a question about this step?” on any step. Your manager gets it right away.</span></div>`)}</div>`;
  requestAnimationFrame(() => { $$(".tp-panel-seg").forEach(moveIndicator); $(".tp-panel .tp-ol-step.is-now")?.scrollIntoView({ block: "center" }); });
}
function noteThreadHTML(n, trainerView) {
  const msgs = [{ by: n.from === "manager" ? n.byName : n.traineeName, text: n.text, at: n.createdAt, mgr: n.from === "manager" }, ...(n.replies || []).map((r) => ({ by: r.by, text: r.text, at: r.at, mgr: r.role === "manager" }))];
  return `<div class="tq${n.status === "open" ? " is-open" : ""}" data-note-id="${esc(n.id)}">
    <div class="tq-top">${trainerView ? `<span class="tq-who"><span class="ldr-avatar tq-av">${avatarInner(n.traineeName || "?", n.traineeUid, n.traineeEmail)}</span><strong>${esc(n.traineeName)}</strong></span>` : ""}<span class="tq-step">${esc(n.courseTitle || "")}${n.stepTitle ? ` · ${esc(n.stepTitle)}` : ""}</span>${n.status === "open" ? `<span class="tq-badge">Waiting for reply</span>` : `<span class="tq-badge is-ok">Answered</span>`}</div>
    <div class="tq-msgs">${msgs.map((m) => `<div class="tq-msg${m.mgr ? " is-mgr" : ""}"><span class="tq-by">${esc(m.by || "")}${m.mgr ? " · Manager" : ""} <small>${esc(ago(m.at))}</small></span><p>${esc(m.text)}</p></div>`).join("")}</div>
    <div class="tq-reply"><input type="text" maxlength="600" placeholder="${trainerView ? "Write a reply" : "Reply"}" data-tq-input="${esc(n.id)}"/><button type="button" class="btn btn-primary btn-mini" data-tq-send="${esc(n.id)}">Send</button>
      ${trainerView && n.status === "open" ? `<button type="button" class="btn btn-ghost btn-mini" data-tq-resolve="${esc(n.id)}">Mark answered</button>` : ""}</div>
  </div>`;
}
async function sendQuestion() {
  const ta = $("#tr-ask-text"); const text = ta?.value.trim(); if (!text) { ta?.focus(); return; }
  const c = TRS.course, st = courseSteps(c)[TRS.idx];
  const now = new Date().toISOString();
  try {
    await state.store.addNote({ traineeUid: state.user.uid, traineeName: state.user.name, traineeEmail: state.user.email, courseId: c.id, courseTitle: c.title, stepId: st.id, stepTitle: st.title, from: "trainee", text, createdAt: now, updatedAt: now, status: "open", replies: [] });
    TRS.askOpen = false; renderPlayer(true);
    toast("Question sent. You'll get a notification when your manager replies.", "var(--s-done)");
  } catch (e) { trDbError(e, "question"); }
}
async function replyToNote(id, resolve) {
  const n = TRS.notes.find((x) => x.id === id) || TRS.team.notes.find((x) => x.id === id) || TRS.openQ.find((x) => x.id === id); if (!n) return;
  const input = $(`[data-tq-input="${CSS.escape(id)}"]`); const text = input?.value.trim();
  const trainer = isTrainerMe() && n.traineeUid !== state.user.uid;
  const now = new Date().toISOString();
  if (!text && !resolve) { input?.focus(); return; }
  try {
    const patch = { updatedAt: now, status: trainer ? "answered" : (n.from === "manager" ? "answered" : "open") };
    if (text) await state.store.replyNote(id, { by: state.user.name, byUid: state.user.uid, role: trainer ? "manager" : "trainee", text, at: now }, patch);
    else await state.store.replyNote(id, { by: state.user.name, byUid: state.user.uid, role: "manager", text: "Marked as answered.", at: now }, { updatedAt: now, status: "answered" });
    if (input) input.value = "";
  } catch (e) { console.error(e); toast("That didn't send. Try again.", "#E2632B"); }
}

/* ---------- team progress (managers) ---------- */
function roster(c) {
  const map = new Map();
  for (const p of TRS.team.progress) if (p.uid) map.set(lower(p.email || p.uid), { uid: p.uid, name: p.name || nameFromEmail(p.email || ""), email: p.email || "", p: p.courses?.[c.id] || {}, lastAt: p.lastAt });
  for (const e of [...MEMBERS]) if (!map.has(e)) map.set(e, { uid: null, name: nameFromEmail(e), email: e, p: {}, lastAt: null });
  return [...map.values()].filter((r) => r.uid !== state.user.uid || r.p.startedAt);
}
function traineeStatus(r) {
  if (r.p.completedAt) return ["done", "Completed"];
  if (!r.p.startedAt) return ["new", "Not started"];
  const idle = (Date.now() - new Date(r.p.lastAt || r.lastAt || 0)) / 86400e3;
  return idle > 3 ? ["stuck", `Idle ${Math.floor(idle)} days`] : ["active", "In progress"];
}
function renderTeam() {
  const root = $("#training-root");
  const avail = visibleCourses().filter((c) => !c.soon && c.modules);
  const c = courseById(TRS.teamCourse) || avail[0]; TRS.teamCourse = c?.id;
  if (!c) { root.innerHTML = ""; return; }
  const loading = !TRS.team.loaded;
  const steps = courseSteps(c), rows = loading ? [] : roster(c);
  const quizzes = steps.filter((x) => x.type === "quiz");
  const st = (k) => rows.filter((r) => traineeStatus(r)[0] === k).length;
  const openQ = loading ? TRS.openQ : TRS.team.notes.filter((n) => n.status === "open" && n.from === "trainee");
  root.innerHTML = `
    <div class="tr-hero">
      <div><h1 class="hero-title">Team progress</h1><p class="hero-sub">${esc(c.title)}</p></div>
      <div class="tr-hero-side"><div class="seg tr-seg"><button class="seg-btn" data-tr-view="home">My training</button><button class="seg-btn is-active" data-tr-view="team">Team progress${openQ.length ? `<span class="tab-count">${openQ.length}</span>` : ""}</button><span class="seg-indicator"></span></div>
      ${avail.length > 1 ? ddHTML("tr-course", { label: "Course", value: c.id, options: avail.map((x) => ({ value: x.id, label: x.title })) }) : ""}
      ${state.isAdmin ? `<button type="button" class="tr-manage" data-tr-manage ${loading ? "disabled" : ""} title="Reset progress, delete questions or notes">${svgI('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 16)}Manage</button>` : ""}</div>
    </div>
    <div class="tr-stats">
      ${[["Team members", rows.length, "#00377F"], ["In progress", st("active") + st("stuck"), "#2D6BFF"], ["Completed", st("done"), "#0E9F7E"], ["Open questions", openQ.length, "#F26A26"]].map(([l, v, col], i) => `<div class="tr-stat" style="--accent:${col};--i:${i}"><b>${loading && i < 3 ? `<span class="sk" style="width:28px;height:22px;display:inline-block"></span>` : v}</b><span>${l}</span></div>`).join("")}
    </div>
    <div class="tr-team">
      <section class="in-card tr-roster">
        <header class="in-card-head"><div><h2>People</h2><p>Select someone to see details or send a note</p></div></header>
        ${loading ? `<div class="tr-rows">${Array.from({ length: 4 }, () => `<div class="tr-row"><span class="sk" style="width:40px;height:40px;border-radius:50%"></span><span class="tr-row-main"><span class="sk" style="width:40%"></span><span class="sk" style="width:70%;height:8px;margin-top:6px"></span></span></div>`).join("")}<p class="tr-loading">Loading team progress…</p></div>` : rows.length ? `<div class="tr-rows">${rows.sort((a, b) => ({ stuck: 0, active: 1, new: 2, done: 3 }[traineeStatus(a)[0]] - { stuck: 0, active: 1, new: 2, done: 3 }[traineeStatus(b)[0]])).map((r, i) => {
          const [sk, sl] = traineeStatus(r), pct = pctFor(c, r.p), cur = steps[Math.min(r.p.current || 0, steps.length - 1)];
          const qs = quizzes.filter((q) => r.p.quiz?.[q.id]); const first = qs.filter((q) => r.p.quiz[q.id].firstTry).length;
          return `<button type="button" class="tr-row" ${r.uid ? `data-tr-trainee="${esc(r.uid)}"` : "disabled"} style="--i:${i}">
            <span class="ldr-avatar">${avatarInner(r.name, r.uid, r.email)}</span>
            <span class="tr-row-main"><strong>${esc(displayName(r.name, r.uid, r.email))}</strong><small>${r.p.completedAt ? `Finished ${esc(ago(r.p.completedAt))}` : r.p.startedAt ? `${esc(cur?.title || "")} · active ${esc(ago(r.p.lastAt || r.lastAt))}` : "Hasn't started yet"}</small>
              <span class="tr-bar"><span style="--w:${pct}%"></span></span></span>
            <span class="tr-row-side"><span class="tr-pill is-${sk}">${esc(sl)}</span><b class="tr-pct">${pct}%</b></span>
          </button>`;
        }).join("")}</div>` : `<p class="in-empty">No team members yet. Add employees in config.js and Firebase.</p>`}
      </section>
      <section class="in-card tr-qs">
        <header class="in-card-head"><div><h2>Questions</h2><p>${openQ.length ? `${openQ.length} waiting for a reply` : "You're all caught up"}</p></div></header>
        <div class="tr-qlist">${(loading ? TRS.openQ : TRS.team.notes).length ? (loading ? TRS.openQ : TRS.team.notes).slice(0, 30).map((n) => noteThreadHTML(n, true)).join("") : `<p class="in-empty">${loading ? "Loading…" : "No questions yet."}</p>`}</div>
      </section>
    </div>`;
  requestAnimationFrame(() => $$(".tr-seg").forEach(moveIndicator));
}
function renderTraineeDrawer(uid) {
  TRS.drawerUid = uid;
  const c = courseById(TRS.teamCourse) || (TR.courses || []).find((x) => !x.soon);
  const doc = progDoc(uid); if (!doc) return;
  const p = doc.courses?.[c.id] || {}, steps = courseSteps(c), [sk, sl] = traineeStatus({ p, lastAt: doc.lastAt });
  const notes = TRS.team.notes.filter((n) => n.traineeUid === uid);
  $("#tr-drawer-body").innerHTML = `
    <div class="trd-head"><span class="ldr-avatar trd-av">${avatarInner(doc.name || "?", uid, doc.email)}</span><div><h2 id="trd-title">${esc(displayName(doc.name || "", uid, doc.email))}</h2><small>${esc(doc.email || "")}</small></div><span class="tr-pill is-${sk}">${esc(sl)}</span></div>
    <div class="trd-prog">${ring(pctFor(c, p), 72, 7)}<div><strong>${esc(c.title)}</strong><small>${p.startedAt ? `Started ${esc(ago(p.startedAt))}` : "Not started"}${p.lastAt ? ` · active ${esc(ago(p.lastAt))}` : ""}</small></div></div>
    <div class="trd-mods">${c.modules.map((m, mi) => `<div class="trd-mod"><strong>${esc(m.title)}</strong>${steps.filter((x) => x.mi === mi).map((x) => {
      const d = p.done?.[x.id], q = p.quiz?.[x.id];
      return `<span class="trd-step${d ? " is-done" : ""}"><i>${d ? TR_ICONS.check : ""}</i>${esc(x.title)}${q ? `<em class="${q.firstTry ? "is-ok" : "is-retry"}">${q.firstTry ? "First try" : `${q.attempts} tries`}</em>` : ""}</span>`;
    }).join("")}</div>`).join("")}</div>
    <h3 class="drawer-h">Send a note</h3>
    <div class="trd-note"><textarea id="trd-note-text" rows="3" maxlength="600" placeholder="Encourage them, or ask how it's going"></textarea><button type="button" class="btn btn-primary" data-trd-send="${esc(uid)}">Send note</button></div>
    ${notes.length ? `<h3 class="drawer-h">Conversation</h3>${notes.map((n) => noteThreadHTML(n, true)).join("")}` : ""}`;
}
async function sendManagerNote(uid) {
  const ta = $("#trd-note-text"); const text = ta?.value.trim(); if (!text) { ta?.focus(); return; }
  const doc = progDoc(uid); const c = courseById(TRS.teamCourse) || (TR.courses || []).find((x) => !x.soon);
  const p = doc?.courses?.[c.id] || {}, st = courseSteps(c)[Math.min(p.current || 0, courseSteps(c).length - 1)];
  const now = new Date().toISOString();
  try {
    await state.store.addNote({ traineeUid: uid, traineeName: doc?.name || "", traineeEmail: doc?.email || "", courseId: c.id, courseTitle: c.title, stepId: st?.id || "", stepTitle: st?.title || "", from: "manager", byName: state.user.name, byUid: state.user.uid, text, createdAt: now, updatedAt: now, status: "answered", replies: [] });
    ta.value = ""; toast(`Note sent to ${doc?.name || "them"}`, "var(--s-done)");
  } catch (e) { console.error(e); toast("The note didn't send. Try again.", "#E2632B"); }
}

/* ---------- demo seed ---------- */
function seedTraining() {
  const c = (TR.courses || []).find((x) => !x.soon && x.modules); if (!c) return { progress: {}, notes: [] };
  const steps = courseSteps(c), now = Date.now(), iso = (h) => new Date(now - h * 3600e3).toISOString();
  const mk = (uid, name, email, upto, lastH, startH, done) => {
    const d = {}; steps.slice(0, upto).forEach((s, i) => { d[s.id] = iso(startH - (startH - lastH) * (i / Math.max(upto, 1))); });
    const quiz = {}; steps.slice(0, upto).filter((s) => s.type === "quiz").forEach((s, i) => { quiz[s.id] = { firstTry: i % 3 !== 1, attempts: i % 3 !== 1 ? 1 : 2 }; });
    return { uid, name, email, lastAt: iso(lastH), courses: { [c.id]: { done: d, quiz, current: upto, startedAt: iso(startH), lastAt: iso(lastH), ...(done ? { completedAt: iso(lastH) } : {}) } } };
  };
  const progress = {
    "demo-t1": mk("demo-t1", "Avery Collins", "avery.collins@demo.local", 11, 2, 26, false),
    "demo-t2": mk("demo-t2", "Jordan Patel", "jordan.patel@demo.local", 7, 110, 140, false),
    "demo-t3": mk("demo-t3", "Sam Rivera", "sam.rivera@demo.local", steps.length, 30, 75, true)
  };
  const comm = steps.find((s) => s.id === "community") || steps[6];
  const notes = [
    { id: "dq1", traineeUid: "demo-t2", traineeName: "Jordan Patel", traineeEmail: "jordan.patel@demo.local", courseId: c.id, courseTitle: c.title, stepId: comm.id, stepTitle: comm.title, from: "trainee", text: "I can't see the Community Passwords button on the Team Site. Do I need special access?", createdAt: iso(112), updatedAt: iso(112), status: "open", replies: [] },
    { id: "dq2", traineeUid: "demo-t1", traineeName: "Avery Collins", traineeEmail: "avery.collins@demo.local", courseId: c.id, courseTitle: c.title, stepId: "zoom-phone", stepTitle: "The Zoom Phone platform", from: "trainee", text: "Zoom was already installed. Should I still download the latest version?", createdAt: iso(5), updatedAt: iso(3), status: "answered", replies: [{ by: "Juan Rochin", byUid: "demo-admin", role: "manager", text: "If it opens and you can sign in, you're good. Zoom updates itself.", at: iso(3) }] }
  ];
  return { progress, notes };
}

/* ---------- Download a course as PowerPoint ---------- */
function loadPptx() {
  if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  return new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";
    sc.onload = () => res(window.PptxGenJS); sc.onerror = () => rej(new Error("PowerPoint library didn't load"));
    document.head.appendChild(sc);
  });
}
async function imgData(url) {
  try { const r = await fetch(url); const b = await r.blob(); return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); } catch { return null; }
}
async function downloadCoursePptx(cid, btn) {
  const c = courseById(cid); if (!c) return;
  btn?.classList.add("is-loading"); btn && (btn.disabled = true);
  try {
    const PptxGenJS = await loadPptx();
    const logo = await imgData("assets/logo.png");
    const pres = new PptxGenJS();
    pres.layout = "LAYOUT_WIDE";            // 13.33 x 7.5 in
    pres.author = state.user?.name || "HRA"; pres.company = "Hunter Recruitment Advisors"; pres.title = c.title;
    pres.theme = { headFontFace: "Calibri", bodyFontFace: "Calibri" };
    const O = "F26A26", N = "00377F", INK = "0A1E3F", MU = "62789A", LI = "F4F7FB", G = "0E9F7E", W = 13.333, H = 7.5;
    const steps = courseSteps(c), p = progFor(state.user.uid, c.id);
    // Screenshots used by the course (Account setup guides): load once, keep their proportions.
    const shotData = {};
    for (const st of steps) for (const im of (st.images || (st.image ? [st.image] : []))) {
      if (shotData[im.src]) continue;
      const d = await imgData(im.src); if (!d) continue;
      const dims = await new Promise((res) => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => res(null); i.src = d; });
      if (dims) shotData[im.src] = { d, ...dims };
    }
    const tb = (o) => ({ isTextBox: true, margin: 0, fontFace: "Calibri", ...o });
    const estH = (text, pt, w) => { const per = Math.max(10, Math.floor(w * 72 / (pt * 0.47))); const lines = String(text || "").split("\n").reduce((t, l) => t + Math.max(1, Math.ceil(l.length / per)), 0); return lines * pt * 1.3 / 72 + 0.05; };
    pres.defineSlideMaster({ title: "HRA Content", background: { color: "FFFFFF" },
      objects: [{ rect: { x: 0, y: 0, w: W, h: 0.12, fill: { color: O } } }, ...(logo ? [{ image: { data: logo, x: 0.6, y: H - 0.62, w: 1.55, h: 0.4 } }] : []),
        { text: { text: c.title, options: { x: 2.4, y: H - 0.55, w: 8, h: 0.3, fontSize: 10, color: MU, fontFace: "Calibri", margin: 0 } } }],
      slideNumber: { x: W - 1.1, y: H - 0.55, w: 0.6, h: 0.3, fontSize: 10, color: MU, align: "right" } });
    pres.defineSlideMaster({ title: "HRA Section", background: { color: N },
      objects: [{ rect: { x: 0, y: H - 0.12, w: W, h: 0.12, fill: { color: O } } }], slideNumber: { x: W - 1.1, y: H - 0.55, w: 0.6, h: 0.3, fontSize: 10, color: "B9C7DD", align: "right" } });

    // Title
    const t = pres.addSlide(); t.background = { color: O };
    t.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.7, y: 0.6, w: 2.9, h: 0.95, fill: { color: "FFFFFF" }, rectRadius: 0.12, line: { color: "FFFFFF" } });
    if (logo) t.addImage({ data: logo, x: 0.85, y: 0.72, w: 2.6, h: 0.68 });
    t.addText("HRA TRAINING", tb({ x: 0.75, y: 2.35, w: 8, h: 0.4, fontSize: 14, bold: true, color: "FFE3D3", charSpacing: 3 }));
    t.addText(c.title, tb({ x: 0.75, y: 2.8, w: 11.5, h: 1.3, fontSize: 46, bold: true, color: "FFFFFF", valign: "top" }));
    t.addText(c.summary || "", tb({ x: 0.75, y: 4.15, w: 10.5, h: 0.9, fontSize: 18, color: "FFFFFF", valign: "top" }));
    t.addShape(pres.shapes.LINE, { x: 0.75, y: 5.55, w: 11.8, h: 0, line: { color: "FFFFFF", width: 1.5 } });
    t.addText(`Downloaded by ${state.user?.name || ""} on ${new Date().toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" })}${p.completedAt ? `  ·  Completed ${new Date(p.completedAt).toLocaleDateString()}` : ""}`, tb({ x: 0.75, y: 5.75, w: 11.8, h: 0.4, fontSize: 13, color: "FFFFFF" }));

    // Contents
    const ct = pres.addSlide({ masterName: "HRA Content" });
    ct.addText("What's in this course", tb({ x: 0.6, y: 0.5, w: 12, h: 0.7, fontSize: 30, bold: true, color: INK }));
    c.modules.forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 0.6 + col * 6.2, y = 1.55 + row * 1.25;
      ct.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 5.9, h: 1.0, fill: { color: LI }, line: { color: "E1E8F2" }, rectRadius: 0.1 });
      ct.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.22, w: 0.56, h: 0.56, fill: { color: O }, line: { color: O } });
      ct.addText(String(i + 1), tb({ x: x + 0.25, y: y + 0.22, w: 0.56, h: 0.56, fontSize: 18, bold: true, color: "FFFFFF", align: "center", valign: "middle" }));
      ct.addText(m.title, tb({ x: x + 1.05, y: y + 0.18, w: 4.6, h: 0.4, fontSize: 18, bold: true, color: INK }));
      ct.addText(`${m.steps.filter((x) => x.type !== "complete").length} steps`, tb({ x: x + 1.05, y: y + 0.58, w: 4.6, h: 0.3, fontSize: 12, color: MU }));
    });

    // Steps
    c.modules.forEach((m, mi) => {
      const sec = pres.addSlide({ masterName: "HRA Section" });
      sec.addText(`PART ${mi + 1}`, tb({ x: 0.9, y: 2.5, w: 10, h: 0.45, fontSize: 16, bold: true, color: "FFB088", charSpacing: 3 }));
      sec.addText(m.title, tb({ x: 0.9, y: 3.0, w: 11.5, h: 1.2, fontSize: 48, bold: true, color: "FFFFFF", valign: "top" }));
      m.steps.forEach((st) => {
        const s1 = pres.addSlide({ masterName: "HRA Content" });
        const note = myNote(c.id, st.id);
        const cw = note ? 8.1 : 12.1;
        let y = 0.42;
        if (st.type === "complete") {
          s1.addText(st.title, tb({ x: 0.6, y: 2.4, w: 12.1, h: 0.9, fontSize: 40, bold: true, color: O, align: "center" }));
          s1.addText(st.text || "", tb({ x: 1.6, y: 3.4, w: 10.1, h: 1, fontSize: 20, color: INK, align: "center", valign: "top" }));
          return;
        }
        s1.addText(m.title.toUpperCase(), tb({ x: 0.6, y, w: cw, h: 0.3, fontSize: 12, bold: true, color: O, charSpacing: 2 })); y += 0.38;
        const th = estH(st.title, 30, cw); s1.addText(st.title, tb({ x: 0.6, y, w: cw, h: th, fontSize: 30, bold: true, color: INK, valign: "top" })); y += th + 0.15;
        if (st.text) { const h = estH(st.text, 17, cw); s1.addText(st.text, tb({ x: 0.6, y, w: cw, h, fontSize: 17, color: "34455F", valign: "top" })); y += h + 0.2; }
        const shotsP = (st.images || (st.image ? [st.image] : [])).map((im) => shotData[im.src]).filter(Boolean);
        if (shotsP.length) {
          const reserve = (st.type === "action" ? 0.8 : 0) + (st.callout ? 0.8 : 0) + (st.bullets ? 0.4 * st.bullets.length : 0);
          const availH = H - 0.85 - y - reserve, gap = 0.3, eachW = (cw - gap * (shotsP.length - 1)) / shotsP.length;
          let maxH = 0;
          shotsP.forEach((im, k) => { let w = eachW, h = w * im.h / im.w; if (h > availH) { h = availH; w = h * im.w / im.h; } if (h > 0.5) { s1.addImage({ data: im.d, x: 0.6 + k * (eachW + gap), y, w, h }); maxH = Math.max(maxH, h); } });
          y += maxH + 0.25;
        }
        if (st.bullets?.length) {
          const items = st.bullets.map((b, i) => ({ text: b, options: { bullet: { indent: 18 }, breakLine: i < st.bullets.length - 1, paraSpaceAfter: 6 } }));
          const h = st.bullets.reduce((t, b) => t + estH(b, 16, cw - 0.3) + 0.08, 0.05);
          s1.addText(items, tb({ x: 0.65, y, w: cw - 0.05, h, fontSize: 16, color: INK, valign: "top" })); y += h + 0.15;
        }
        if (st.chips?.length) {
          let cx = 0.6, cy = y; const ch = 0.42;
          st.chips.forEach((chip, i) => { const w = Math.min(cw, 0.55 + chip.length * 0.11); if (cx + w > 0.6 + cw) { cx = 0.6; cy += ch + 0.12; }
            s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx, y: cy, w, h: ch, fill: { color: "FFF1E8" }, line: { color: "FBD3BC" }, rectRadius: 0.2 });
            s1.addText(`${i + 1}. ${chip}`, tb({ x: cx, y: cy, w, h: ch, fontSize: 13, bold: true, color: "A3400B", align: "center", valign: "middle" })); cx += w + 0.12; });
          y = cy + ch + 0.25;
        }
        if (st.type === "quiz") {
          s1.addText(st.question, tb({ x: 0.6, y, w: cw, h: estH(st.question, 20, cw), fontSize: 20, bold: true, color: INK, valign: "top" })); y += estH(st.question, 20, cw) + 0.15;
          st.options.forEach((o, i) => { const ok = i === st.answer;
            s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: cw, h: 0.5, fill: { color: ok ? "E6F7F1" : LI }, line: { color: ok ? G : "E1E8F2", width: ok ? 1.5 : 0.75 }, rectRadius: 0.08 });
            s1.addText([{ text: `${String.fromCharCode(65 + i)}   `, options: { bold: true, color: ok ? G : MU } }, { text: o, options: { color: INK, bold: ok } }, ...(ok ? [{ text: "   ✓ Correct", options: { color: G, bold: true } }] : [])], tb({ x: 0.85, y, w: cw - 0.4, h: 0.5, fontSize: 15, valign: "middle" }));
            y += 0.6; });
          if (st.explain) { const h = estH(st.explain, 14, cw - 0.5) + 0.2; s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: y + 0.05, w: cw, h, fill: { color: "EEF4FF" }, line: { color: "EEF4FF" }, rectRadius: 0.08 });
            s1.addText(st.explain, tb({ x: 0.85, y: y + 0.05, w: cw - 0.5, h, fontSize: 14, color: "1E4FA8", valign: "middle" })); y += h + 0.2; }
        }
        if (st.type === "values") {
          const n = st.items.length, gap = 0.18, w = (cw - gap * (n - 1)) / n, h = 3.6;
          st.items.forEach((it, i) => { const x = 0.6 + i * (w + gap);
            s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: "FFFFFF" }, line: { color: "FBD3BC", width: 1.25 }, rectRadius: 0.12 });
            s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + w / 2 - 0.4, y: y + 0.25, w: 0.8, h: 0.8, fill: { color: O }, line: { color: O }, rectRadius: 0.16 });
            s1.addText(it.key, tb({ x: x + w / 2 - 0.4, y: y + 0.25, w: 0.8, h: 0.8, fontSize: String(it.key).length > 2 ? 16 : 26, bold: true, color: "FFFFFF", align: "center", valign: "middle" }));
            s1.addText(it.label && it.label !== it.name ? [{ text: it.label, options: { breakLine: true, color: O, fontSize: 11 } }, { text: it.name, options: { color: INK } }] : it.name, tb({ x: x + 0.12, y: y + 1.15, w: w - 0.24, h: 0.65, fontSize: n > 5 ? 12.5 : 14, bold: true, color: INK, align: "center", valign: "top" }));
            s1.addText(it.text, tb({ x: x + 0.12, y: y + 1.85, w: w - 0.24, h: h - 2, fontSize: n > 5 ? 10 : 11, color: "4B5E7C", align: "center", valign: "top" })); });
          y += h + 0.2;
        }
        if (st.type === "resources") {
          const watched = new Set(p.watched?.[st.id] || []);
          const rowH = st.items.length > 5 ? 0.5 : 0.6, fs = st.items.length > 5 ? 12.5 : 14;
          st.items.forEach((it, i) => {
            const on = watched.has(i) || Boolean(p.done?.[st.id]);
            s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: cw, h: rowH - 0.08, fill: { color: on ? "E6F7F1" : LI }, line: { color: on ? G : "E1E8F2", width: 0.75 }, rectRadius: 0.08 });
            const runs = [{ text: `${on ? "☑" : "☐"}  `, options: { color: on ? G : MU, bold: true } }];
            if (it.q) runs.push({ text: `${it.q}:  `, options: { color: O, bold: true } });
            runs.push(it.url ? { text: it.title, options: { hyperlink: { url: it.url }, color: N, bold: true, underline: { style: "sng" } } } : { text: it.title, options: { color: INK, bold: true } });
            if (it.minutes != null) runs.push({ text: `   ${fmtMin(it.minutes)}`, options: { color: MU } });
            s1.addText(runs, tb({ x: 0.8, y, w: cw - 0.4, h: rowH - 0.08, fontSize: fs, valign: "middle" }));
            y += rowH;
          });
          y += 0.1;
        }
        if (st.type === "steps") {
          st.items.forEach((it, i) => { s1.addShape(pres.shapes.OVAL, { x: 0.6, y: y + 0.05, w: 0.42, h: 0.42, fill: { color: O }, line: { color: O } });
            s1.addText(String(i + 1), tb({ x: 0.6, y: y + 0.05, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: "FFFFFF", align: "center", valign: "middle" }));
            s1.addText([{ text: it.title, options: { bold: true, color: INK, breakLine: true } }, { text: it.text, options: { color: "4B5E7C" } }], tb({ x: 1.2, y, w: cw - 0.6, h: 0.62, fontSize: 14, valign: "top" }));
            y += 0.68; });
        }
        if (st.callout) { const h = estH(st.callout.text, 14, cw - 0.5) + 0.22, warn = st.callout.tone === "warn";
          s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: cw, h, fill: { color: warn ? "FFF4EC" : "EEF4FF" }, line: { color: warn ? "FBD3BC" : "D6E4FF" }, rectRadius: 0.08 });
          s1.addText(st.callout.text, tb({ x: 0.85, y, w: cw - 0.5, h, fontSize: 14, bold: true, color: warn ? "A3400B" : "1E4FA8", valign: "middle" })); y += h + 0.2; }
        const links = [...(st.link ? [st.link] : []), ...(st.links || [])];
        if (links.length) {
          const runs = []; links.forEach((l, i) => {
            if (l.course) runs.push({ text: `${l.label} (in Training)`, options: { color: N, bold: true } });
            else { const url = l.url || linkUrl(l.key) || linkUrl("teamSite"); runs.push({ text: `${l.label}  ↗`, options: { hyperlink: { url }, color: N, bold: true, underline: { style: "sng" } } }); }
            if (i < links.length - 1) runs.push({ text: "     " }); });
          s1.addText(runs, tb({ x: 0.6, y, w: cw, h: 0.4, fontSize: 15 })); y += 0.55;
        }
        if (st.type === "action") { const done = Boolean(p.done?.[st.id]);
          s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: cw, h: 0.6, fill: { color: done ? "E6F7F1" : "FAFCFF" }, line: { color: done ? G : "CBD5E3", width: 1.25, dashType: done ? "solid" : "dash" }, rectRadius: 0.1 });
          s1.addText(`${done ? "☑" : "☐"}   ${st.confirm || "Done"}`, tb({ x: 0.85, y, w: cw - 0.5, h: 0.6, fontSize: 16, bold: true, color: done ? "0B6B55" : INK, valign: "middle" })); }
        if (note) {
          s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.0, y: 0.55, w: 3.75, h: 5.9, fill: { color: "FFF8DB" }, line: { color: "F2DE8A" }, rectRadius: 0.12 });
          s1.addText("MY NOTES", tb({ x: 9.25, y: 0.75, w: 3.3, h: 0.3, fontSize: 12, bold: true, color: "8A6400", charSpacing: 2 }));
          s1.addText(note, tb({ x: 9.25, y: 1.15, w: 3.3, h: 5.1, fontSize: 13, color: "4A3B00", valign: "top" }));
        }
      });
    });
    const name = `${c.title} - HRA Training.pptx`.replace(/[\\/:*?"<>|]/g, "-");
    // Rebuild the file without folder entries so it opens and co-edits cleanly from SharePoint/OneDrive.
    const raw = await pres.write({ outputType: "arraybuffer" });
    const zin = await window.JSZip.loadAsync(raw), zout = new window.JSZip();
    for (const [path, f] of Object.entries(zin.files)) { if (!f.dir) zout.file(path, await f.async("uint8array"), { createFolders: false }); }
    const blob = await zout.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("PowerPoint downloaded", "var(--s-done)");
  } catch (e) {
    console.error(e); toast("The PowerPoint couldn't be created. Check your connection and try again.", "#E2632B");
  } finally { btn?.classList.remove("is-loading"); if (btn) btn.disabled = false; }
}

/* ---------- Admin: manage training data ---------- */
function trPeople() {
  const map = new Map();
  for (const p of TRS.team.progress) if (p.uid) map.set(p.uid, { uid: p.uid, name: p.name || nameFromEmail(p.email || ""), email: p.email || "" });
  for (const n of TRS.team.notes) if (n.traineeUid && !map.has(n.traineeUid)) map.set(n.traineeUid, { uid: n.traineeUid, name: n.traineeName || "", email: n.traineeEmail || "" });
  if (!map.has(state.user.uid)) map.set(state.user.uid, { uid: state.user.uid, name: state.user.name, email: state.user.email });
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
function openManageTraining() {
  if (!state.isAdmin) return;
  const people = trPeople();
  const counts = { progress: TRS.team.progress.length, notes: TRS.team.notes.length };
  swapModal(`<div id="tr-manage">
    <div class="modal-head"><span class="type-icon tm-icon">${svgI('<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/>', 22)}</span>
      <div><h2 id="modal-title">Manage training data</h2><p>Clean up test data or start someone over. These actions can't be undone.</p></div></div>
    <label class="field"><span class="field-label">Who</span>
      <select id="tm-who"><option value="__all">Everyone (${people.length} ${people.length === 1 ? "person" : "people"})</option>${people.map((p) => `<option value="${esc(p.uid)}">${esc(p.name)}${p.uid === state.user.uid ? " (you)" : ""}${p.email ? ` · ${esc(p.email)}` : ""}</option>`).join("")}</select></label>
    <div class="tm-actions">
      <div class="tm-act"><span class="tm-ico">${svgI('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', 20)}</span><div><strong>Reset progress</strong><small>Clears completed steps, quiz results and course completion. They'll start the course from the beginning.</small></div><button type="button" class="btn tm-btn" data-tm="progress">Reset</button></div>
      <div class="tm-act"><span class="tm-ico">${TR_ICONS.chat}</span><div><strong>Delete questions and answers</strong><small>Removes questions, replies and manager notes${counts.notes ? ` (${counts.notes} total right now)` : ""}.</small></div><button type="button" class="btn tm-btn" data-tm="questions">Delete</button></div>
      <div class="tm-act"><span class="tm-ico">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', 20)}</span><div><strong>Delete personal notes</strong><small>Deletes the private notes people wrote on steps. You can delete them, but you can never read them.</small></div><button type="button" class="btn tm-btn" data-tm="notes">Delete</button></div>
    </div>
    <p class="form-error" id="tm-msg" role="status"></p>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Done</button></div>
  </div>`);
}
async function runManage(kind, btn) {
  const who = $("#tm-who")?.value || "__all";
  const all = who === "__all";
  const person = all ? null : trPeople().find((p) => p.uid === who);
  const label = { progress: "reset training progress", questions: "delete questions and answers", notes: "delete personal notes" }[kind];
  const target = all ? "everyone" : (person?.uid === state.user.uid ? "you" : person?.name || "this person");
  const yes = await confirmDialog({ title: `${label.charAt(0).toUpperCase() + label.slice(1)}?`, body: `This will ${label} for <strong>${esc(target)}</strong>. It can't be undone.`, confirm: kind === "progress" ? "Reset" : "Delete", danger: true });
  if (!yes) return;
  closeOverlay($("#confirm"));
  btn.classList.add("is-loading"); btn.disabled = true;
  const uids = all ? trPeople().map((p) => p.uid) : [who];
  let n = 0, failed = 0;
  try {
    if (kind === "progress") for (const u of uids) { try { await state.store.deleteProgress(u); n++; } catch (e) { failed++; console.error(e); } }
    if (kind === "questions") for (const note of TRS.team.notes.filter((x) => all || x.traineeUid === who)) { try { await state.store.deleteNote(note.id); n++; } catch (e) { failed++; console.error(e); } }
    if (kind === "notes") for (const u of uids) { try { await state.store.deletePrivate(u); n++; } catch (e) { failed++; console.error(e); } }
    if (kind === "progress" && uids.includes(state.user.uid)) { TRS.progress = TRS.progress.filter((p) => p.uid !== state.user.uid); }
    if (kind === "notes" && uids.includes(state.user.uid)) { TRS.priv = {}; }
    const what = { progress: `Progress reset for ${all ? `${n} ${n === 1 ? "person" : "people"}` : target}`, questions: `${n} question${n === 1 ? "" : "s"} deleted`, notes: `Personal notes deleted for ${all ? `${n} ${n === 1 ? "person" : "people"}` : target}` }[kind];
    const msg = $("#tm-msg"); if (msg) { msg.textContent = failed ? `${what}. ${failed} couldn't be changed; make sure the latest firestore.rules is published.` : `${what}.`; msg.classList.toggle("is-ok", !failed); }
    toast(failed ? "Some items couldn't be changed" : what, failed ? "#E2632B" : "var(--s-done)");
  } finally { btn.classList.remove("is-loading"); btn.disabled = false; }
}

/* ==========================================================================
   Org chart (admins only). Imported from the employee list (Excel) into Firestore org/chart.
   ========================================================================== */
const ORG = { unassignedOpen: false, data: null, unsub: null, started: false, collapsed: new Set(), sel: null, q: "", zoom: 1, x: 0, y: 0, fitted: false, unOpen: (() => { try { return localStorage.getItem("hra_org_unassigned_open") === "1"; } catch { return false; } })() };
const ORG_STATUS = {
  "FT EE": { label: "Full-time employee", color: "#00377F" },
  "USC": { label: "USC", color: "#0E9F7E" },
  "RadarHire": { label: "RadarHire", color: "#7C3AED" },
  "Altezza": { label: "Altezza", color: "#E0A800" },
  "OSC": { label: "OSC", color: "#F26A26" },
  "Comrise": { label: "Comrise", color: "#DB2777" }
};
const orgColor = (st) => ORG_STATUS[st]?.color || "#62789A";
const orgNorm = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim();

function startOrg() {
  if (!ORG.started) {
    ORG.started = true;
    ORG.unsub = state.store.watchOrg((d, err) => { ORG.data = d; ORG.error = err ? (err.code || "error") : ""; ORG.fitted = false; if (currentTool === "org") renderOrg(); });
  }
  renderOrg();
}

/* Turn the spreadsheet rows into a tree. Handles short names ("Aaron"), nicknames ("Jen" → Jennifer),
   a title instead of a name ("Director"), self-reporting (the CEO) and missing managers. */
function buildOrg(people) {
  const P = people.map((p, i) => ({ ...p, id: "p" + i, name: String(p.name || "").trim(), title: String(p.title || "").trim(), status: String(p.status || "").trim(), manager: String(p.manager || "").trim(), kids: [] }));
  const notes = [];
  const findPerson = (m) => {
    const n = orgNorm(m); if (!n) return null;
    const exact = P.filter((p) => orgNorm(p.name) === n); if (exact.length === 1) return { list: exact };
    const parts = n.split(" "), first = parts[0], last = parts.slice(1).join(" ");
    if (last) {
      const nick = P.filter((p) => { const q = orgNorm(p.name).split(" "); return q.slice(1).join(" ") === last && (q[0].startsWith(first) || first.startsWith(q[0])); });
      if (nick.length === 1) return { list: nick };
    } else {
      const byFirst = P.filter((p) => orgNorm(p.name).split(" ")[0] === first); if (byFirst.length === 1) return { list: byFirst };
      const byTitle = P.filter((p) => orgNorm(p.title).split(" ").includes(first)); if (byTitle.length) return { list: byTitle, byTitle: true };
    }
    return null;
  };
  const roots = [], unassigned = [], groups = new Map();
  for (const p of P) {
    if (!p.manager) { unassigned.push(p); continue; }
    const hit = findPerson(p.manager);
    if (!hit) { unassigned.push(p); notes.push(`${p.name}: manager "${p.manager}" isn't on the list`); continue; }
    if (hit.list.length === 1) {
      const m = hit.list[0];
      if (m === p) { roots.push(p); continue; }
      p.parent = m; m.kids.push(p);
    } else {
      // several people match a title ("Director"): one shared card for them
      const key = hit.list.map((x) => x.id).join("+");
      if (!groups.has(key)) groups.set(key, { id: "g" + groups.size, group: true, leads: hit.list, label: p.manager, kids: [] });
      const g = groups.get(key); p.parent = g; g.kids.push(p);
    }
  }
  for (const g of groups.values()) {
    // the group sits where its leads sit (under their shared manager); the leads move into the group card
    const mgr = g.leads[0].parent;
    const sameMgr = g.leads.every((l) => l.parent === mgr);
    const host = sameMgr && mgr ? mgr : null;
    for (const l of g.leads) { if (l.parent) l.parent.kids = l.parent.kids.filter((k) => k !== l); else { const i = roots.indexOf(l); if (i >= 0) roots.splice(i, 1); } l.inGroup = g; }
    for (const l of g.leads) for (const k of l.kids) { k.parent = g; g.kids.push(k); } // anyone reporting to a lead by name joins the group too
    // "Director of Recruitment Operations" → "Directors of Recruitment Operations" (plural on the first word)
    g.title = g.leads.every((l) => l.title === g.leads[0].title) ? (g.leads.length > 1 ? g.leads[0].title.replace(/^(\S+?)(s?)(\s|$)/, (m, w, s2, sp) => w + "s" + sp) : g.leads[0].title) : g.label;
    if (host) { g.parent = host; host.kids.push(g); } else roots.push(g);
    notes.push(`"${g.label}" matches ${g.leads.length} people (${g.leads.map((l) => l.name).join(", ")}): shown as one shared card`);
  }
  if (!roots.length && P.length) roots.push(P[0]);
  const sortKids = (n) => { n.kids.sort((a, b) => (b.kids.length > 0) - (a.kids.length > 0) || String(a.name || a.title).localeCompare(String(b.name || b.title))); n.kids.forEach(sortKids); };
  roots.forEach(sortKids);
  const teamSize = (n) => n.kids.reduce((t, k) => t + 1 + teamSize(k) + (k.group ? k.leads.length - 1 : 0), 0);
  return { people: P, roots, unassigned, notes, teamSize, groups: [...groups.values()] };
}

function orgAvatar(p, size = "") {
  const prof = [...PROF.byUid.values()].find((x) => x.name && orgNorm(x.name) === orgNorm(p.name));
  return `<span class="oc-av${size}" style="--sc:${orgColor(p.status)}">${prof?.photo ? `<img src="${esc(prof.photo)}" alt=""/>` : esc(initials(p.name))}</span>`;
}
function orgCard(n, T) {
  const team = T.teamSize(n), direct = n.kids.length;
  const open = !ORG.collapsed.has(n.id);
  const hit = (p) => !ORG.q || orgNorm(p.name).includes(orgNorm(ORG.q)) || orgNorm(p.title).includes(orgNorm(ORG.q));
  if (n.group) {
    const any = n.leads.some(hit);
    return `<div class="oc-card oc-group${any ? "" : " is-dim"}${n.leads.some((l) => ORG.sel === l.id) ? " is-sel" : ""}" data-oc-id="${n.id}">
      <span class="oc-group-label">${esc(n.title)}</span>
      <div class="oc-leads">${n.leads.map((l) => `<button type="button" class="oc-lead${hit(l) ? "" : " is-dim"}${ORG.sel === l.id ? " is-sel" : ""}" data-oc-sel="${l.id}">${orgAvatar(l, " sm")}<span><strong>${esc(l.name)}</strong><small><i style="background:${orgColor(l.status)}"></i>${esc(l.status)}</small></span></button>`).join("")}</div>
      ${direct ? `<button type="button" class="oc-toggle${open ? "" : " is-closed"}" data-oc-toggle="${n.id}" title="${open ? "Hide" : "Show"} team">${team}</button>` : ""}
    </div>`;
  }
  return `<div class="oc-card${hit(n) ? "" : " is-dim"}${ORG.sel === n.id ? " is-sel" : ""}" data-oc-sel="${n.id}" data-oc-id="${n.id}" style="--sc:${orgColor(n.status)}" tabindex="0">
    ${orgAvatar(n)}
    <span class="oc-text"><strong>${esc(n.name)}</strong><small>${esc(n.title)}</small><em><i></i>${esc(n.status || "—")}</em></span>
    ${direct ? `<button type="button" class="oc-toggle${open ? "" : " is-closed"}" data-oc-toggle="${n.id}" title="${open ? "Hide" : "Show"} team (${direct} direct, ${team} total)">${team}</button>` : ""}
  </div>`;
}
/* Leaves (people with no reports) under the same manager are stacked in a compact column instead of a wide row. */
function orgBranch(n, T) {
  const open = !ORG.collapsed.has(n.id);
  const leaves = n.kids.filter((k) => !k.kids.length && !k.group), branches = n.kids.filter((k) => k.kids.length || k.group);
  const cols = leaves.length > 4 ? 2 : 1;
  const items = [
    ...(leaves.length ? [`<li class="oc-li oc-leafbox"><div class="oc-stack" style="--cols:${cols}">${leaves.map((k) => orgCard(k, T)).join("")}</div></li>`] : []),
    ...branches.map((k) => orgBranch(k, T))
  ];
  return `<li class="oc-li">${orgCard(n, T)}${n.kids.length && open ? `<ul class="oc-ul${items.length === 1 ? " is-single" : ""}">${items.join("")}</ul>` : ""}</li>`;
}

function renderOrg() {
  const root = $("#org-root"); if (!root || !state.isAdmin) return;
  const d = ORG.data;
  const head = (sub) => `<div class="hero oc-hero"><div><h1 class="hero-title">Org chart</h1><p class="hero-sub">${sub}</p></div>
    <div class="oc-actions">${state.isSuper ? `<button type="button" class="btn btn-ghost" data-oc-import>${svgI('<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 16)}${d ? "Update from Excel" : "Import Excel"}</button><input type="file" id="oc-file" accept=".xlsx" hidden />` : ""}</div></div>`;
  if (!d?.people?.length) {
    root.innerHTML = `${head("Admins only. Build it from the employee list in Excel.")}
      <div class="oc-empty"><span class="oc-empty-ico">${svgI(SUPER_ICONS.org, 34)}</span><h2>No org chart yet</h2>
      ${state.isSuper ? `<p>Import the employee list (an Excel file with <strong>Name</strong>, <strong>Employee Status</strong>, <strong>Title</strong> and <strong>Manager</strong> columns). It's read in your browser and saved privately in Firebase for admins only, never on GitHub.</p>
      <button type="button" class="btn btn-primary" data-oc-import>Import Excel</button>` : `<p>The org chart hasn't been set up yet. The super admin imports it from the employee list.</p>`}${ORG.error ? `<p class="form-error">Couldn't load the org chart (${esc(ORG.error)}). Make sure the latest firestore.rules is published.</p>` : ""}</div>`;
    return;
  }
  const T = buildOrg(d.people);
  const byStatus = d.people.reduce((m, p) => (m[p.status || "—"] = (m[p.status || "—"] || 0) + 1, m), {});
  const managers = T.people.filter((p) => p.kids.length).length + T.groups.length;
  root.innerHTML = `${head(state.isSuper ? `${esc(d.fileName || "Employee list")} · updated ${esc(ago(d.importedAt))}${d.importedBy ? " by " + esc(d.importedBy) : ""}` : `Updated ${esc(ago(d.importedAt))}`)}
    <div class="oc-stats">
      <div><b>${d.people.length}</b><span>People</span></div>
      <div><b>${byStatus["FT EE"] || 0}</b><span>Full-time employees</span></div>
      <div><b>${d.people.length - (byStatus["FT EE"] || 0)}</b><span>Other status</span></div>
      <div><b>${managers}</b><span>Managers</span></div>
      ${T.unassigned.length ? `<div class="is-warn"><b>${T.unassigned.length}</b><span>No manager listed</span></div>` : ""}
    </div>
    <div class="oc-toolbar">
      <label class="search oc-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 16)}<input id="oc-q" type="search" placeholder="Find a person or title" value="${esc(ORG.q)}" autocomplete="off"/></label>
      <span class="oc-spacer"></span>
      <div class="oc-zoom"><button type="button" data-oc-zoom="-" aria-label="Zoom out">−</button><button type="button" data-oc-zoom="fit" title="Fit to screen">${svgI('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 15)}</button><button type="button" data-oc-zoom="+" aria-label="Zoom in">+</button><button type="button" data-oc-expand title="Expand or collapse all">${ORG.collapsed.size ? "Expand all" : "Collapse all"}</button></div>
    </div>
    <div class="oc-canvas" id="oc-canvas"><div class="oc-world" id="oc-world" style="transform:translate(${ORG.x}px,${ORG.y}px) scale(${ORG.zoom})"><ul class="oc-ul oc-top">${T.roots.map((r) => orgBranch(r, T)).join("")}</ul></div></div>
    ${T.unassigned.length ? `<section class="oc-unassigned${ORG.unOpen ? " is-open" : ""}">
      <button type="button" class="oc-un-head" data-oc-unassigned aria-expanded="${Boolean(ORG.unOpen)}"><h3>No manager listed <span>${T.unassigned.length}</span></h3><small>${state.isSuper ? "Add their manager in the spreadsheet, then use “Update from Excel”." : "Their manager isn't on the employee list yet."}</small><span class="oc-un-chev">${CHEV}</span></button>
      <div class="oc-un-body"><div><div class="oc-ugrid">${T.unassigned.map((p) => orgCard(p, T)).join("")}</div></div></div>
    </section>` : ""}
    ${T.notes.length && state.isSuper ? `<details class="oc-notes"><summary>How the list was read (${T.notes.length})</summary><ul>${T.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></details>` : ""}
    <aside class="oc-panel${ORG.sel ? " is-open" : ""}" id="oc-panel">${orgPanelHTML(T)}</aside>`;
  bindOrgCanvas();
  if (!ORG.fitted) { ORG.fitted = true; requestAnimationFrame(() => orgFit()); }
}
function orgPanelHTML(T) {
  const p = T.people.find((x) => x.id === ORG.sel); if (!p) return "";
  const boss = p.inGroup ? p.inGroup.parent : p.parent;
  const bossName = boss ? (boss.group ? boss.leads.map((l) => l.name).join(" & ") : boss.name) : "";
  const reports = p.inGroup ? p.inGroup.kids : p.kids;
  return `<button type="button" class="icon-btn oc-panel-x" data-oc-close aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="oc-panel-head">${orgAvatar(p, " lg")}<h2>${esc(p.name)}</h2><p>${esc(p.title)}</p><span class="oc-chip is-on" style="--sc:${orgColor(p.status)}"><i></i>${esc(ORG_STATUS[p.status]?.label || p.status || "No status")}</span></div>
    <dl class="oc-dl"><div><dt>Reports to</dt><dd>${bossName ? esc(bossName) : (p.manager ? esc(p.manager) : "No manager listed")}</dd></div>
      ${p.inGroup ? `<div><dt>Shares the team with</dt><dd>${esc(p.inGroup.leads.filter((l) => l !== p).map((l) => l.name).join(", "))}</dd></div>` : ""}
      <div><dt>Direct reports</dt><dd>${reports.length}</dd></div><div><dt>Whole team</dt><dd>${T.teamSize(p.inGroup || p)}</dd></div></dl>
    ${reports.length ? `<h3 class="oc-panel-h">Direct reports</h3><div class="oc-plist">${reports.map((k) => k.group ? k.leads.map((l) => `<button type="button" data-oc-sel="${l.id}">${orgAvatar(l, " sm")}<span><strong>${esc(l.name)}</strong><small>${esc(l.title)}</small></span></button>`).join("") : `<button type="button" data-oc-sel="${k.id}">${orgAvatar(k, " sm")}<span><strong>${esc(k.name)}</strong><small>${esc(k.title)}</small></span></button>`).join("")}</div>` : ""}`;
}

/* Pan (drag) and zoom (buttons, Ctrl + wheel, pinch on trackpads) */
function orgApply() { const w = $("#oc-world"); if (w) w.style.transform = `translate(${ORG.x}px,${ORG.y}px) scale(${ORG.zoom})`; }
function orgFit() {
  const c = $("#oc-canvas"), w = $("#oc-world"); if (!c || !w) return;
  const prev = w.style.transform; w.style.transform = "none";
  const cw = c.clientWidth, wr = w.scrollWidth, hr = w.scrollHeight; w.style.transform = prev;
  ORG.zoom = Math.max(0.35, Math.min(1, (cw - 40) / wr));
  ORG.x = Math.max(20, (cw - wr * ORG.zoom) / 2); ORG.y = 24;
  c.style.height = Math.min(Math.max(hr * ORG.zoom + 60, 360), window.innerHeight * 0.78) + "px";
  w.classList.add("is-anim"); orgApply(); setTimeout(() => w.classList.remove("is-anim"), 350);
}
function orgZoomAt(f, cx, cy) {
  const z = Math.max(0.3, Math.min(1.8, ORG.zoom * f));
  ORG.x = cx - (cx - ORG.x) * (z / ORG.zoom); ORG.y = cy - (cy - ORG.y) * (z / ORG.zoom); ORG.zoom = z; orgApply();
}
function bindOrgCanvas() {
  const c = $("#oc-canvas"); if (!c || c.dataset.bound) return; c.dataset.bound = "1";
  let drag = null;
  c.addEventListener("pointerdown", (e) => { if (e.target.closest("button, .oc-card, input")) return; drag = { x: e.clientX - ORG.x, y: e.clientY - ORG.y }; c.setPointerCapture(e.pointerId); c.classList.add("is-drag"); });
  c.addEventListener("pointermove", (e) => { if (!drag) return; ORG.x = e.clientX - drag.x; ORG.y = e.clientY - drag.y; orgApply(); });
  const end = () => { drag = null; c.classList.remove("is-drag"); };
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
  c.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = c.getBoundingClientRect(); orgZoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
}
function orgFocus(id) {
  const c = $("#oc-canvas"), el = $(`[data-oc-id="${id}"], [data-oc-sel="${id}"]`, c); if (!c || !el) return;
  const cr = c.getBoundingClientRect(), er = el.getBoundingClientRect();
  ORG.x += cr.left + cr.width / 2 - (er.left + er.width / 2); ORG.y += cr.top + cr.height / 3 - (er.top + er.height / 2);
  const w = $("#oc-world"); w.classList.add("is-anim"); orgApply(); setTimeout(() => w.classList.remove("is-anim"), 350);
}

/* Import: read the Excel file in the browser (ExcelJS), check it, preview, save to Firestore */
async function importOrgFile(file) {
  if (!state.isSuper) return;
  try {
    const Excel = await loadExcel();
    const wb = new Excel.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0]; if (!ws) throw new Error("The file has no sheets.");
    const txt = (v) => (v && typeof v === "object" ? (v.text ?? v.result ?? (v.richText ? v.richText.map((r) => r.text).join("") : "")) : v ?? "").toString().trim();
    let headerRow = 0, cols = {};
    ws.eachRow((row, r) => {
      if (headerRow) return;
      const vals = Array.from(row.values, (v) => orgNorm(txt(v)));   // row.values has empty slots: fill them
      const find = (...names) => vals.findIndex((v) => names.some((n) => v === n || v.startsWith(n)));
      const name = find("name", "full name", "employee"), title = find("title", "job title", "position"), manager = find("manager", "reports to", "supervisor"), status = find("employee status", "status", "type");
      if (name > 0 && manager > 0) { headerRow = r; cols = { name, title, manager, status }; }
    });
    if (!headerRow) throw new Error("Couldn't find the Name and Manager columns in the first sheet.");
    const people = [];
    ws.eachRow((row, r) => {
      if (r <= headerRow) return;
      const g = (i) => (i > 0 ? txt(row.values[i]) : "");
      const p = { name: g(cols.name), title: g(cols.title), manager: g(cols.manager), status: g(cols.status) };
      if (p.name) people.push(p);
    });
    if (!people.length) throw new Error("No people found under the header row.");
    const T = buildOrg(people);
    const data = { people, fileName: file.name, importedAt: new Date().toISOString(), importedBy: state.user.name };
    swapModal(`<div class="oc-import"><div class="modal-head"><span class="type-icon">${svgI(SUPER_ICONS.org, 22)}</span><div><h2 id="modal-title">Import ${esc(file.name)}</h2><p>Check the summary, then save. It replaces the current org chart for all admins.</p></div></div>
      <div class="oc-imp-stats"><div><b>${people.length}</b><span>people</span></div><div><b>${T.roots.length}</b><span>at the top</span></div><div><b>${T.unassigned.length}</b><span>no manager</span></div></div>
      ${T.notes.length ? `<ul class="oc-imp-notes">${T.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : `<p class="oc-imp-ok">Every manager was matched.</p>`}
      <p class="oc-imp-private">Saved privately in Firebase for admins only. Nothing is uploaded to GitHub.</p>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-primary" data-oc-save><span class="btn-text">Save org chart</span><span class="spinner" aria-hidden="true"></span></button></div></div>`);
    ORG.pending = data;
  } catch (e) { console.error(e); toast(e.message || "That file couldn't be read.", "#E2632B"); }
}
async function saveOrgImport(btn) {
  if (!ORG.pending) return;
  btn.classList.add("is-loading"); btn.disabled = true;
  try { await state.store.saveOrg(ORG.pending); ORG.pending = null; ORG.fitted = false; ORG.collapsed.clear(); ORG.sel = null; closeOverlay($("#modal")); toast("Org chart saved", "var(--s-done)"); }
  catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "Couldn't save. Check your connection.", "#E2632B"); }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#org-root, #modal")) return;
  if (t.closest("[data-oc-import]")) { if (state.isSuper) $("#oc-file")?.click(); return; }
  if (t.closest("[data-oc-unassigned]")) { ORG.unOpen = !ORG.unOpen; try { localStorage.setItem("hra_org_unassigned_open", ORG.unOpen ? "1" : "0"); } catch {} const sec = t.closest(".oc-unassigned"); sec.classList.toggle("is-open", ORG.unOpen); t.closest("[data-oc-unassigned]").setAttribute("aria-expanded", String(ORG.unOpen)); return; }
  if (t.closest("[data-oc-save]")) { saveOrgImport(t.closest("[data-oc-save]")); return; }
  const tg = t.closest("[data-oc-toggle]"); if (tg) { const id = tg.dataset.ocToggle; ORG.collapsed.has(id) ? ORG.collapsed.delete(id) : ORG.collapsed.add(id); renderOrg(); return; }
  const sel = t.closest("[data-oc-sel]"); if (sel) { ORG.sel = ORG.sel === sel.dataset.ocSel && !sel.closest(".oc-panel") ? null : sel.dataset.ocSel; renderOrg(); if (ORG.sel) setTimeout(() => orgFocus(ORG.sel), 30); return; }
  if (t.closest("[data-oc-close]")) { ORG.sel = null; renderOrg(); return; }
  const z = t.closest("[data-oc-zoom]"); if (z) { const c = $("#oc-canvas"); const v = z.dataset.ocZoom; if (v === "fit") orgFit(); else orgZoomAt(v === "+" ? 1.15 : 0.87, c.clientWidth / 2, c.clientHeight / 2); return; }
  if (t.closest("[data-oc-expand]")) { if (ORG.collapsed.size) ORG.collapsed.clear(); else { const T = buildOrg(ORG.data.people); T.roots.forEach((r) => r.kids.forEach((k) => { if (k.kids.length) ORG.collapsed.add(k.id); })); } ORG.fitted = false; renderOrg(); return; }
});
document.addEventListener("change", (e) => { if (e.target.id === "oc-file" && e.target.files?.[0] && state.isSuper) { importOrgFile(e.target.files[0]); e.target.value = ""; } });
document.addEventListener("input", (e) => {
  if (e.target.id !== "oc-q") return;
  ORG.q = e.target.value; const pos = e.target.selectionStart;
  renderOrg(); const q = $("#oc-q"); q?.focus(); q?.setSelectionRange(pos, pos);
  if (ORG.q.trim()) { const T = buildOrg(ORG.data.people); const m = T.people.find((p) => orgNorm(p.name).includes(orgNorm(ORG.q)) || orgNorm(p.title).includes(orgNorm(ORG.q))); if (m) orgFocus(m.id); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ORG.sel && currentTool === "org") { ORG.sel = null; renderOrg(); } if (e.key === "Enter" && e.target.matches?.(".oc-card[data-oc-sel]")) e.target.click(); });

/* ==========================================================================
   Workable Open Jobs Report (Excel), from the sync's daily open-jobs summary
   ========================================================================== */
function amForClient(name) { const a = (WK.accountManagers || []).find((m) => (m.clients || []).some((c) => sameName(c, name))); return a?.name || "Unassigned"; }
async function downloadOpenJobs(btn) {
  btn?.classList.add("is-loading"); if (btn) btn.disabled = true;
  try {
    const rep = await state.store.getJobsReport();
    if (!rep?.rows) { toast("The open jobs report isn't ready yet. It needs the Workable token's read-only “requisitions” permission and one sync run.", "#E2632B"); return; }
    const Excel = await loadExcel(); const wb = new Excel.Workbook(); wb.creator = "HRA Dashboard";
    const C = WK.openJobsColors || {};
    const FILL = { noAction: "FFC0E6F5", highPriority: "FFFFFFCC", secondPriority: "FFCBFECB", moveAll: "FFFAE1D4" };
    const colorOf = (dept) => { for (const [k, list] of Object.entries(C)) if ((list || []).some((n) => sameName(n, dept))) return FILL[k]; return null; };
    const font = { name: "Aptos Narrow", size: 11 };
    const LEGEND = [["FFC0E6F5", "Do not need to do anything with candidates in Jazz - do not have a Jazz account, are not working with the client anymore or client does not check Jazz account"],
      ["FFFFFFCC", "High priority need to move candidates in Jazz every day to Under Review"], ["FFCBFECB", "Move candidates to under review as second priority"], ["FFFAE1D4", "Move all candidates from Workable and in to in all statuses Jazz "]];
    // same columns, names and order as Workable's weekly "hiring plan" export
    const HEAD = ["Job title", "Requisition department", "Requisition location", "Requisition hiring manager", "Requisition owner", "Requisition status", "Requisition created date", "Requisition notes", "# Candidates Sourced", "Weekly Hiring Report Notes"];
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp = (iso) => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
    const cap = (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1).replace(/_/g, " ") : "");
    const flat = (t) => String(t || "").replace(/\r?\n/g, " ");   // the export puts multi-line notes on one line
    const vals = (r) => [r.title, r.dept, r.loc, r.hm, r.owner, cap(r.state), stamp(r.created), flat(r.notes), flat(r.sourced), flat(r.weekly)];
    const states = (WK.openJobsStates || ["open", "filled", "cancelled"]).map((x) => String(x).toLowerCase());
    // like the weekly export: only requisitions whose job is published in Workable (pub is false for closed or archived jobs)
    const hideJob = (WK.openJobsHideJobStates || ["closed", "archived"]).map((x) => String(x).toLowerCase());
    const all = rep.rows.filter((r) => states.includes(String(r.state || "").toLowerCase()) && (r.jstate ? !hideJob.includes(r.jstate) : r.pub !== false))
      // Workable's API has no requisition dates, so: jobs updated most recently first, each job's requisitions together, oldest requisition first
      .sort((a, b) => String(b.jup || "").localeCompare(String(a.jup || "")) || String(a.sc || "").localeCompare(String(b.sc || "")) || (Number(a.id) || 0) - (Number(b.id) || 0));
    const open = all.filter((r) => r.state === "open");

    // Tab 1: plain, exactly like the official export (one header row, then the rows, no formatting)
    const t1 = wb.addWorksheet("Hiring Plan");
    t1.addRow(HEAD); all.forEach((r) => t1.addRow(vals(r)));
    [40, 34, 38, 24, 22, 16, 20, 50, 20, 28].forEach((w, i) => { t1.getColumn(i + 1).width = w; });

    // Tab 2: open jobs only, same information, colored like the Jazz template
    const ws = wb.addWorksheet("Open Jobs"), headerRow = 8;
    [43.9, 40.4, 37.6, 22.3, 22.4, 13.6, 20, 50, 20, 28].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    LEGEND.forEach(([fill, text], i) => {
      const a = ws.getCell(i + 1, 1); a.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } }; a.font = font;
      const t = ws.getCell(i + 1, 2); t.value = text; t.font = font;
    });
    HEAD.forEach((h, i) => {
      const c = ws.getCell(headerRow, i + 1); c.value = h; c.font = font;
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00B0F0" } };
      c.border = { top: { style: "medium" }, bottom: { style: "medium" }, ...(i === 0 ? { left: { style: "medium" } } : {}), ...(i === HEAD.length - 1 ? { right: { style: "medium" } } : {}) };
    });
    open.forEach((r, k) => {
      const row = ws.getRow(headerRow + 1 + k), fill = colorOf(r.dept);
      vals(r).forEach((v, i) => {
        const c = row.getCell(i + 1); c.value = v ?? ""; c.font = font;
        if (fill) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
      });
    });
    ws.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow + Math.max(open.length, 1), column: HEAD.length } };

    const buf = await wb.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "Workable_Open_Jobs.xlsx" }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`Open jobs report downloaded (${open.length} open of ${all.length})`, "var(--s-done)");
  } catch (e) { console.error(e); toast("Couldn't build the report. Check your connection.", "#E2632B"); }
  finally { btn?.classList.remove("is-loading"); if (btn) btn.disabled = false; }
}
document.addEventListener("click", (e) => { const b = e.target instanceof Element && e.target.closest("[data-ojr]"); if (b) downloadOpenJobs(b); });

/* ==========================================================================
   Candidate tech checks: results from the public /check/ page
   ========================================================================== */
const TC = { list: [], unsub: null, q: "", filter: "", error: "" };
const TC_CPU = { i3: "Core i3", i5: "Core i5", i7: "Core i7/i9", ultra: "Core Ultra", amd: "AMD Ryzen", other: "Other", unsure: "Not sure",
  "i5-14": "Core i5 14th gen+", "i7-14": "Core i7/i9 14th gen+", older: "Intel 13th gen or older" };   // last three: results from the first version
const TC_RAM = { "8": "8 GB or less", "16": "16 GB", "32": "32 GB+", unsure: "Not sure" };
const TC_RES = { pass: ["Meets requirements", "ok"], review: ["Needs review", "warn"], fail: ["Doesn't meet", "bad"] };
const tcLink = () => new URL("check/", location.href.replace(/[#?].*$/, "").replace(/[^/]*$/, "")).href;
// country name instead of a flag emoji (Windows shows flag emojis as two letters)
const tcCountry = (() => { let dn = null; try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch {} return (cc) => (/^[A-Z]{2}$/.test(cc || "") ? (dn?.of(cc) || cc) : ""); })();
function startTech() {
  if (!TC.unsub) TC.unsub = state.store.watchTech((list, err) => { TC.list = list || []; TC.error = err ? (err.code || "error") : ""; if (currentTool === "techcheck") { renderTech(); wmRefresh(); } });
  renderTech();
  startWorldMap();
}
function renderTech() {
  const root = $("#tc-root"); if (!root) return;
  const q = lower(TC.q.trim());
  const rows = TC.list.filter((r) => (!TC.filter || r.result === TC.filter) && (!q || lower([r.name, r.position].join(" ")).includes(q)));
  const cnt = (k) => TC.list.filter((r) => r.result === k).length;
  // above 100 Mbps a browser test only proves "100+"; the measured value is in the tooltip
  const sp = (v, min) => `<span class="tc-sp${v < min ? " is-low" : ""}"${v >= 100 ? ` title="Measured ${esc(String(v))} Mbps (single-connection browser test)"` : ""}>${v >= 100 ? "100+" : esc(String(v))}</span>`;
  root.innerHTML = `
    <div class="hero tc-hero"><div><h1 class="hero-title">Tech checks</h1><p class="hero-sub">Candidates' internet speed and computer, against HRA's minimum requirements.</p></div>
      <div class="tc-actions"><button type="button" class="btn btn-ghost" data-tc-open>Open test page</button><button type="button" class="btn btn-primary" data-tc-copy>${svgI('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', 16)}Copy candidate link</button>${state.isAdmin ? `<button type="button" class="tc-clean" data-tc-clean title="Clear old screenshots" aria-label="Clear old specification screenshots"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="11" height="9" rx="2"/><circle cx="6.3" cy="7.4" r="1.1"/><path d="M13.5 11l-3-3-5 5"/><path d="M14 14.5h7.5M16 14.5v-1.3a1 1 0 0 1 1-1h1.5a1 1 0 0 1 1 1v1.3M15.2 14.5l.6 6.2a1 1 0 0 0 1 .8h2.4a1 1 0 0 0 1-.8l.6-6.2"/></svg></button>` : ""}</div></div>
    <div class="tc-reqs"><span><b>Internet</b> 10 Mbps down · 10 Mbps up</span><span><b>OS</b> Windows 11</span><span><b>CPU</b> i5 / Ryzen or similar (recommended)</span><span><b>RAM</b> 16 GB+</span><span class="no"><b>No</b> Chromebooks</span></div>
    <div class="tc-bar">
      <div class="tc-tabs">${[["", "All", TC.list.length], ["pass", "Meets", cnt("pass")], ["review", "Review", cnt("review")], ["fail", "Doesn't meet", cnt("fail")]].map(([k, l, n]) => `<button type="button" class="tc-tab${TC.filter === k ? " is-on" : ""}" data-tc-filter="${k}">${l}<b>${n}</b></button>`).join("")}</div>
      <label class="search tc-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 15)}<input id="tc-q" type="search" placeholder="Find a candidate" value="${esc(TC.q)}" autocomplete="off"/></label>
    </div>
    ${TC.error ? `<p class="form-error">Couldn't load results (${esc(TC.error)}). Make sure the latest firestore.rules is published.</p>` : ""}
    ${rows.length ? `<div class="tc-table-wrap"><table class="tc-table"><thead><tr><th>Candidate</th><th>Result</th><th>Down</th><th>Up</th><th>Ping</th><th>Computer</th><th>Tested</th>${state.isAdmin ? "<th></th>" : ""}</tr></thead><tbody>
      ${rows.map((r, i) => { const [rl, rc] = TC_RES[r.result] || ["—", ""]; return `<tr style="--i:${Math.min(i, 14)}">
        <td><strong>${esc(r.name)}</strong><small>${esc(r.position || "")}</small></td>
        <td><span class="tc-res is-${rc}">${esc(rl)}</span><small>${esc(r.band || "")}</small></td>
        <td>${sp(r.down, 10)}<small>Mbps</small></td><td>${sp(r.up, 10)}<small>Mbps</small></td><td>${esc(String(r.ping))}<small>ms</small></td>
        <td><button type="button" class="tc-shot" data-tc-shot="${esc(r.shot || "")}" data-tc-id="${esc(r.id)}" data-tc-name="${esc(r.name)}" title="See the full results${r.shot ? " and the specifications screenshot" : ""}">${svgI('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>', 14)}${r.shot ? "View specs" : "View results"}</button><span class="tc-dev${r.chromebook || r.win11 === "no" ? " is-low" : ""}">${esc(r.os || "")}</span><small>${esc(r.cpu === "other" && r.cpuOther ? r.cpuOther : TC_CPU[r.cpu] || r.cpu)} · ${esc(TC_RAM[r.ram] || r.ram)} <em>(self-reported)</em></small></td>
        <td>${esc(r.createdAt ? ago(r.createdAt) : "")}<small>${esc(tcCountry(r.loc))}</small></td>
        ${state.isAdmin ? `<td><button type="button" class="icon-btn tc-del" data-tc-del="${esc(r.id)}" title="Delete" aria-label="Delete result">${svgI('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 15)}</button></td>` : ""}
      </tr>`; }).join("")}</tbody></table></div>`
    : `<div class="tc-empty"><h2>${TC.list.length ? "No matches" : "No results yet"}</h2><p>${TC.list.length ? "Try another search or filter." : "Send candidates the link. Their results appear here as soon as they finish the test."}</p></div>`}`;
}
document.addEventListener("click", async (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#tc-root")) return;
  if (t.closest("[data-tc-copy]")) { try { await navigator.clipboard.writeText(tcLink()); toast("Candidate link copied", "var(--s-done)"); } catch { prompt("Copy this link:", tcLink()); } return; }
  if (t.closest("[data-tc-open]")) { window.open(tcLink(), "_blank", "noopener"); return; }
  const f = t.closest("[data-tc-filter]"); if (f) { TC.filter = f.dataset.tcFilter; renderTech(); return; }
  const d = t.closest("[data-tc-del]"); if (d && state.isAdmin) { if (!confirm("Delete this result and its screenshot?")) return; const r = TC.list.find((x) => x.id === d.dataset.tcDel); try { if (r?.shot) await state.store.deleteShot(r.shot).catch(() => {}); await state.store.deleteTech(d.dataset.tcDel); toast("Result deleted", "var(--s-done)"); } catch { toast("Couldn't delete.", "#E2632B"); } return; }
  const sh = t.closest("[data-tc-shot]"); if (sh) { openShot(sh.dataset.tcShot, sh.dataset.tcName, sh.dataset.tcId); return; }
  const cl = t.closest("[data-tc-clean]"); if (cl && state.isAdmin) {
    cl.disabled = true;
    try { const ids = await state.store.oldShots(90); if (!ids.length) { toast("There are no screenshots older than 90 days", "var(--s-done)"); return; }
      const ok = await confirmDialog({ title: "Delete old screenshots?", confirm: `Delete ${ids.length} screenshot${ids.length === 1 ? "" : "s"}`,
        body: `${ids.length} system specification screenshot${ids.length === 1 ? "" : "s"} older than 90 days will be permanently deleted. Candidates' test results will be kept. This can't be undone.` });
      if (!ok) return;
      $("#confirm-ok")?.classList.add("is-loading");
      for (const id of ids) await state.store.deleteShot(id).catch(() => {});
      closeOverlay($("#confirm"));
      toast(`${ids.length} old screenshot${ids.length === 1 ? "" : "s"} deleted`, "var(--s-done)"); }
    catch (e) { console.error(e); toast("Couldn't clear screenshots. Publish the latest firestore.rules.", "#E2632B"); }
    finally { cl.disabled = false; }
  }
});
/* The checklist the candidate saw, rebuilt from the saved result (same rules as the test page) */
function tcChecks(r) {
  const fmtS = (v) => (v >= 100 ? "100+ Mbps" : `${v} Mbps`);
  const cpuOk = ["i5", "i7", "ultra", "amd", "i5-14", "i7-14"].includes(r.cpu);
  return [
    { t: "Download speed", s: "Minimum 10 Mbps", v: fmtS(r.down), st: r.down >= 10 ? "ok" : "bad" },
    { t: "Upload speed", s: "Minimum 10 Mbps", v: fmtS(r.up), st: r.up >= 10 ? "ok" : "bad" },
    { t: "Latency", s: "Lower is better for calls", v: `${r.ping} ms`, st: r.ping <= 100 ? "ok" : r.ping <= 200 ? "warn" : "bad" },
    { t: "Operating system", s: "Windows 11", v: r.os || "Unknown", st: r.win11 === "yes" ? "ok" : r.win11 === "no" ? "bad" : "warn" },
    { t: "Not a Chromebook", s: "Chromebooks aren't supported", v: r.chromebook ? "Chromebook" : "OK", st: r.chromebook ? "bad" : "ok" },
    { t: "Processor (self-reported)", s: "Recommended: Intel Core i5, AMD Ryzen or similar", v: r.cpu === "other" && r.cpuOther ? r.cpuOther : TC_CPU[r.cpu] || r.cpu || "—", st: cpuOk ? "ok" : "warn" },
    { t: "Memory (self-reported)", s: "16 GB or more", v: TC_RAM[r.ram] || r.ram || "—", st: ["16", "32"].includes(r.ram) ? "ok" : r.ram === "8" ? "bad" : "warn" }
  ];
}

/* screenshot viewer: loaded only when opened (one read) */
async function openShot(id, name, rid) {
  const r = TC.list.find((x) => x.id === rid);
  let box = $("#tc-shot-view");
  if (!box) { box = document.createElement("div"); box.id = "tc-shot-view"; box.className = "tc-view"; document.body.appendChild(box);
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest("[data-tcv-x]")) box.classList.remove("is-open"); }); }
  const [rl, rc] = r ? (TC_RES[r.result] || ["—", ""]) : ["", ""];
  box.innerHTML = `<div class="tc-view-card"><div class="tc-view-head"><strong>${esc(name || "")}</strong>${r ? `<span class="tc-res is-${rc}">${esc(rl)}</span><span>${esc(r.position || "")}</span>` : ""}<button type="button" class="icon-btn" data-tcv-x aria-label="Close">✕</button></div>
    <div class="tc-view-grid">${r ? `<div class="tc-view-checks">${tcChecks(r).map((c) => `<div class="tcv-chk is-${c.st}"><span class="tcv-d">${c.st === "ok" ? "✓" : "!"}</span><div><b>${esc(c.t)}</b><small>${esc(c.s)}</small></div><span class="tcv-v">${esc(c.v)}</span></div>`).join("")}</div>` : ""}
    <div class="tc-view-body">${id ? `<span class="tc-view-load"></span>` : `<p class="tc-view-none">No screenshot was uploaded with this result.</p>`}</div></div></div>`;
  requestAnimationFrame(() => box.classList.add("is-open"));
  if (!id) return;
  try { const img = await state.store.getShot(id);
    $(".tc-view-body", box).innerHTML = img && /^data:image\/(jpeg|png|webp|svg\+xml)/.test(img) ? `<a href="${img}" target="_blank" rel="noopener" title="Open full size"><img src="${img}" alt="System specifications for ${esc(name || "")}"/></a>` : `<p class="tc-view-none">This screenshot is no longer available (it may have been cleared after 90 days).</p>`; }
  catch (e) { console.error(e); $(".tc-view-body", box).innerHTML = `<p class="tc-view-none">Couldn't load the screenshot. Make sure the latest firestore.rules is published.</p>`; }
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#tc-shot-view")?.classList.remove("is-open"); });

document.addEventListener("input", (e) => { if (e.target.id !== "tc-q") return; TC.q = e.target.value; const pos = e.target.selectionStart; renderTech(); const q = $("#tc-q"); q?.focus(); q?.setSelectionRange(pos, pos); });

/* ==========================================================================
   Global connectivity map (Tech checks page)
   Speed: Ookla Speedtest Global Index (via Wikipedia) · Power outages: World Bank Enterprise Surveys (via Our World in Data)
   Internet outages: IODA, Georgia Tech (last 30 days). Outside data is cached 24 h in this browser.
   ========================================================================== */
const WM = { collapsed: (() => { try { return localStorage.getItem("hra_wm_collapsed") === "1"; } catch { return false; } })(), layer: "speed", focus: "", built: false, data: { speed: null, power: null, net: null }, status: { power: "", net: "" }, vb: null, home: null };
const WM_FOCUS = [["MX", "Mexico"], ["US", "United States"], ["PH", "Philippines"]];
const WM_LAYERS = {
  speed: { label: "Internet speed", icon: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="M12 18l4-6"/>',
    title: "Median fixed broadband download speed", src: () => `Ookla Speedtest Global Index, ${window.HRA_SPEED?.month || ""} (via Wikipedia, CC BY-SA). Fixed broadband; hover a country for mobile.`,
    bins: [[0, "Under 25 Mbps", "#F2B8B5"], [25, "25–50", "#FFE08A"], [50, "50–100", "#BFE6C9"], [100, "100–200", "#5CC28B"], [200, "200+", "#0E8A64"]] },
  power: { label: "Power outages", icon: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    title: "Power outages in a typical month (businesses)", src: () => "World Bank Enterprise Surveys, via Our World in Data. Latest survey year per country. The surveys cover mainly developing and emerging economies, so countries like the US, Canada and most of Western Europe have no data.",
    bins: [[0, "Under 0.5", "#FFF1E3"], [0.5, "0.5–2", "#FFD2A8"], [2, "2–5", "#FFA668"], [5, "5–15", "#F2713A"], [15, "15+", "#C2410C"]] },
  net: { label: "Internet outages", icon: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/><path d="M3 3l18 18"/>',
    title: "Internet outage events detected, last 30 days", src: () => "IODA, Georgia Tech Internet Outage Detection and Analysis. Live, last 30 days.",
    bins: [[0, "None detected", "#D9E6FF"], [1, "1–2", "#C9D6FF"], [3, "3–5", "#8FA8FF"], [6, "6–10", "#5470F0"], [11, "11+", "#2E3FB8"]] }
};
const wmBin = (layer, v) => { const b = WM_LAYERS[layer].bins; let i = 0; for (let k = 0; k < b.length; k++) if (v >= b[k][0]) i = k; return i; };
const wmCache = { get(k) { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && Date.now() - v.at < 864e5 ? v : null; } catch { return null; } }, set(k, data) { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), data })); } catch {} } };
const wmScript = (src) => new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });

function startWorldMap() {
  if (window.HRA_WORLD && window.HRA_SPEED) { buildWorldMap(); return; }
  if (WM.loadingShapes) return; WM.loadingShapes = true;
  Promise.all([window.HRA_WORLD ? 0 : wmScript("assets/world-map.js"), window.HRA_SPEED ? 0 : wmScript("assets/world-speed.js")])
    .then(buildWorldMap).catch(() => { const el = $("#tc-map"); if (el) el.innerHTML = ""; });
}
function buildWorldMap() {
  const el = $("#tc-map"); if (!el || !window.HRA_WORLD) return;
  if (!WM.built) {
    const W = window.HRA_WORLD;
    WM.home = { x: 0, y: 0, w: W.w, h: W.h }; WM.vb = { ...WM.home };
    el.innerHTML = `<section class="wm${WM.collapsed ? " is-collapsed" : ""}">
      <div class="wm-head"><div><h2>Global connectivity</h2><p>Internet speed, power and internet reliability around the world.</p></div>
        <div class="wm-head-r"><div class="wm-seg" role="tablist"><span class="wm-pill" aria-hidden="true"></span>${Object.entries(WM_LAYERS).map(([k, L]) => `<button type="button" class="wm-btn${k === WM.layer ? " is-on" : ""}" data-wm-layer="${k}" role="tab"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${L.icon}</svg>${L.label}</button>`).join("")}</div>
        <button type="button" class="wm-toggle" data-wm-toggle aria-expanded="${!WM.collapsed}"><span>${WM.collapsed ? "Show" : "Hide"}</span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div></div>
      <div class="wm-collapse"><div class="wm-collapse-in">
      <div class="wm-focus" role="group" aria-label="Country">${[["", "All countries"], ...WM_FOCUS].map(([a2, n]) => `<button type="button" class="wm-chip${a2 === WM.focus ? " is-on" : ""}" data-wm-focus-btn="${a2}">${a2 ? `<b>${a2}</b>` : ""}${esc(n)}</button>`).join("")}</div>
      <div class="wm-body">
        <div class="wm-stage" id="wm-stage"><svg class="wm-svg" id="wm-svg" viewBox="0 0 ${W.w} ${W.h}" role="img" aria-label="World map"><g class="wm-g">${W.c.map((c) => `<path d="${c.d}" data-a2="${c.a2}" data-n="${esc(c.n)}" style="--d:${Math.round(((c.d.match(/M([\d.]+)/) || [0, 500])[1] / W.w) * 260)}ms"/>`).join("")}</g></svg>
          <div class="wm-zoom"><button type="button" data-wm-zoom="in" aria-label="Zoom in">+</button><button type="button" data-wm-zoom="out" aria-label="Zoom out">−</button><button type="button" data-wm-zoom="reset" aria-label="Reset view" title="Reset view"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
          <div class="wm-hint">Ctrl + scroll or pinch to zoom · drag to move</div>
          <div class="wm-tip" id="wm-tip" hidden></div><div class="wm-loading" id="wm-loading" hidden><span></span>Loading data…</div></div>
        <aside class="wm-side" id="wm-side"></aside>
      </div></div></div></section>`;
    WM.built = true;
    bindWmStage();
    requestAnimationFrame(() => { $(".wm")?.classList.add("is-in"); wmPill(true); });
  }
  wmRefresh();
}
function wmPill(instant) {
  const on = $(".wm-btn.is-on"), pill = $(".wm-pill"); if (!on || !pill) return;
  if (instant) pill.style.transition = "none";
  pill.style.width = on.offsetWidth + "px"; pill.style.transform = `translateX(${on.offsetLeft - 4}px)`;
  if (instant) { void pill.offsetWidth; pill.style.transition = ""; }
}
function wmSpeedData() {
  const S = window.HRA_SPEED; if (!S) return {};
  const out = {}; for (const [a2, v] of Object.entries(S.fixed)) out[a2] = { v, m: S.mobile[a2] };
  for (const [a2, m] of Object.entries(S.mobile)) if (!out[a2]) out[a2] = { v: null, m };
  return out;
}
async function wmLoad(layer) {
  if (layer === "speed") { WM.data.speed = WM.data.speed || wmSpeedData(); return; }
  if (WM.data[layer] || WM.status[layer] === "loading") return;
  const key = "hra_wm_" + layer + "_v1", hit = wmCache.get(key);
  if (hit) { WM.data[layer] = hit.data; return; }
  WM.status[layer] = "loading"; wmLoading(true);
  try {
    if (layer === "power") {
      const csv = await (await fetch("https://ourworldindata.org/grapher/power-outages-in-firms-per-month.csv?v=1&csvType=full&useColumnShortNames=true")).text();
      const lines = csv.trim().split(/\r?\n/), head = lines.shift().split(",");
      const iC = head.indexOf("code"), iY = head.indexOf("year"), iV = head.length - 1;
      const by3 = {};
      for (const ln of lines) { const c = ln.split(","); const code = c[iC], y = +c[iY], v = parseFloat(c[iV]); if (!/^[A-Z]{3}$/.test(code || "") || isNaN(v)) continue; if (!by3[code] || y > by3[code].y) by3[code] = { v, y }; }
      const out = {}; for (const ctry of window.HRA_WORLD.c) if (ctry.a3 && by3[ctry.a3]) out[ctry.a2] = { v: by3[ctry.a3].v, y: by3[ctry.a3].y };
      if (!Object.keys(out).length) throw new Error("No power data");
      WM.data.power = out; wmCache.set(key, out);
    } else {
      const until = Math.floor(Date.now() / 1000), from = until - 30 * 86400;
      const j = await (await fetch(`https://api.ioda.inetintel.cc.gatech.edu/v2/outages/summary?entityType=country&from=${from}&until=${until}&limit=300`)).json();
      const rows = Array.isArray(j) ? j : j.data || [];
      const out = {}; for (const r of rows) { const a2 = r?.entity?.code; if (/^[A-Z]{2}$/.test(a2 || "") && Number.isFinite(r.event_cnt)) out[a2] = { v: r.event_cnt }; }
      WM.data.net = out; wmCache.set(key, out);
    }
    WM.status[layer] = "";
  } catch (e) { console.warn("Map data unavailable:", layer, e); WM.status[layer] = "error"; }
  wmLoading(false);
}
function wmLoading(on) { const l = $("#wm-loading"); if (l) l.hidden = !on; }
const wmName = (a2) => tcCountry(a2) || a2;
function wmValue(layer, a2) {
  const d = (WM.data[layer] || {})[a2];
  if (layer === "speed") return d ? (d.v != null ? `${d.v.toFixed(1)} Mbps` : "No fixed data") : "No data";
  if (layer === "power") return d ? `${d.v.toFixed(1)} / month` : WM.status.power === "error" ? "Unavailable" : WM.data.power ? "Not surveyed" : "…";
  return d ? `${d.v} event${d.v === 1 ? "" : "s"}` : WM.status.net === "error" ? "Unavailable" : WM.data.net ? "None detected" : "…";
}
function wmProfile(a2) {
  const sp = (WM.data.speed || {})[a2], pw = (WM.data.power || {})[a2];
  const row = (icon, label, val, sub, tone) => `<div class="wm-metric${tone ? " is-" + tone : ""}"><span class="wm-mi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span><div><small>${label}</small><b>${esc(val)}</b>${sub ? `<em>${esc(sub)}</em>` : ""}</div></div>`;
  const speedTone = sp?.v == null ? "" : sp.v >= 100 ? "good" : sp.v >= 25 ? "ok" : "bad";
  const pTone = !pw ? "" : pw.v < 2 ? "good" : pw.v < 5 ? "ok" : "bad";
  const n = (WM.data.net || {})[a2]?.v || 0, nTone = !WM.data.net ? "" : n === 0 ? "good" : n <= 5 ? "ok" : "bad";
  return `<div class="wm-profile"><h3>${esc(wmName(a2))}</h3>
    ${row(WM_LAYERS.speed.icon, "Fixed broadband (median)", sp?.v != null ? `${sp.v.toFixed(1)} Mbps` : "No data", sp?.m != null ? `Mobile: ${sp.m.toFixed(1)} Mbps · ${window.HRA_SPEED?.month || ""}` : "", speedTone)}
    ${row(WM_LAYERS.power.icon, "Power outages (businesses)", pw ? `${pw.v.toFixed(1)} per month` : WM.status.power === "error" ? "Unavailable right now" : WM.data.power ? "Not surveyed" : "Loading…", pw ? `World Bank survey, ${pw.y}` : WM.data.power ? "Not covered by the World Bank survey" : "", pTone)}
    ${row(WM_LAYERS.net.icon, "Internet outages, last 30 days", WM.status.net === "error" ? "Unavailable right now" : WM.data.net ? (n ? `${n} event${n === 1 ? "" : "s"} detected` : "None detected") : "Loading…", "IODA, Georgia Tech", nTone)}
  </div>`;
}
async function wmRefresh() {
  if (!WM.built) return;
  const layer = WM.layer, focus = WM.focus;
  await wmLoad(layer);
  if (focus) { await Promise.all(["speed", "power", "net"].map(wmLoad)); }
  if (layer !== WM.layer || focus !== WM.focus) return;   // changed while loading
  const L = WM_LAYERS[layer], data = WM.data[layer] || {};
  $$(".wm-g path").forEach((p) => {
    const d = data[p.dataset.a2];
    let fill = "";
    if (d && d.v != null) fill = L.bins[wmBin(layer, d.v)][2];
    else if (layer === "net" && WM.data.net && p.dataset.a2) fill = L.bins[0][2];
    p.style.fill = fill;
    p.classList.toggle("is-sel", Boolean(focus) && p.dataset.a2 === focus);
  });
  $(".wm-g")?.classList.toggle("has-focus", Boolean(focus));
  const err = WM.status[layer] === "error";
  $("#wm-side").innerHTML = (focus ? wmProfile(focus) : `<h3>${esc(L.title)}</h3>
      <div class="wm-glance">${WM_FOCUS.map(([a2, n]) => `<button type="button" data-wm-focus-btn="${a2}" data-wm-focus="${a2}"><span>${esc(n)}</span><b>${esc(wmValue(layer, a2))}</b></button>`).join("")}</div>`)
    + `<div class="wm-legend">${L.bins.map((b) => `<span><i style="background:${b[2]}"></i>${esc(b[1])}</span>`).join("")}<span><i class="is-none"></i>No data</span></div>
    ${err ? `<p class="wm-err">Couldn't load this data right now. Try again later.</p>` : ""}
    <p class="wm-src">${esc(L.src())}</p>`;
}
/* ---- zoom & pan (viewBox), smooth and light ---- */
function wmSetVB(vb, animate) {
  const svg = $("#wm-svg"); if (!svg) return;
  const H = WM.home, w = Math.min(H.w, Math.max(H.w / 12, vb.w)), h = w * H.h / H.w;
  const x = Math.min(H.w - w * .25, Math.max(-w * .75, vb.x)), y = Math.min(H.h - h * .25, Math.max(-h * .75, vb.y));
  const to = { x, y, w, h };
  cancelAnimationFrame(WM.anim);
  if (!animate || reduceMotion) { WM.vb = to; svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`); return; }
  const from = { ...WM.vb }, t0 = performance.now(), dur = 420, ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (now) => { const t = Math.min(1, (now - t0) / dur), e = ease(t);
    WM.vb = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
    svg.setAttribute("viewBox", `${WM.vb.x} ${WM.vb.y} ${WM.vb.w} ${WM.vb.h}`); if (t < 1) WM.anim = requestAnimationFrame(step); };
  WM.anim = requestAnimationFrame(step);
}
function wmZoomAt(f, cx, cy, animate) { const v = WM.vb, w = v.w / f, h = v.h / f; wmSetVB({ x: cx - (cx - v.x) / f, y: cy - (cy - v.y) / f, w, h }, animate); }
function wmFocusBox(a2) {
  // predefined areas (contiguous US, Mexico, the whole Philippines); other countries: their main landmass
  const fb = window.HRA_WORLD?.focus?.[a2];
  if (fb) { const H = WM.home, pad = 0.12, bw = (fb[2] - fb[0]) * (1 + pad * 2), bh = (fb[3] - fb[1]) * (1 + pad * 2), w = Math.max(bw, bh * H.w / H.h), h = w * H.h / H.w; return { x: (fb[0] + fb[2]) / 2 - w / 2, y: (fb[1] + fb[3]) / 2 - h / 2, w, h }; }
  const p = $(`.wm-g path[data-a2="${a2}"]`); if (!p) return null;
  const subs = p.getAttribute("d").split("M").filter(Boolean).map((sp) => { const n = sp.match(/-?[\d.]+/g).map(Number); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } return { x0, y0, x1, y1, a: (x1 - x0) * (y1 - y0) }; });
  const big = subs.reduce((a, b) => (b.a > a.a ? b : a)), diag = Math.hypot(big.x1 - big.x0, big.y1 - big.y0), cx = (big.x0 + big.x1) / 2, cy = (big.y0 + big.y1) / 2;
  const near = subs.filter((s) => Math.hypot((s.x0 + s.x1) / 2 - cx, (s.y0 + s.y1) / 2 - cy) <= diag * 0.9);
  const b = near.reduce((m, s) => ({ x0: Math.min(m.x0, s.x0), y0: Math.min(m.y0, s.y0), x1: Math.max(m.x1, s.x1), y1: Math.max(m.y1, s.y1) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
  const H = WM.home, pad = 0.35, bw = (b.x1 - b.x0) * (1 + pad * 2), bh = (b.y1 - b.y0) * (1 + pad * 2);
  const w = Math.max(bw, bh * H.w / H.h, H.w / 10), h = w * H.h / H.w;
  return { x: (b.x0 + b.x1) / 2 - w / 2, y: (b.y0 + b.y1) / 2 - h / 2, w, h };
}
function wmSvgPoint(e) { const svg = $("#wm-svg"), r = svg.getBoundingClientRect(), v = WM.vb; return [v.x + (e.clientX - r.left) / r.width * v.w, v.y + (e.clientY - r.top) / r.height * v.h]; }
function bindWmStage() {
  const stage = $("#wm-stage"); if (!stage) return;
  let drag = null;
  stage.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const [x, y] = wmSvgPoint(e); wmZoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y, false); }, { passive: false });
  stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; drag = { sx: e.clientX, sy: e.clientY, vb: { ...WM.vb }, moved: false }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => { if (!drag) return; const r = stage.getBoundingClientRect(), dx = (e.clientX - drag.sx) / r.width * drag.vb.w, dy = (e.clientY - drag.sy) / r.height * drag.vb.h; if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 3) { drag.moved = true; stage.classList.add("is-drag"); } wmSetVB({ ...drag.vb, x: drag.vb.x - dx, y: drag.vb.y - dy }, false); });
  const end = () => { drag = null; stage.classList.remove("is-drag"); };
  stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
}
function wmSetFocus(a2) {
  WM.focus = a2;
  $$(".wm-chip").forEach((c) => c.classList.toggle("is-on", c.dataset.wmFocusBtn === a2));
  wmSetVB(a2 ? wmFocusBox(a2) || WM.home : WM.home, true);
  wmRefresh();
}
function wmTip(e, p) {
  const tip = $("#wm-tip"), stage = $("#wm-stage"); if (!tip || !stage) return;
  if (!p || stage.classList.contains("is-drag")) { tip.hidden = true; return; }
  const layer = WM.layer, a2 = p.dataset.a2, d = (WM.data[layer] || {})[a2];
  const name = tcCountry(a2) || p.dataset.n;
  let val = layer === "speed" ? "No data in the Speedtest Global Index" : layer === "power" ? "Not covered by the World Bank survey" : "No data";
  if (layer === "speed" && d) val = `${d.v != null ? `Fixed ${d.v.toFixed(1)} Mbps` : "Fixed: no data"}${d.m != null ? ` · Mobile ${d.m.toFixed(1)} Mbps` : ""}`;
  if (layer === "power" && d) val = `${d.v.toFixed(1)} outages / month · survey ${d.y}`;
  if (layer === "net") val = d ? `${d.v} outage event${d.v === 1 ? "" : "s"} · last 30 days` : WM.data.net && a2 ? "No outages detected · last 30 days" : "No data";
  tip.innerHTML = `<strong>${esc(name)}</strong><span>${esc(val)}</span>`; tip.hidden = false;
  const r = stage.getBoundingClientRect();
  const x = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 8), y = Math.max(8, e.clientY - r.top - tip.offsetHeight - 12);
  tip.style.transform = `translate(${x}px, ${y}px)`;
}
document.addEventListener("pointermove", (e) => { const p = e.target instanceof Element && e.target.closest(".wm-g path"); if (p || !$("#wm-tip")?.hidden) wmTip(e, p || null); });
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#tc-map")) return;
  if (t.closest("[data-wm-toggle]")) {
    WM.collapsed = !WM.collapsed; try { localStorage.setItem("hra_wm_collapsed", WM.collapsed ? "1" : "0"); } catch {}
    const sec = $(".wm"), tg = t.closest("[data-wm-toggle]");
    sec.classList.toggle("is-collapsed", WM.collapsed); tg.setAttribute("aria-expanded", String(!WM.collapsed)); $("span", tg).textContent = WM.collapsed ? "Show" : "Hide";
    if (!WM.collapsed) setTimeout(() => wmPill(true), 30);
    return;
  }
  const b = t.closest("[data-wm-layer]");
  if (b) { WM.layer = b.dataset.wmLayer; $$(".wm-btn").forEach((x) => x.classList.toggle("is-on", x === b)); wmPill(); const svg = $("#wm-svg"); svg?.classList.remove("is-sweep"); void svg?.offsetWidth; svg?.classList.add("is-sweep"); wmRefresh(); return; }
  const f = t.closest("[data-wm-focus-btn]"); if (f) { wmSetFocus(f.dataset.wmFocusBtn); return; }
  const z = t.closest("[data-wm-zoom]"); if (z) { const v = WM.vb, cx = v.x + v.w / 2, cy = v.y + v.h / 2; if (z.dataset.wmZoom === "reset") wmSetVB(WM.focus ? wmFocusBox(WM.focus) : WM.home, true); else wmZoomAt(z.dataset.wmZoom === "in" ? 1.5 : 1 / 1.5, cx, cy, true); }
});
document.addEventListener("pointerover", (e) => { const li = e.target instanceof Element && e.target.closest("[data-wm-focus]"); $$(".wm-g path.is-focus").forEach((p) => p.classList.remove("is-focus")); if (li) $$(`.wm-g path[data-a2="${li.dataset.wmFocus}"]`).forEach((p) => p.classList.add("is-focus")); });
addEventListener("resize", () => wmPill(true));

/* ==========================================================================
   Presentation mode (super admins only). A full-screen walkthrough of the
   dashboard for leadership, with animated demos and "See it live" jumps.
   Keys: ← → / Space move, R replay demo, N notes, F full screen, L live, Esc exit.
   ========================================================================== */
const PZ = { i: 0, el: null, live: false, notes: false, timers: [], est: { req: 15, mails: 3, min: 4 },
  speed: 1.6 };   // presentation pace: 1 = original, higher = slower (every animation and demo step stretches by this much)
/* Slow every CSS animation/transition inside the presentation by the same factor, so it all stays smooth and in sync. */
function pzSlow(root = PZ.el) { if (!root?.getAnimations) return; const r = 1 / PZ.speed; root.getAnimations({ subtree: true }).forEach((a) => { if (a.playbackRate !== r) a.playbackRate = r; }); }
const PZI = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  form: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
  hist: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4"/><path d="M12 8v4.2l2.8 1.8"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  chat: '<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20l1.1-4.3A7.5 7.5 0 1 1 20 12.5z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 17h.01"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2.5 19h19"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/>',
  dl: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  wifi: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.3"/>',
  cap: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>',
  org: '<rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="3" y="16" width="6" height="5" rx="1.2"/><rect x="15" y="16" width="6" height="5" rx="1.2"/><path d="M12 8v4M6 16v-2h12v2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5L8 5.5z"/>',
  replay: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  note: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5"/><path d="M20 4v5h-5M4 20v-5h5"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5M9 13l2 2 4-4"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  funnel: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5z"/>'
};
const pzI = (k, w = 20) => svgI(PZI[k] || "", w);

function pzStats() {
  const T = state.tickets || [];
  const done = T.filter((t) => t.status === "completed");
  const hrs = done.map((t) => {
    const h = t.history || [], a = h.find((x) => x.status === "open"), b = [...h].reverse().find((x) => x.status === "completed");
    return a && b ? (new Date(b.at) - new Date(a.at)) / 36e5 : null;
  }).filter((x) => x != null && x >= 0).sort((a, b) => a - b);
  const med = hrs.length ? hrs[Math.floor(hrs.length / 2)] : null;
  return { total: T.length, done: done.length, med: med == null ? "—" : med < 1 ? `${Math.max(1, Math.round(med * 60))} min` : med < 48 ? `${med < 10 ? med.toFixed(1) : Math.round(med)} h` : `${Math.round(med / 24)} days` };
}

/* ---------- small building blocks for the mock screens ---------- */
const pzWin = (title, body, extra = "") => `<div class="pz-win" data-tilt><div class="pz-win-bar"><span class="pz-win-dots"><i></i><i></i><i></i></span><span class="pz-win-title">${title}</span>${extra}</div><div class="pz-win-body">${body}</div></div>`;
const pzSteps = (list) => `<ol class="pz-steps pz-in" style="--i:2">${list.map(([t, d], k) => `<li data-step="${k + 1}"><span class="pz-step-n">${k + 1}</span><span><strong>${t}</strong><small>${d}</small></span></li>`).join("")}</ol>`;
const pzHead = (eyebrow, h2) => `<p class="pz-eyebrow pz-in" style="--i:0">${eyebrow}</p><h2 class="pz-h2" data-words>${h2}</h2>`;
const PILL = { open: "Submitted", prog: "In progress", done: "Completed" };

const PZ_SLIDES = [
  { id: "cover", notes: "Thanks for making the time. I want to show you the dashboard I've been building: what it does, how people use it day to day, and how it saves us time. Three parts: requests, the client pipeline, and insights.",
    html: () => `
      <div class="pz-cover">
        <svg class="pz-waves" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="pzwg" x1="0" x2="1"><stop offset="0" stop-color="#5B9BFF" stop-opacity="0"/><stop offset=".5" stop-color="#5B9BFF" stop-opacity=".7"/><stop offset="1" stop-color="#FF8A4C" stop-opacity="0"/></linearGradient></defs>
          <path d="M0 260 C 200 180, 380 330, 600 250 S 980 160, 1200 240"/><path d="M0 290 C 240 220, 420 360, 640 280 S 1000 200, 1200 280"/><path d="M0 320 C 260 270, 460 380, 680 310 S 1020 250, 1200 320"/>
        </svg>
        <img class="pz-logo pz-in" style="--i:0" src="assets/logo.png" alt="Hunter Recruitment Advisors" />
        <p class="pz-eyebrow pz-in" style="--i:1">HRA Dashboard</p>
        <h1 class="pz-h1" data-words>One place to <em>ask</em>, <em>track</em><br/>and <em>see</em> the work.</h1>
        <p class="pz-lead pz-in" style="--i:6">Requests, client pipeline and insights, in one simple tool the whole team can use.</p>
        <div class="pz-cover-meta pz-in" style="--i:7"><span>Presented by ${esc(state.user?.name || "Juan Rochin")}</span><span class="pz-dot"></span><span>${new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span></div>
        <button type="button" class="pz-start pz-in" style="--i:8" data-pz-next data-magnet>Begin ${pzI("arrowR", 18)}</button>
      </div>` },

  { id: "problem", title: "The problem", notes: "Today almost every request reaches us by email. Nobody can see where it stands, we go back and forth to get the details, and when it's done the history stays in someone's inbox. And there's no easy way to see how much work comes in or how fast we handle it.",
    html: () => `
      <div class="pz-split">
        <div>
          ${pzHead("Today", `Work runs on email.<br/><span class="pz-muted">And email wasn't built for it.</span>`)}
          <ul class="pz-pains">
            ${[["clock", "No status", "People chase updates: “any news on this?”"], ["mail", "Missing details", "Back-and-forth just to get the basics."], ["hist", "No history", "Answers are lost in personal inboxes."], ["chart", "Nothing measured", "No way to see volume, speed or trends."]]
              .map(([i, t, d], k) => `<li class="pz-in" style="--i:${k + 3}"><span class="pz-ico is-warn">${pzI(i)}</span><span><strong>${t}</strong><small>${d}</small></span></li>`).join("")}
          </ul>
        </div>
        <div class="pz-inbox pz-in" style="--i:2" data-tilt aria-hidden="true">
          ${[["Re: Re: Fwd: phone queue", "Any update on this?", "9:14"], ["Re: new hire laptop", "Following up again…", "Yesterday"], ["QuickBooks access?", "Who handles this one?", "Mon"], ["Fwd: Fwd: Indeed credits", "Did you see my email below?", "Mon"], ["Re: offboarding", "Was everything removed?", "Fri"], ["Re: Re: printer", "Still not working", "Fri"]]
            .map(([s, p, t], k) => `<div class="pz-mail" style="--k:${k}"><span class="pz-mail-dot"></span><span class="pz-mail-text"><strong>${s}</strong><small>${p}</small></span><time>${t}</time></div>`).join("")}
          <div class="pz-inbox-badge"><strong>?</strong><span>Where is my request?</span></div>
        </div>
      </div>` },

  /* ---------- Request Center: the team member's side ---------- */
  { id: "rc-ask", title: "Request Center · For the team", scene: "ask",
    live: { label: "Open the Request Center", go: () => setTool("requests") },
    notes: "Here's how it works for anyone on the team. Pick what you need, answer a few short questions, and send. The form asks for the details we always had to chase by email, so we get it right the first time. And they can see it right away in 'My requests', with its status.",
    html: () => `
      <div class="pz-split is-demo">
        <div>
          ${pzHead("Request Center · For the team", `Ask once.<br/><span class="pz-accent">Get it right the first time.</span>`)}
          ${pzSteps([["Pick what you need", "Phone queues, access, QuickBooks, Indeed…"], ["Answer a few questions", "Only what we need to get it done."], ["Send, and watch it move", "It shows up in “My requests” with a status."]])}
        </div>
        <div class="pz-scene pz-in" style="--i:2" data-scene>
          ${pzWin("Request Center", `
            <div class="pz-view is-on" data-v="types">
              <p class="pz-v-title">What do you need?</p>
              <div class="pz-types">${[["phone", "Phone queues"], ["user", "New user access"], ["card", "QuickBooks"], ["key", "Indeed credits"], ["laptop", "Equipment"], ["help", "General help"]].map(([i, t], k) => `<button type="button" class="pz-type" data-t="${k}">${pzI(i, 18)}<span>${t}</span></button>`).join("")}</div>
            </div>
            <div class="pz-view" data-v="form">
              <p class="pz-v-title">${pzI("phone", 16)} Phone queues · Add members</p>
              <label class="pz-field"><span>Phone queue name</span><b data-f="q"></b></label>
              <label class="pz-field"><span>Who should be added</span><b data-f="who"></b></label>
              <div class="pz-field"><span>Permissions</span><div class="pz-chips"><i data-c="vm">Voicemail</i><i data-c="rec">Call recording</i><i data-c="sms">SMS</i></div></div>
              <button type="button" class="pz-btn is-primary pz-send" data-send>Send request</button>
            </div>
            <div class="pz-view" data-v="list">
              <p class="pz-v-title">Your requests</p>
              <div class="pz-req is-new"><div><strong>Add new recruiter to phone queue</strong><small>HRA-4F2A1C · Phone queues · just now</small></div><span class="pz-pill" data-s="open">Submitted</span></div>
              <div class="pz-req"><div><strong>Laptop for new hire</strong><small>HRA-91BD02 · Equipment · 2 d ago</small></div><span class="pz-pill" data-s="done">Completed</span></div>
              <div class="pz-req"><div><strong>QuickBooks access</strong><small>HRA-0C77E4 · QuickBooks · last week</small></div><span class="pz-pill" data-s="done">Completed</span></div>
            </div>
            <div class="pz-toast" data-toast></div>`)}
          <span class="pz-cursor" aria-hidden="true"></span>
        </div>
      </div>` },

  /* ---------- Request Center: admin takes it, everyone sees it live ---------- */
  { id: "rc-live", title: "Request Center · Live status", scene: "live",
    live: { label: "Open the admin queue", go: () => { setTool("requests"); setTimeout(() => $("#tabs [data-board-tab]")?.click(), 60); } },
    notes: "Now the other side. On the left is me, in the admin queue. On the right is the person who asked. When I take the request, they see it change to 'In progress' right away, with a notification. No email needed. If something is missing, we talk on the request itself, and when I complete it, they're told instantly. Every step is saved with who did it and when.",
    html: () => `
      <div class="pz-center is-wide">
        ${pzHead("Request Center · Live status", `You take it. <span class="pz-accent">Everyone sees it.</span>`)}
        <div class="pz-duo pz-in" style="--i:2" data-scene>
          ${pzWin(`Admin queue <em>· Juan</em>`, `
            <div class="pz-q">
              <div class="pz-q-top"><strong>Add new recruiter to phone queue</strong><span class="pz-pill" data-a-pill data-s="open">Submitted</span></div>
              <small class="pz-q-meta">HRA-4F2A1C · Phone queues · from Jen</small>
              <div class="pz-track" data-a-track data-s="open"><span class="pz-track-fill"></span><i></i><i></i><i></i></div>
              <div class="pz-convo" data-a-convo></div>
              <div class="pz-q-actions"><button type="button" class="pz-btn is-primary" data-a-take>Take request</button><button type="button" class="pz-btn is-success" data-a-done hidden>Complete</button></div>
            </div>`)}
          <div class="pz-link" aria-hidden="true"><span class="pz-link-line"></span><span class="pz-link-pulse" data-pulse></span><small>Live</small></div>
          ${pzWin(`My requests <em>· Jen</em>`, `
            <div class="pz-q">
              <div class="pz-q-top"><strong>Add new recruiter to phone queue</strong><span class="pz-pill" data-r-pill data-s="open">Submitted</span></div>
              <small class="pz-q-meta" data-r-meta>HRA-4F2A1C · Sent 3 min ago</small>
              <div class="pz-track" data-r-track data-s="open"><span class="pz-track-fill"></span><i></i><i></i><i></i></div>
              <div class="pz-convo" data-r-convo></div>
              <div class="pz-hist" data-r-hist><span><i class="is-open"></i>Submitted by Jen</span></div>
            </div>
            <div class="pz-toast" data-toast></div>`, `<span class="pz-win-bell" data-bell>${pzI("bell", 15)}<i></i></span>`)}
          <span class="pz-cursor" aria-hidden="true"></span>
        </div>
        <div class="pz-caps pz-in" style="--i:3">${["Juan takes the request", "Jen sees it instantly", "They talk on the request", "Done, and it's on record"].map((c, k) => `<span data-step="${k + 1}"><b>${k + 1}</b>${c}</span>`).join("")}</div>
      </div>` },

  { id: "time", title: "Request Center · Time saved",
    notes: "These are adjustable estimates, not measurements. Let's put in numbers you think are fair. The point is simple: every follow-up email we avoid is time back for the team. Once it's in use, the dashboard counts the real volume and speed for us.",
    html: () => { const s = pzStats(); return `
      <div class="pz-split is-even">
        <div>
          ${pzHead("What it saves", `Less chasing.<br/><span class="pz-muted">More doing.</span>`)}
          <ul class="pz-swaps">
            ${[["“Where's my request?”", "Status on screen, with alerts"], ["“Can you also send me…?”", "The form asks for it up front"], ["“Who did this, and when?”", "Every step is recorded"], ["“How many did we get?”", "Counted automatically"]]
              .map(([a, b], k) => `<li class="pz-in" style="--i:${k + 3}"><span class="pz-old">${a}</span><span class="pz-arrow">${pzI("arrowR", 16)}</span><span class="pz-new">${b}</span></li>`).join("")}
          </ul>
          <div class="pz-stats pz-in" style="--i:7">
            <div><strong data-pz-num="${s.total}">${s.total}</strong><small>requests logged</small></div>
            <div><strong data-pz-num="${s.done}">${s.done}</strong><small>completed</small></div>
            <div><strong>${s.med}</strong><small>typical time to done</small></div>
          </div>
        </div>
        <div class="pz-calc pz-in" style="--i:2" data-glow>
          <p class="pz-calc-title">Estimate together ${pzI("spark", 16)}</p>
          ${[["req", "Requests per week", 1, 60], ["mails", "Follow-up emails avoided per request", 0, 10], ["min", "Minutes per email (write, read, find)", 1, 15]]
            .map(([k, l, a, b]) => `<label class="pz-range"><span>${l}<output data-pz-out="${k}">${PZ.est[k]}</output></span><input type="range" min="${a}" max="${b}" value="${PZ.est[k]}" data-pz-est="${k}" /></label>`).join("")}
          <div class="pz-result"><strong data-pz-hours>0</strong><span>hours back every month</span></div>
          <p class="pz-fine" data-pz-fine></p>
        </div>
      </div>`; } },

  /* ---------- Client Pipeline: how it works ---------- */
  { id: "pl-how", title: "Client Pipeline · How it works", scene: "pipe",
    live: { label: "Open the Client Pipeline", go: () => setTool("pipeline") },
    notes: "This is the Client Pipeline. It's connected to Workable, so it updates on its own through the day. An account manager picks a client and sees every candidate and where they are. When a candidate moves in Workable, it moves here too. They add the few things Workable doesn't have, like the start date, and the status is always ready to present to the client, with confidence, in one click.",
    html: () => `
      <div class="pz-split is-demo">
        <div>
          ${pzHead("Client Pipeline · How it works", `Your clients.<br/><span class="pz-accent">Always current.</span>`)}
          ${pzSteps([["Pick a client", "Every candidate and their stage, in one table."], ["It updates on its own", "Connected to Workable, read-only."], ["Add what Workable doesn't have", "Start date, hiring manager, requisition #."], ["Always ready for the client", "Up-to-date status to present, in one click."]])}
        </div>
        <div class="pz-scene pz-in" style="--i:2" data-scene>
          ${pzWin("Client Pipeline", `
            <div class="pz-pl-bar">
              <button type="button" class="pz-select" data-sel><span data-sel-label>Choose a client</span>${pzI("chev", 14)}</button>
              <span class="pz-sync" data-sync><i></i><span>Connecting to Workable…</span></span>
              <button type="button" class="pz-btn is-ghost" data-dl>${pzI("dl", 14)}Download</button>
              <div class="pz-menu" data-menu>${["Summit Plumbing", "Brightline HVAC", "Keystone Electric"].map((c, k) => `<span data-opt="${k}"><b>${c}</b><small>${["8", "12", "5"][k]} candidates</small></span>`).join("")}</div>
            </div>
            <div class="pz-pl">
              <div class="pz-pl-head"><span>Candidate</span><span>Role</span><span>Stage</span><span>Start date</span></div>
              <div class="pz-pl-rows" data-rows></div>
            </div>
            <div class="pz-file" data-file>${pzI("file", 16)}<span>Brightline_HVAC_Pipeline.xlsx</span><b>Downloaded</b></div>
            <div class="pz-toast" data-toast></div>`)}
          <span class="pz-cursor" aria-hidden="true"></span>
        </div>
      </div>` },

  /* ---------- Client Pipeline: why it helps ---------- */
  { id: "pl-why", title: "Client Pipeline · Why it helps",
    notes: "Before, an account manager had to open Workable, copy each candidate into a spreadsheet, clean it up and prepare the status, every week, for every client. Now they open the client and it's already up to date, ready to present. Account managers can give a confident status update any time, recruiters and account managers look at the same numbers, and team notes stay with the candidate.",
    html: () => `
      <div class="pz-center is-wide">
        ${pzHead("Client Pipeline · Why it helps", `No more copying.<br/><span class="pz-muted">More time with candidates and clients.</span>`)}
        <div class="pz-ba">
          <div class="pz-ba-col is-before pz-in" style="--i:3">
            <p class="pz-ba-tag">Before · every week, every client</p>
            ${["Open Workable", "Copy each candidate into a spreadsheet", "Fix the formatting", "Put the status update together"].map((t, k) => `<div class="pz-ba-item" style="--k:${k}"><span>${k + 1}</span><em>${t}</em></div>`).join("")}
          </div>
          <div class="pz-ba-mid pz-in" style="--i:4">${pzI("arrowR", 22)}</div>
          <div class="pz-ba-col is-after pz-in" style="--i:5">
            <p class="pz-ba-tag">Now</p>
            ${["Open the client", "It's already up to date", "Ready to present the status"].map((t, k) => `<div class="pz-ba-item" style="--k:${k}"><span>${pzI("check", 14)}</span>${t}</div>`).join("")}
          </div>
        </div>
        <div class="pz-benefits">${[["users", "One version of the truth", "Recruiters and AMs see the same data."], ["clock", "Always ready for the client", "A confident status update, any time they ask."], ["chat", "Notes stay with the candidate", "Team notes, shared, not in inboxes."]].map(([i, t, d], k) => `<div class="pz-benefit pz-in" style="--i:${k + 7}"><span class="pz-ico">${pzI(i)}</span><span><strong>${t}</strong><small>${d}</small></span></div>`).join("")}</div>
      </div>` },

  /* ---------- Insights: how it works ---------- */
  { id: "in-how", title: "Insights · How it works", scene: "insights",
    live: { label: "Open Insights", go: () => setTool("insights") },
    notes: "Insights turns the same Workable data into numbers. Pick a period, and you see the funnel: how many candidates were submitted, interviewed, offered and hired, and where they drop off. You also see it by recruiter and by client. One click refreshes it. Numbers on this slide are an illustration; the real screen uses our data.",
    html: () => `
      <div class="pz-split is-demo">
        <div>
          ${pzHead("Insights · How it works", `The numbers,<br/><span class="pz-accent">without asking for them.</span>`)}
          ${pzSteps([["Pick a period", "This week, this month, this quarter."], ["Follow the funnel", "Submitted → interviews → offers → hires."], ["See what's driving results", "By recruiter and by client."], ["Refresh in one click", "Always the latest from Workable."]])}
        </div>
        <div class="pz-scene pz-in" style="--i:2" data-scene>
          ${pzWin("Insights", `
            <div class="pz-in-bar">
              <div class="pz-seg" data-seg><span class="pz-seg-pill"></span>${["This week", "This month", "This quarter"].map((t, k) => `<button type="button" data-p="${k}" class="${k ? "" : "is-on"}">${t}</button>`).join("")}</div>
              <button type="button" class="pz-btn is-ghost pz-syncbtn" data-syncbtn>${pzI("sync", 14)}<span>Sync now</span></button>
            </div>
            <div class="pz-kpis">${["Submitted", "Interviews", "Offers", "Hires"].map((t, k) => `<div><small>${t}</small><strong data-kpi="${k}">0</strong></div>`).join("")}</div>
            <div class="pz-in-grid">
              <div class="pz-funnel" data-funnel>${["Submitted", "Interviews", "Offers", "Hires"].map((t, k) => `<div class="pz-fn"><span>${t}</span><div><i data-fn="${k}"></i></div><b data-fnp="${k}"></b></div>`).join("")}</div>
              <div class="pz-board" data-lead><p>Hires by recruiter</p>${["A", "B", "C", "D"].map((r) => `<div class="pz-ld" data-ld="${r}"><span><i>${r}</i>Recruiter ${r}</span><div><b></b></div><em>0</em></div>`).join("")}</div>
            </div>
            <p class="pz-in-upd" data-upd>Updated 2 h ago</p>`)}
          <span class="pz-cursor" aria-hidden="true"></span>
        </div>
      </div>` },

  /* ---------- Insights: why it helps ---------- */
  { id: "in-why", title: "Insights · Why it helps",
    live: { label: "Open Insights", go: () => setTool("insights") },
    notes: "Why it matters: we can see where candidates drop off and fix it, recognize what's working by recruiter and by client, and get the Monday Open Jobs report in one click, in Workable's official format. And it's fully customizable: with one click you show only what you need, and if something isn't there, I can add it. Question for you: what data would you need every Monday?",
    html: () => `
      <div class="pz-center is-wide">
        ${pzHead("Insights · Why it helps", `Know where we stand,<br/><span class="pz-accent">every Monday.</span>`)}
        <div class="pz-grid3">
          ${[["funnel", "Spot where candidates drop off", "See the stage where the funnel narrows, and act on it early."], ["trend", "Recognize what's working", "Results by recruiter and by client, for any period."], ["dl", "Monday report in one click", "The Open Jobs report, in Workable's official format."]]
            .map(([i, t, d], k) => `<div class="pz-tile pz-in" style="--i:${k + 3}" data-glow><span class="pz-ico">${pzI(i, 22)}</span><strong>${t}</strong><small>${d}</small></div>`).join("")}
        </div>
        <div class="pz-ask is-wide pz-in" style="--i:7"><span>Question for you</span><strong>What data would you need every Monday?</strong>
          <div class="pz-custom">${[["Submissions", 1], ["Interviews", 1], ["Hires", 1], ["Offers", 0], ["Time to hire", 0], ["By client", 1]].map(([t, on], k) => `<i class="${on ? "is-on" : ""}" style="--k:${k}">${on ? pzI("check", 12) : ""}${t}</i>`).join("")}<i class="is-add">+ Add what you need</i></div>
          <small>Fully customizable: show only what you need with one click. If something isn't there, I can add it.</small></div>
      </div>` },

  { id: "running", title: "Also in the dashboard",
    notes: "Briefly, a few more things it already does: new hires and offboarding with a checklist where every tick is logged, a quick tech check for candidates' internet and computer before hiring, step-by-step training, and the org chart with who to contact.",
    html: () => `
      <div class="pz-center">
        ${pzHead("Also in the dashboard", `Keeping things running,<br/><span class="pz-muted">and easy to hand over.</span>`)}
        <div class="pz-grid4">
          ${[["users", "New hires & offboarding", "Access removed from 16 systems, with every tick logged."], ["wifi", "Candidate tech checks", "Internet and computer tested before hiring, with proof."], ["cap", "Training", "Step-by-step courses with progress tracking."], ["org", "Org chart & contacts", "Who reports to whom, and who to call for what."]]
            .map(([i, t, d], k) => `<div class="pz-tile pz-in" style="--i:${k + 3}" data-glow><span class="pz-ico">${pzI(i, 22)}</span><strong>${t}</strong><small>${d}</small></div>`).join("")}
        </div>
      </div>` },

  { id: "safe", title: "Safe by design",
    notes: "Security first. The connection to Workable is read-only: the dashboard can look, but it can't change anything there. Roles decide who sees what. Candidate data is cleared from the computer when someone signs out. Every change is recorded. And it's built to be handed over: guides, training and clear settings, so in the future someone else can run it easily.",
    html: () => `
      <div class="pz-split is-even">
        <div class="pz-shield pz-in" style="--i:1" aria-hidden="true">
          <span class="pz-ring"></span><span class="pz-ring b"></span><span class="pz-ring c"></span>
          <svg viewBox="0 0 120 140"><defs><linearGradient id="pzsg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9FF0D6"/><stop offset="1" stop-color="#5B9BFF"/></linearGradient></defs>
            <path class="pz-sh-body" d="M60 8l44 16v34c0 32-19 58-44 66C35 116 16 90 16 58V24L60 8z"/>
            <path class="pz-sh-check" d="M40 66l14 14 28-30"/></svg>
        </div>
        <div>
          ${pzHead("Security", `Safe by design.<br/><span class="pz-muted">Easy to hand over.</span>`)}
          <ul class="pz-pains is-good">
            ${[["eye", "Read-only connection to Workable", "It can look, never change."], ["lock", "Role-based access", "Team member, admin and super admin."], ["shield", "Private by default", "Candidate data is cleared from the computer on sign-out."], ["hist", "Everything is recorded", "Every status change, message and checklist tick."], ["cap", "Built to be handed over", "Guides, training and clear settings, so anyone can run it later."]]
              .map(([i, t, d], k) => `<li class="pz-in" style="--i:${k + 3}"><span class="pz-ico">${pzI(i)}</span><span><strong>${t}</strong><small>${d}</small></span></li>`).join("")}
          </ul>
        </div>
      </div>` },

  { id: "yours", title: "This is yours",
    notes: "One more important point: this is ours. It's not a tool we pay to use, or something we rent in someone else's backyard, like Wix or any subscription we have to keep paying for. It cost zero dollars to build and costs zero to maintain. Maybe a hamburger for Juan from time to time. And because it's ours, we shape it around what HRA needs, instead of adjusting HRA to fit the tool.",
    html: () => `
      <div class="pz-split is-even">
        <div>
          ${pzHead("Ownership", `This is yours.<br/><span class="pz-accent">Not rented.</span>`)}
          <p class="pz-lead pz-in" style="--i:5">Not a tool we pay to use, and not living in someone else's backyard. We shape it around what HRA needs, instead of adjusting HRA to fit a tool.</p>
          <div class="pz-cost pz-in" style="--i:6" data-glow><strong>$0</strong><span><b>to build. $0 to maintain.</b><small>Maybe a hamburger for Juan from time to time. 🍔</small></span></div>
        </div>
        <div class="pz-vs pz-in" style="--i:3">
          <div class="pz-vs-head"><span>Rented tools<small>Wix, subscriptions…</small></span><span>HRA Dashboard<small>Ours</small></span></div>
          ${[["Monthly fees, forever", "$0 to build and maintain"], ["HRA adapts to the tool", "The tool adapts to HRA"], ["Features you can't change", "Changed when our needs change"], ["Lives on someone else's platform", "Our accounts, our data"]]
            .map(([a, b], k) => `<div class="pz-vs-row" style="--k:${k}"><span class="is-no">${pzI("x", 14)}${a}</span><span class="is-yes">${pzI("check", 14)}${b}</span></div>`).join("")}
        </div>
      </div>` },

  { id: "close", title: "Thank you",
    notes: "To sum up: ask once in the Request Center, see the pipeline live, and know the numbers every week. Thank you. Happy to take any questions, or show anything again live.",
    html: () => `
      <div class="pz-close">
        <div class="pz-recap">${[["Ask once", "Request Center", "form"], ["See it live", "Client Pipeline", "link"], ["Know the numbers", "Insights", "chart"]].map(([a, b, i], k) => `<div class="pz-rc pz-in" style="--i:${k * 2}" data-glow><span class="pz-ico">${pzI(i, 22)}</span><strong>${a}</strong><small>${b}</small></div>`).join("")}</div>
        <h1 class="pz-h1 is-close" data-words>Thank <em>you.</em></h1>
        <p class="pz-lead pz-in" style="--i:7">Questions, or want to see anything live?</p>
      </div>` }
];

/* ---------- effects ---------- */
function pzWords(root) {
  root.querySelectorAll("[data-words]").forEach((h) => {
    let n = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement("span"); s.className = "pz-w"; s.style.setProperty("--w", n++); s.textContent = w; frag.appendChild(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
      });
    };
    walk(h); h.classList.add("is-split");
  });
}
function pzTiltBind(el) {
  el.addEventListener("pointermove", (e) => {
    const t = e.target.closest?.("[data-tilt]"); if (!t || reduceMotion) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    t.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`); t.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
    t.style.setProperty("--gx", `${(x + .5) * 100}%`); t.style.setProperty("--gy", `${(y + .5) * 100}%`);
  });
  el.addEventListener("pointerout", (e) => { const t = e.target.closest?.("[data-tilt]"); if (t && !t.contains(e.relatedTarget)) { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); } });
  let raf = 0;
  el.addEventListener("pointermove", (e) => {
    if (raf) return; raf = requestAnimationFrame(() => { raf = 0; el.style.setProperty("--mx", e.clientX + "px"); el.style.setProperty("--my", e.clientY + "px"); });
    const g = e.target.closest?.("[data-glow]"); if (g) { const r = g.getBoundingClientRect(); g.style.setProperty("--gx", `${e.clientX - r.left}px`); g.style.setProperty("--gy", `${e.clientY - r.top}px`); }
    const m = el.querySelector("[data-magnet]");
    if (m && !reduceMotion) { const r = m.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy); m.style.transform = d < 140 ? `translate(${dx * .18}px, ${dy * .25}px)` : ""; }
  });
}
function pzCountUp(el, to, d = 900) {
  const from = Number(el.dataset.v || 0); el.dataset.v = to;
  if (reduceMotion || from === to) { el.textContent = to.toLocaleString(); return; }
  const t0 = performance.now(); d *= PZ.speed;
  const step = (t) => { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e).toLocaleString(); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- scene engine: timed steps, a fake cursor, typing ---------- */
const pzAt = (ms, fn) => PZ.timers.push(setTimeout(() => { try { fn(); } catch (e) { console.warn(e); } requestAnimationFrame(() => pzSlow()); }, ms * PZ.speed));
function pzStopScene() { PZ.timers.forEach(clearTimeout); PZ.timers = []; }
function pzRel(el, box) { let x = 0, y = 0; while (el && el !== box) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x, y }; }
function pzCursor(box, sel, ms = 700) {
  const c = box.querySelector(".pz-cursor"), t = typeof sel === "string" ? box.querySelector(sel) : sel; if (!c || !t) return;
  const p = pzRel(t, box); c.classList.add("is-on"); c.style.transitionDuration = ms + "ms";
  c.style.transform = `translate(${p.x + t.offsetWidth * .55}px, ${p.y + t.offsetHeight * .6}px)`;
}
function pzClick(box, sel) {
  const c = box.querySelector(".pz-cursor"), t = typeof sel === "string" ? box.querySelector(sel) : sel;
  c?.classList.remove("is-click"); void c?.offsetWidth; c?.classList.add("is-click");
  t?.classList.add("is-press"); setTimeout(() => t?.classList.remove("is-press"), 220);
}
function pzType(el, text, at, speed = 42) { [...text].forEach((ch, k) => pzAt(at + k * speed, () => { el.textContent = text.slice(0, k + 1); el.classList.add("is-typing"); })); pzAt(at + text.length * speed + 300, () => el.classList.remove("is-typing")); return at + text.length * speed; }
function pzStep(box, n) { const sl = box.closest(".pz-slide"); sl?.querySelectorAll("[data-step]").forEach((s) => { const k = Number(s.dataset.step); s.classList.toggle("is-on", k === n); s.classList.toggle("is-done", k < n); }); }
function pzToast(win, html, kind = "") { const t = win.querySelector("[data-toast]"); if (!t) return; t.className = `pz-toast ${kind}`; t.innerHTML = html; void t.offsetWidth; t.classList.add("is-on"); pzAt(2600, () => t.classList.remove("is-on")); }
const pzSetPill = (p, s) => { p.dataset.s = s; p.textContent = PILL[s]; p.classList.remove("is-flip"); void p.offsetWidth; p.classList.add("is-flip"); };

const PZ_SCENES = {
  ask(box) {
    const v = (n) => box.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("is-on", x.dataset.v === n));
    pzStep(box, 1);
    pzAt(500, () => pzCursor(box, '[data-t="0"]'));
    pzAt(1300, () => { pzClick(box, '[data-t="0"]'); box.querySelector('[data-t="0"]').classList.add("is-sel"); });
    pzAt(1900, () => { v("form"); pzStep(box, 2); });
    pzAt(2300, () => pzCursor(box, '[data-f="q"]'));
    pzAt(2950, () => pzClick(box, '[data-f="q"]'));
    const e1 = pzType(box.querySelector('[data-f="q"]'), "Client support line", 3000);
    pzAt(e1 + 200, () => pzCursor(box, '[data-f="who"]'));
    pzAt(e1 + 850, () => pzClick(box, '[data-f="who"]'));
    const e2 = pzType(box.querySelector('[data-f="who"]'), "New recruiter", e1 + 900);
    pzAt(e2 + 200, () => pzCursor(box, '[data-c="vm"]', 500));
    pzAt(e2 + 750, () => { pzClick(box, '[data-c="vm"]'); box.querySelector('[data-c="vm"]').classList.add("is-on"); });
    pzAt(e2 + 1000, () => pzCursor(box, '[data-c="rec"]', 450));
    pzAt(e2 + 1500, () => { pzClick(box, '[data-c="rec"]'); box.querySelector('[data-c="rec"]').classList.add("is-on"); });
    pzAt(e2 + 1900, () => { pzStep(box, 3); pzCursor(box, "[data-send]"); });
    pzAt(e2 + 2650, () => { pzClick(box, "[data-send]"); box.querySelector("[data-send]").classList.add("is-loading"); });
    pzAt(e2 + 3300, () => { v("list"); box.querySelector(".pz-cursor").classList.remove("is-on"); pzToast(box, `${pzI("check", 15)}Request sent · HRA-4F2A1C`, "is-ok"); });
  },
  live(box) {
    const A = (s) => box.querySelector(s);
    const pulse = (dir) => { const p = A("[data-pulse]"); p.className = `pz-link-pulse is-${dir}`; void p.offsetWidth; p.classList.add("is-go"); };
    const bubble = (sel, text, me) => { const c = A(sel); c.insertAdjacentHTML("beforeend", `<span class="pz-bub ${me ? "is-me" : "is-them"}">${text}</span>`); };
    const hist = (txt, s) => A("[data-r-hist]").insertAdjacentHTML("afterbegin", `<span class="is-new"><i class="is-${s}"></i>${txt}</span>`);
    pzStep(box, 1);
    pzAt(500, () => pzCursor(box, "[data-a-take]", 800));
    pzAt(1400, () => pzClick(box, "[data-a-take]"));
    pzAt(1500, () => { pzSetPill(A("[data-a-pill]"), "prog"); A("[data-a-track]").dataset.s = "prog"; A("[data-a-take]").hidden = true; A("[data-a-done]").hidden = false; pulse("fwd"); });
    pzAt(2300, () => { pzStep(box, 2); pzSetPill(A("[data-r-pill]"), "prog"); A("[data-r-track]").dataset.s = "prog"; A("[data-bell]").classList.add("is-ring"); hist("In progress · Juan", "prog"); pzToast(A("[data-r-pill]").closest(".pz-win"), `${pzI("bell", 15)}Juan is working on your request`); });
    pzAt(4200, () => { pzStep(box, 3); bubble("[data-r-convo]", "Can you add SMS too?", true); pulse("back"); });
    pzAt(5000, () => bubble("[data-a-convo]", "Can you add SMS too?", false));
    pzAt(5600, () => A("[data-a-convo]").insertAdjacentHTML("beforeend", `<span class="pz-bub is-me is-typing"><i></i><i></i><i></i></span>`));
    pzAt(6500, () => { const t = A("[data-a-convo] .is-typing"); if (t) { t.classList.remove("is-typing"); t.textContent = "Sure, added to both."; } pulse("fwd"); });
    pzAt(7300, () => bubble("[data-r-convo]", "Sure, added to both.", false));
    pzAt(8000, () => { pzStep(box, 4); pzCursor(box, "[data-a-done]", 700); });
    pzAt(8800, () => { pzClick(box, "[data-a-done]"); pzSetPill(A("[data-a-pill]"), "done"); A("[data-a-track]").dataset.s = "done"; A("[data-a-done]").disabled = true; pulse("fwd"); });
    pzAt(9600, () => { pzSetPill(A("[data-r-pill]"), "done"); A("[data-r-track]").dataset.s = "done"; hist("Completed · Juan", "done"); pzToast(A("[data-r-pill]").closest(".pz-win"), `${pzI("check", 15)}Your request is complete`, "is-ok"); A("[data-r-pill]").closest(".pz-win").classList.add("is-celebrate"); box.querySelector(".pz-cursor").classList.remove("is-on"); });
  },
  pipe(box) {
    const A = (s) => box.querySelector(s);
    const ROWS = [["Candidate A", "Service Technician", "Interview", "int"], ["Candidate B", "HVAC Installer", "Submitted", "sub"], ["Candidate C", "Dispatcher", "Offer", "off"], ["Candidate D", "Service Technician", "Hired", "hire", "Jan 5"], ["Candidate E", "Apprentice", "Submitted", "sub"]];
    pzStep(box, 1);
    pzAt(900, () => { A("[data-sync]").classList.add("is-ok"); A("[data-sync] span").textContent = "Updated just now"; });
    pzAt(700, () => pzCursor(box, "[data-sel]"));
    pzAt(1500, () => { pzClick(box, "[data-sel]"); A("[data-menu]").classList.add("is-on"); });
    pzAt(2100, () => pzCursor(box, '[data-opt="1"]', 500));
    pzAt(2700, () => {
      pzClick(box, '[data-opt="1"]'); A("[data-menu]").classList.remove("is-on"); A("[data-sel-label]").textContent = "Brightline HVAC";
      A("[data-rows]").innerHTML = ROWS.map(([n, r, s, c, d], k) => `<div class="pz-pl-row" style="--k:${k}" data-row="${k}"><span class="pz-pl-name"><i>${n.slice(-1)}</i>${n}</span><span>${r}</span><span><b class="pz-chip is-${c}" data-stage>${s}</b></span><span class="pz-pl-sd" data-sd>${d ? `<em class="is-set">${d}</em>` : `<em>+ Add</em>`}</span></div>`).join("");
    });
    pzAt(4100, () => { pzStep(box, 2); const ch = A('[data-row="0"] [data-stage]'); ch.className = "pz-chip is-off is-flip"; ch.textContent = "Offer"; A('[data-row="0"]').classList.add("is-hl"); A("[data-sync] span").textContent = "Candidate A moved to Offer"; });
    pzAt(5600, () => { pzStep(box, 3); A('[data-row="0"]').classList.remove("is-hl"); pzCursor(box, '[data-row="2"] [data-sd] em'); });
    pzAt(6400, () => { pzClick(box, '[data-row="2"] [data-sd] em'); const e = A('[data-row="2"] [data-sd] em'); e.className = "is-edit"; e.textContent = ""; });
    const e1 = pzType({ set textContent(v) { const el = A('[data-row="2"] [data-sd] em'); if (el) el.textContent = v; }, classList: { add() {}, remove() {} } }, "Jan 12", 6500, 90);
    pzAt(e1 + 300, () => { const e = A('[data-row="2"] [data-sd] em'); e.className = "is-set is-flip"; pzToast(box, `${pzI("check", 15)}Start date saved`, "is-ok"); });
    pzAt(e1 + 1400, () => { pzStep(box, 4); pzCursor(box, "[data-dl]"); });
    pzAt(e1 + 2200, () => { pzClick(box, "[data-dl]"); A("[data-file]").classList.add("is-on"); });
    pzAt(e1 + 2700, () => box.querySelector(".pz-cursor").classList.remove("is-on"));
  },
  insights(box) {
    const A = (s) => box.querySelector(s);
    const DATA = [
      { k: [48, 21, 9, 7], lead: { A: 3, B: 2, C: 1, D: 1 } },
      { k: [186, 82, 31, 24], lead: { A: 6, B: 8, C: 4, D: 6 } },
      { k: [540, 236, 88, 69], lead: { A: 19, B: 21, C: 12, D: 17 } }
    ];
    const show = (n) => {
      const d = DATA[n];
      d.k.forEach((v, k) => pzCountUp(A(`[data-kpi="${k}"]`), v));
      d.k.forEach((v, k) => { A(`[data-fn="${k}"]`).style.width = `${Math.max(6, v / d.k[0] * 100)}%`; A(`[data-fnp="${k}"]`).textContent = k ? `${Math.round(v / d.k[k - 1] * 100)}%` : ""; });
      const max = Math.max(...Object.values(d.lead));
      Object.entries(d.lead).sort((a, b) => b[1] - a[1]).forEach(([r, v], rank) => { const row = A(`[data-ld="${r}"]`); row.style.setProperty("--y", rank); row.querySelector("b").style.width = `${v / max * 100}%`; pzCountUp(row.querySelector("em"), v, 700); row.classList.toggle("is-top", rank === 0); });
      const seg = A("[data-seg]"), on = seg.querySelector(`[data-p="${n}"]`), pill = seg.querySelector(".pz-seg-pill");
      seg.querySelectorAll("[data-p]").forEach((b) => b.classList.toggle("is-on", b === on));
      pill.style.width = on.offsetWidth + "px"; pill.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    };
    pzStep(box, 1);
    pzAt(350, () => show(0));
    pzAt(1300, () => pzCursor(box, '[data-p="1"]'));
    pzAt(2100, () => { pzClick(box, '[data-p="1"]'); show(1); });
    pzAt(3200, () => { pzStep(box, 2); A("[data-funnel]").classList.add("is-hl"); pzCursor(box, '[data-fn="2"]', 800); });
    pzAt(4900, () => { pzStep(box, 3); A("[data-funnel]").classList.remove("is-hl"); A("[data-lead]").classList.add("is-hl"); pzCursor(box, '[data-ld="B"]', 800); });
    pzAt(6000, () => pzCursor(box, '[data-p="2"]', 700));
    pzAt(6800, () => { pzClick(box, '[data-p="2"]'); show(2); });
    pzAt(8000, () => { pzStep(box, 4); A("[data-lead]").classList.remove("is-hl"); pzCursor(box, "[data-syncbtn]"); });
    pzAt(8800, () => { pzClick(box, "[data-syncbtn]"); A("[data-syncbtn]").classList.add("is-spin"); A("[data-upd]").textContent = "Syncing…"; });
    pzAt(9800, () => { A("[data-syncbtn]").classList.remove("is-spin"); A("[data-upd]").textContent = "Updated just now"; A("[data-upd]").classList.add("is-flip"); box.querySelector(".pz-cursor").classList.remove("is-on"); });
  }
};

/* ---------- shell ---------- */
function pzMount() {
  if (PZ.el) return PZ.el;
  const el = document.createElement("div");
  el.className = "pz"; el.id = "pz"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Presentation");
  el.innerHTML = `
    <div class="pz-bg" aria-hidden="true"><span class="pz-orb a"></span><span class="pz-orb b"></span><span class="pz-orb c"></span><span class="pz-grid"></span><span class="pz-spot"></span><span class="pz-grain"></span></div>
    <header class="pz-top">
      <span class="pz-brand"><span class="pz-brand-mark"></span>HRA Dashboard</span>
      <span class="pz-section" data-pz-section></span>
      <span class="pz-top-actions">
        <button type="button" class="pz-icon" data-pz-notes title="Presenter notes (N)" aria-label="Presenter notes">${pzI("note", 18)}</button>
        <button type="button" class="pz-icon" data-pz-full title="Full screen (F)" aria-label="Full screen">${pzI("full", 18)}</button>
        <button type="button" class="pz-icon" data-pz-close title="Exit (Esc)" aria-label="Exit presentation">${pzI("x", 18)}</button>
      </span>
    </header>
    <main class="pz-stage" data-pz-stage></main>
    <aside class="pz-notes" data-pz-notepanel hidden><small>Presenter notes</small><p data-pz-notetext></p></aside>
    <footer class="pz-foot">
      <button type="button" class="pz-nav" data-pz-prev aria-label="Previous">${pzI("arrowL", 18)}</button>
      <div class="pz-dots" data-pz-dots>${PZ_SLIDES.map((s, k) => `<button type="button" data-pz-go="${k}" aria-label="Slide ${k + 1}${s.title ? ": " + s.title : ""}"></button>`).join("")}</div>
      <span class="pz-count" data-pz-counter></span>
      <span class="pz-live-slot" data-pz-live></span>
      <button type="button" class="pz-nav is-next" data-pz-next aria-label="Next">${pzI("arrowR", 18)}</button>
    </footer>
    <div class="pz-progress"><span data-pz-bar></span></div>`;
  document.body.appendChild(el);
  const pill = document.createElement("button");
  pill.type = "button"; pill.className = "pz-return"; pill.id = "pz-return"; pill.hidden = true;
  pill.innerHTML = `${pzI("play", 16)}<span>Back to presentation</span><small data-pz-retn></small>`;
  pill.addEventListener("click", () => pzResume());
  document.body.appendChild(pill);

  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-pz-next]")) return pzGo(PZ.i + 1);
    if (t.closest("[data-pz-prev]")) return pzGo(PZ.i - 1);
    const g = t.closest("[data-pz-go]"); if (g) return pzGo(Number(g.dataset.pzGo));
    if (t.closest("[data-pz-close]")) return pzClose();
    if (t.closest("[data-pz-notes]")) return pzToggleNotes();
    if (t.closest("[data-pz-full]")) return pzFull();
    if (t.closest("[data-pz-live-go]")) return pzLive();
    if (t.closest("[data-pz-replay]")) return pzReplay();
  });
  el.addEventListener("input", (e) => { const k = e.target.dataset?.pzEst; if (!k) return; PZ.est[k] = Number(e.target.value); pzCalc(); });
  el.addEventListener("change", (e) => { if (e.target.dataset?.pzEst) e.target.blur(); });
  el.addEventListener("pointerup", (e) => { if (e.target.dataset?.pzEst) setTimeout(() => e.target.blur(), 0); });
  pzTiltBind(el);
  el.addEventListener("transitionrun", (e) => { e.target.getAnimations?.().forEach((a) => { if (a.playbackRate !== 1 / PZ.speed) a.playbackRate = 1 / PZ.speed; }); }, true);   // new hover/state transitions also follow the pace
  el.addEventListener("animationstart", (e) => { e.target.getAnimations?.().forEach((a) => { a.playbackRate = 1 / PZ.speed; }); }, true);
  let sx = null;
  el.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (sx == null || e.target.closest("input")) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) pzGo(PZ.i + (dx < 0 ? 1 : -1)); sx = null; });
  PZ.el = el;
  return el;
}

function pzOpen(start = 0) {
  if (!state.isAdmin) return;   // admins and super admins
  pzMount();
  PZ.live = false;
  $("#pz-return").hidden = true;
  PZ.el.classList.add("is-open");
  document.body.classList.add("pz-on");
  pzGo(start, true);
  pzSlow();
  document.addEventListener("keydown", pzKeys, true);
}
function pzClose() {
  if (!PZ.el) return;
  pzStopScene();
  PZ.el.classList.remove("is-open");
  document.body.classList.remove("pz-on");
  $("#pz-return").hidden = true; PZ.live = false;
  document.removeEventListener("keydown", pzKeys, true);
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}
function pzKeys(e) {
  if (!PZ.el?.classList.contains("is-open")) return;
  if (e.target.matches?.("input, textarea")) { if (e.key === "Escape") e.target.blur(); return; }
  const k = e.key;
  if (["ArrowRight", "ArrowLeft", "PageDown", "PageUp", " ", "Home", "End"].includes(k)) e.stopPropagation();
  if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); pzGo(PZ.i + 1); }
  else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); pzGo(PZ.i - 1); }
  else if (k === "Home") pzGo(0);
  else if (k === "End") pzGo(PZ_SLIDES.length - 1);
  else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); pzClose(); }
  else if (k === "n" || k === "N") pzToggleNotes();
  else if (k === "f" || k === "F") pzFull();
  else if (k === "r" || k === "R") pzReplay();
  else if ((k === "l" || k === "L") && PZ_SLIDES[PZ.i].live) pzLive();
}
function pzGo(n, force) {
  n = Math.max(0, Math.min(PZ_SLIDES.length - 1, n));
  if (n === PZ.i && !force && PZ.el.querySelector(".pz-slide")) return;
  const dir = n >= PZ.i ? 1 : -1;
  pzStopScene();
  PZ.i = n;
  const s = PZ_SLIDES[n], stage = PZ.el.querySelector("[data-pz-stage]");
  stage.querySelectorAll(".pz-slide:not(.is-out)").forEach((old) => { old.classList.add("is-out"); old.style.setProperty("--dir", dir); setTimeout(() => old.remove(), reduceMotion ? 0 : 520 * PZ.speed); });
  const slide = document.createElement("section");
  slide.className = `pz-slide s-${s.id}`; slide.style.setProperty("--dir", dir);
  slide.innerHTML = s.html();
  pzWords(slide);
  stage.appendChild(slide);
  pzSlow();
  PZ.el.querySelector("[data-pz-section]").textContent = s.title || "";
  PZ.el.querySelector("[data-pz-counter]").textContent = `${n + 1} / ${PZ_SLIDES.length}`;
  PZ.el.querySelector("[data-pz-bar]").style.transform = `scaleX(${(n + 1) / PZ_SLIDES.length})`;
  PZ.el.querySelectorAll("[data-pz-go]").forEach((d, k) => { d.classList.toggle("is-on", k === n); d.classList.toggle("is-past", k < n); });
  PZ.el.querySelector("[data-pz-prev]").disabled = n === 0;
  PZ.el.querySelector(".pz-foot [data-pz-next]").disabled = n === PZ_SLIDES.length - 1;
  PZ.el.querySelector("[data-pz-live]").innerHTML =
    (s.scene ? `<button type="button" class="pz-live is-ghost" data-pz-replay title="Replay the demo (R)">${pzI("replay", 14)}Replay</button>` : "") +
    (s.live ? `<button type="button" class="pz-live" data-pz-live-go title="Open the real screen (L)">${pzI("play", 14)}${esc(s.live.label)}</button>` : "");
  PZ.el.querySelector("[data-pz-notetext]").textContent = s.notes || "";
  PZ.el.classList.toggle("is-cover", s.id === "cover");
  if (s.id === "time") pzCalc();
  slide.querySelectorAll("[data-pz-num]").forEach((x) => pzCountUp(x, Number(x.dataset.pzNum)));
  if (s.scene && PZ_SCENES[s.scene]) { const box = slide.querySelector("[data-scene]"); pzAt(reduceMotion ? 100 : 900, () => PZ_SCENES[s.scene](box)); }
}
function pzReplay() { if (PZ_SLIDES[PZ.i].scene) { const cur = PZ.i; PZ.i = -1; pzGo(cur, true); } }
function pzCalc() {
  const { req, mails, min } = PZ.est;
  const hours = (req * 52 / 12) * mails * min / 60;
  PZ.el.querySelectorAll("[data-pz-out]").forEach((o) => { o.textContent = PZ.est[o.dataset.pzOut]; });
  PZ.el.querySelectorAll("[data-pz-est]").forEach((r) => { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty("--p", p + "%"); });
  const h = PZ.el.querySelector("[data-pz-hours]"); if (h) h.textContent = hours < 10 ? hours.toFixed(1) : Math.round(hours);
  const f = PZ.el.querySelector("[data-pz-fine]"); if (f) f.textContent = `${req} requests a week × ${mails} emails × ${min} min, about ${Math.round(hours * 12)} hours a year. An estimate from the numbers above, not a measurement.`;
}
function pzToggleNotes() {
  PZ.notes = !PZ.notes;
  PZ.el.querySelector("[data-pz-notepanel]").hidden = !PZ.notes;
  PZ.el.querySelector("[data-pz-notes]").classList.toggle("is-on", PZ.notes);
}
function pzFull() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function pzLive() {
  const s = PZ_SLIDES[PZ.i]; if (!s.live) return;
  pzStopScene();
  PZ.live = true;
  PZ.el.classList.remove("is-open");
  document.body.classList.remove("pz-on");
  try { s.live.go(); } catch (e) { console.error(e); }
  const pill = $("#pz-return"); pill.querySelector("[data-pz-retn]").textContent = `${PZ.i + 1} / ${PZ_SLIDES.length}`;
  pill.hidden = false; pill.classList.remove("is-in"); void pill.offsetWidth; pill.classList.add("is-in");
}
function pzResume() {
  PZ.live = false;
  $("#pz-return").hidden = true;
  PZ.el.classList.add("is-open");
  document.body.classList.add("pz-on");
  const cur = PZ.i; PZ.i = -1; pzGo(cur, true);
}

/* ==========================================================================
   Meeting assistant (Zoom + free AI). Talks to the Cloudflare helper in
   zoom-helper/worker.js. Nothing about meetings is stored by the dashboard:
   questions and answers live only on this screen until you leave it.
   Who can see it: Super admin → Tools → Meeting assistant (Only me by default).
   ========================================================================== */
const MT = { status: null, loading: false, error: "", qa: [], busy: false, created: null, log: null, demoConnected: false, demoAsked: 0 };
const MT_URL = () => (CFG.meetingAssistant?.helperUrl || "").replace(/\/+$/, "");
const MT_I = {
  zoom: '<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5L4 12z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  next: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
};
const MT_SUGGEST = ["Summarize my last meeting", "What are the next steps from my last meeting?", "Prepare me for my next meeting", "What did we agree with "];

async function mtApi(path, body) {
  if (state.store.demo) return mtDemo(path, body);
  const token = await state.store.idToken();
  const r = await fetch(MT_URL() + path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body || {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.message || "Something went wrong. Please try again."); e.code = d.error; e.status = r.status; throw e; }
  return d;
}
async function mtDemo(path, body) {
  await new Promise((res) => setTimeout(res, path === "/api/ask" ? 1600 : 500));
  const usage = { asked: MT.demoAsked, cap: 20, team: MT.demoAsked + 4, teamCap: 150, created: 0, createCap: 20 };
  if (path === "/api/status") return { connected: MT.demoConnected, zoomEmail: state.user.email, mode: toolMode("meetings"), isSuper: state.isSuper, usage };
  if (path === "/api/connect") { MT.demoConnected = true; return { url: location.pathname + "?zoom=connected" }; }
  if (path === "/api/disconnect") { MT.demoConnected = false; return { ok: true }; }
  if (path === "/api/ask") {
    MT.demoAsked++; usage.asked = MT.demoAsked;
    const next = /next|prep/i.test(body.question);
    return { usage, answer: next
      ? "Your next meeting is **Brightline HVAC weekly** (Dec 8).\n\nWhat happened last time (Dec 1):\n- Reviewed the two open HVAC technician roles\n- Client asked for candidates with commercial experience\n\nOpen items:\n- Send 2 candidates by Friday\n\nSuggested talking points:\n- Confirm the start date for Candidate C\n- Ask about a third opening for the spring"
      : "**Brightline HVAC weekly** (Dec 1):\n- Reviewed the two open HVAC technician roles\n- Client wants commercial experience\n- **Next step:** send 2 candidates by Friday",
      sources: next ? [{ topic: "Brightline HVAC weekly", date: "2026-12-08", kind: "upcoming" }, { topic: "Brightline HVAC weekly", date: "2026-12-01", kind: "summary" }] : [{ topic: "Brightline HVAC weekly", date: "2026-12-01", kind: "summary" }] };
  }
  if (path === "/api/create") return { topic: body.topic, start: body.start, timezone: body.timezone, duration: body.duration, joinUrl: "https://zoom.us/j/0000000000", usage };
  if (path === "/api/log") return { days: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ day: new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), asks: i ? Math.round(Math.random() * 8) : MT.demoAsked, creates: i % 3, people: i ? 2 : 1 })) };
  return {};
}

function mtFormat(text) {
  const lines = String(text || "").split(/\r?\n/);
  let html = "", inList = false;
  for (const raw of lines) {
    const l = raw.trim();
    const item = l.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (item) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${mtInline(item[1])}</li>`; continue; }
    if (inList) { html += "</ul>"; inList = false; }
    if (l) html += `<p>${mtInline(l)}</p>`;
  }
  if (inList) html += "</ul>";
  return html;
}
const mtInline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/#{1,4}\s*/g, "");
const mtDay = (d) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };

async function mtLoad() {
  if (!MT_URL() && !state.store.demo) { MT.status = null; renderMeetings(); return; }
  MT.loading = true; MT.error = ""; renderMeetings();
  try { MT.status = await mtApi("/api/status"); }
  catch (e) { MT.error = e.status === 403 ? "access" : e.message; MT.status = null; }
  MT.loading = false; renderMeetings();
}
function mtHandleReturn() {
  const p = new URLSearchParams(location.search), z = p.get("zoom");
  if (!z) return false;
  p.delete("zoom");
  history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "") + location.hash);
  const msg = { connected: ["Zoom connected", "var(--s-done)"], cancelled: ["Zoom connection cancelled", "#E2632B"], mismatch: ["That Zoom account doesn't match your dashboard email. Sign in to Zoom with your work account and try again.", "#E2632B"], expired: ["That took too long. Please connect Zoom again.", "#E2632B"], error: ["Zoom couldn't be connected. Please try again.", "#E2632B"] }[z] || ["Zoom couldn't be connected.", "#E2632B"];
  setTimeout(() => toast(msg[0], msg[1]), 400);
  return true;
}

function renderMeetings() {
  const root = $("#mt-root"); if (!root) return;
  const s = MT.status, configured = MT_URL() || state.store.demo;
  const head = `<header class="mt-head"><span class="mt-badge">${svgI(MT_I.spark, 14)}New</span><h1 class="hero-title">Meeting assistant</h1>
    <p class="hero-sub">Ask about your own Zoom meetings, or set up a new one. Answers are read from Zoom when you ask; nothing is saved.</p></header>`;
  let body = "";
  if (!configured) {
    body = `<section class="mt-card mt-empty"><span class="mt-hero-ico">${svgI(MT_I.zoom, 30)}</span><h2>Almost ready</h2>
      <p>${state.isSuper ? "The Zoom helper isn't connected to the dashboard yet. Follow <strong>zoom-helper/SETUP.md</strong>, then paste the helper link into <code>config.js</code> under <code>meetingAssistant.helperUrl</code>." : "The meeting assistant is being set up. Check back soon."}</p></section>`;
  } else if (MT.loading && !s) {
    body = `<section class="mt-card mt-skel"><span></span><span></span><span></span></section>`;
  } else if (MT.error) {
    body = `<section class="mt-card mt-empty"><span class="mt-hero-ico">${svgI(MT_I.lock, 28)}</span><h2>${MT.error === "access" ? "Not available yet" : "Couldn't reach the assistant"}</h2>
      <p>${MT.error === "access" ? "The meeting assistant isn't turned on for your account yet." : esc(MT.error)}</p>${MT.error === "access" ? "" : `<button type="button" class="btn btn-ghost" data-mt="retry">Try again</button>`}</section>`;
  } else if (s && !s.connected) {
    body = `<section class="mt-card mt-connect">
      <div class="mt-connect-art" aria-hidden="true"><span class="mt-orb"></span>${svgI(MT_I.zoom, 44)}</div>
      <div class="mt-connect-text"><h2>Connect your Zoom</h2><p>One time only. After that, just ask.</p>
        <ul class="mt-points">
          <li>${svgI(MT_I.eye, 17)}<span><strong>Only your meetings.</strong> Zoom itself limits it to what you can see.</span></li>
          <li>${svgI(MT_I.lock, 17)}<span><strong>Nothing is saved.</strong> Meetings stay in Zoom and are read only when you ask.</span></li>
          <li>${svgI(MT_I.trash, 17)}<span><strong>Disconnect any time</strong> with one click.</span></li>
        </ul>
        <p class="mt-notice">By connecting, you allow the HRA dashboard to read your own Zoom meetings, summaries and transcripts, and to create meetings for you. When you ask a question, the related meeting text is sent to Cloudflare's AI only to write your answer; it isn't stored and isn't used to train AI. For internal HRA business use only.</p>
        <button type="button" class="btn btn-primary mt-connect-btn" data-mt="connect">${svgI(MT_I.zoom, 18)}Connect Zoom</button></div>
    </section>`;
  } else if (s) {
    const u = s.usage || {}, left = Math.max(0, (u.cap || 20) - (u.asked || 0));
    const qa = MT.qa.map((x) => `
      <article class="mt-qa${x.pending ? " is-pending" : ""}${x.error ? " is-error" : ""}">
        <p class="mt-q">${esc(x.q)}</p>
        ${x.pending ? `<div class="mt-thinking"><i></i><i></i><i></i><span>Reading your meetings…</span></div>`
          : x.error ? `<p class="mt-err">${esc(x.error)}</p>`
          : `<div class="mt-a">${mtFormat(x.answer)}</div>
             ${x.sources?.length ? `<div class="mt-src">${x.sources.map((so) => `<span class="mt-chip is-${so.kind}">${svgI(so.kind === "upcoming" ? MT_I.next : so.kind === "transcript" ? MT_I.doc : MT_I.spark, 13)}${esc(so.topic || "Meeting")}<em>${esc(mtDay(so.date))}${so.kind === "upcoming" ? " · next" : so.kind === "transcript" ? " · transcript" : so.kind === "none" ? " · no notes" : ""}</em></span>`).join("")}</div>` : ""}
             <p class="mt-fine">AI answer from your Zoom meetings. Check the original meeting for anything important.</p>`}
      </article>`).join("");
    const c = MT.created;
    body = `
      <div class="mt-grid">
        <section class="mt-card mt-ask">
          <form class="mt-box" data-mt-form="ask">
            <textarea id="mt-q" rows="1" maxlength="500" placeholder="Ask about your meetings…" aria-label="Ask about your meetings"></textarea>
            <button type="submit" class="mt-send" aria-label="Ask" ${MT.busy || !left ? "disabled" : ""}>${svgI(MT_I.send, 18)}</button>
          </form>
          <div class="mt-sugg">${MT_SUGGEST.map((t) => `<button type="button" class="mt-sug" data-mt-sug="${esc(t)}">${esc(t.endsWith(" ") ? t + "…" : t)}</button>`).join("")}</div>
          <div class="mt-list">${qa || `<div class="mt-hint">${svgI(MT_I.spark, 22)}<p>Try <strong>“Summarize my last meeting”</strong> or <strong>“Prepare me for my next meeting”</strong>.</p></div>`}</div>
        </section>
        <aside class="mt-side">
          <section class="mt-card mt-new">
            <h2>${svgI(MT_I.cal, 18)}New Zoom meeting</h2>
            ${c ? `<div class="mt-made"><strong>${esc(c.topic)}</strong><small>${esc(new Date(c.start).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))} · ${esc(String(c.duration))} min</small>
                <div class="mt-link"><input type="text" readonly value="${esc(c.joinUrl)}" aria-label="Join link"/><button type="button" class="btn btn-ghost" data-mt="copy">${svgI(MT_I.copy, 15)}Copy</button></div>
                <button type="button" class="mt-again" data-mt="again">Create another</button></div>`
            : `<form class="mt-form" data-mt-form="create">
                <label><span>Title</span><input name="topic" required maxlength="200" placeholder="e.g. Brightline HVAC check-in"/></label>
                <div class="mt-row"><label><span>Date</span><input name="date" type="date" required/></label><label><span>Time</span><input name="time" type="time" required/></label></div>
                <label><span>Length</span><select name="duration">${[15, 30, 45, 60, 90].map((m) => `<option value="${m}"${m === 30 ? " selected" : ""}>${m} minutes</option>`).join("")}</select></label>
                <label><span>Invite <em>optional, separate with commas</em></span><input name="invitees" placeholder="name@company.com"/></label>
                <button type="submit" class="btn btn-primary" ${MT.busy ? "disabled" : ""}>Create meeting</button>
              </form>`}
          </section>
          <section class="mt-card mt-me">
            <div class="mt-use"><span>Questions today</span><strong>${u.asked || 0}<em> / ${u.cap || 20}</em></strong></div>
            <div class="mt-bar"><span style="width:${Math.min(100, ((u.asked || 0) / (u.cap || 20)) * 100)}%"></span></div>
            <p class="mt-who">${svgI(MT_I.zoom, 15)}Connected as <strong>${esc(s.zoomEmail || state.user.email)}</strong></p>
            <button type="button" class="mt-disc" data-mt="disconnect">Disconnect Zoom</button>
          </section>
          ${state.isSuper ? `<section class="mt-card mt-admin"><h2>Team usage</h2>
            ${MT.log ? `<div class="mt-log">${MT.log.days.map((d) => `<div><span>${esc(mtDay(d.day))}</span><b style="--w:${Math.min(100, d.asks * 5)}%"></b><em>${d.asks} question${d.asks === 1 ? "" : "s"} · ${d.creates} meeting${d.creates === 1 ? "" : "s"}</em></div>`).join("")}</div>
              <p class="mt-fine">Only who and when is logged, never questions or answers. Change who can use it in Super admin → Tools.</p>`
              : `<button type="button" class="btn btn-ghost" data-mt="log">Show this week</button>`}</section>` : ""}
        </aside>
      </div>`;
  }
  root.innerHTML = head + body;
  const ta = $("#mt-q");
  if (ta) { ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; }); ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ta.form.requestSubmit(); } }); }
  const f = $('[data-mt-form="create"]');
  if (f && !f.date.value) { const d = new Date(Date.now() + 864e5); f.date.value = d.toISOString().slice(0, 10); f.time.value = "10:00"; }
}

async function mtAsk(q) {
  q = String(q || "").trim(); if (!q || MT.busy) return;
  MT.busy = true;
  const item = { q, pending: true }; MT.qa.unshift(item); renderMeetings();
  try { const d = await mtApi("/api/ask", { question: q }); Object.assign(item, { pending: false, answer: d.answer, sources: d.sources }); if (d.usage) MT.status.usage = d.usage; }
  catch (e) { Object.assign(item, { pending: false, error: e.message }); if (e.code === "not_connected") { MT.status.connected = false; } }
  MT.busy = false; renderMeetings();
}
async function mtCreate(form) {
  const fd = new FormData(form);
  const body = { topic: fd.get("topic"), start: `${fd.get("date")}T${fd.get("time")}`, duration: Number(fd.get("duration")), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", invitees: String(fd.get("invitees") || "").split(/[,;\s]+/).filter(Boolean) };
  MT.busy = true; renderMeetings();
  try { MT.created = await mtApi("/api/create", body); if (MT.created.usage) MT.status.usage = MT.created.usage; toast("Zoom meeting created", "var(--s-done)"); }
  catch (e) { toast(e.message, "#E2632B"); }
  MT.busy = false; renderMeetings();
}
document.addEventListener("submit", (e) => {
  const f = e.target.closest?.("[data-mt-form]"); if (!f) return;
  e.preventDefault();
  if (f.dataset.mtForm === "ask") { const v = $("#mt-q").value; mtAsk(v); }
  else mtCreate(f);
});
document.addEventListener("click", async (e) => {
  const sug = e.target.closest?.("[data-mt-sug]");
  if (sug) { const t = sug.dataset.mtSug; if (t.endsWith(" ")) { const ta = $("#mt-q"); ta.value = t; ta.focus(); } else mtAsk(t); return; }
  const b = e.target.closest?.("[data-mt]"); if (!b) return;
  const a = b.dataset.mt;
  if (a === "retry") mtLoad();
  else if (a === "connect") {
    b.classList.add("is-loading"); b.disabled = true;
    try { const d = await mtApi("/api/connect"); if (state.store.demo) { toast("Zoom connected (demo)", "var(--s-done)"); mtLoad(); } else location.href = d.url; }
    catch (err) { toast(err.message, "#E2632B"); b.classList.remove("is-loading"); b.disabled = false; }
  }
  else if (a === "disconnect") {
    const yes = await confirmDialog({ title: "Disconnect Zoom?", body: "The dashboard will no longer be able to read your meetings. You can connect again any time.", confirm: "Disconnect", danger: true });
    if (!yes) return; closeOverlay($("#confirm"));
    try { await mtApi("/api/disconnect"); MT.qa = []; MT.created = null; toast("Zoom disconnected", "var(--s-done)"); mtLoad(); } catch (err) { toast(err.message, "#E2632B"); }
  }
  else if (a === "copy") { const v = b.parentElement.querySelector("input").value; try { await navigator.clipboard.writeText(v); toast("Link copied", "var(--s-done)"); } catch { b.parentElement.querySelector("input").select(); } }
  else if (a === "again") { MT.created = null; renderMeetings(); }
  else if (a === "log") { try { MT.log = await mtApi("/api/log"); renderMeetings(); } catch (err) { toast(err.message, "#E2632B"); } }
});

/* ==========================================================================
   Needs assessment (super admins only). Pop-up opened from the Super admin page.
   Type a need, score Impact / Urgency / Effort (1-5), get the ranked list.
   Saved privately in Firestore needs/register (super admins only).
   ========================================================================== */
const NA = { items: [], view: "list", edit: null, loaded: false, loading: false, flash: null, rate: null, sortBy: "score" };
const NA_Q = [
  "Goals: What are your area's top priorities for 2027, and which single metric will tell us whether we're succeeding?",
  "Time: Which manual tasks consume the most hours for you or your team each week, and roughly how many hours do they take?",
  "Data: Which reports or figures do you not fully trust today, and what is the source of the inaccuracy?",
  "Money: Where do you see revenue at risk, such as unbilled hours, under-billing, or spending on tools we don't fully use?",
  "AI: Which repetitive process would deliver the most value if it were automated, and would you or someone on your team like to learn to build it?"
];
// Older needs were saved with 8 answers (previous question set). Map what fits into the new 5.
const NA_OLD_MAP = [5, 1, 3, 4, -1];
const naAns = (n) => { const a = n.answers || []; if (a.length === 8 && !n.qv) return NA_OLD_MAP.map((k) => (k >= 0 ? a[k] || "" : "")); return NA_Q.map((_, i) => a[i] || ""); };
const NA_SCALE = [
  { key: "impact", label: "Impact", q: "How much does it help?", hint: ["A little", "A little more", "One team", "Several teams", "The whole company"] },
  { key: "urgency", label: "Urgency", q: "How soon is it needed?", hint: ["Can wait", "Next quarter", "This quarter", "This month", "Now / has a deadline"] },
  { key: "effort", label: "Effort", q: "How much work is it?", hint: ["Under a day", "A few days", "1–2 weeks", "3–4 weeks", "A month or more"] }
];
const NA_STATUS = ["New", "In progress", "Done", "Parked"];
const NA_SEED = [
  ["Billable hours don't always reach invoices", "Kristin", 5, 5, 3, false, "Taylor 115 hours over; Kebaka ~50 hours short"],
  ["Staffing launch Jan 1: payroll, HR, systems", "Ryan, John", 5, 5, 4, "2027-01-01", "Hard date: January 1, 2027"],
  ["Warning when an account runs over hours", "Kristin", 4, 4, 3, false, "AMBAC at 68 hours a week"],
  ["Pick a new ATS", "Jeff", 5, 4, 4, false, ""],
  ["Move to QuickBooks Online", "Kristin", 4, 4, 4, false, ""],
  ["Which job boards actually work (Indeed +30%)", "Aaron", 4, 3, 3, false, "Indeed ~30% more next year"],
  ["Website relaunch Jan 4", "Aaron", 3, 5, 3, false, "Hard date: January 4, 2027"],
  ["Take over Nick's dashboard", "Aaron", 4, 3, 3, false, ""],
  ["Request Center: roll out to everyone", "Aaron", 3, 3, 2, false, "", "In progress"],
  ["Client Pipeline: AMs stop doing work twice", "Holly, Jeff", 4, 3, 2, false, "", "In progress"],
  ["Second LinkedIn seat decision", "Jeff", 3, 3, 2, false, "$722/month per seat"],
  ["Close onboarding tickets with Vector Choice", "Kristin", 2, 3, 1, false, ""],
  ["Gilmer billing setup", "Jeff", 3, 3, 3, false, ""],
  ["Easier access to Zoom recordings", "Aaron", 2, 2, 2, false, ""]
];
const naId = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/* Score out of 10.
   Base = Impact × Urgency × Effort multiplier (under a day ×1 … a month or more ×0.5), so it runs from 0.5 to 25.
   Base 0.5 scores 1 and base 25 scores 10 (proportional in between); then Value and Deadline adjust it, kept between 1 and 10.
   Ranking uses the unrounded, uncapped number so ties at 10 still order sensibly. */
const NA_EFF = [0, 1, 0.875, 0.75, 0.625, 0.5];
const naBase = (n) => n.impact * n.urgency * NA_EFF[n.effort];
const naRaw = (n) => (n.impact && n.urgency && n.effort) ? (1 + 9 * (naBase(n) - 0.5) / 24.5) * naValue(n).f * naDeadline(n).f : 0;
const naScore = (n) => { const r = naRaw(n); return r ? Math.min(10, Math.max(1, Math.round(r * 10) / 10)) : 0; };
/* Hard deadline: the closer the date, the bigger the boost. The boost is fixed when you save the date
   (n.deadlineF for n.deadlineFor); it doesn't change on its own as the date gets closer. Change the date to recalculate. */
const NA_DL = [
  { max: 7, f: 1.5, label: "Due within a week (or overdue)" },
  { max: 30, f: 1.3, label: "Due within a month" },
  { max: 90, f: 1.15, label: "Due within 3 months" },
  { max: Infinity, f: 1.05, label: "Due in more than 3 months" }
];
function naDeadline(n) {
  if (!n?.deadline || !n.deadlineDate) return { f: 1, none: true, label: n?.deadline ? "No date yet: no change" : "" };
  const due = new Date(n.deadlineDate + "T12:00"), today = new Date(); today.setHours(12, 0, 0, 0);
  const days = Math.round((due - today) / 864e5);
  const frozen = n.deadlineFor === n.deadlineDate && Number(n.deadlineF) > 0;
  const band = frozen ? (NA_DL.find((b) => b.f === Number(n.deadlineF)) || { f: Number(n.deadlineF), label: "Set when saved" }) : NA_DL.find((b) => days <= b.max);
  const when = days < 0 ? `${-days} day${days === -1 ? "" : "s"} overdue` : days === 0 ? "due today" : `in ${days} day${days === 1 ? "" : "s"}`;
  return { f: band.f, days, when, frozen, setOn: n.deadlineSetOn, label: band.label, date: due.toLocaleDateString("en-US", { month: "short", day: "numeric", year: due.getFullYear() !== today.getFullYear() ? "numeric" : undefined }) };
}
/* Value: each need's own cost & benefit adjusts its score. No numbers yet (or still to confirm) = no change. */
const NA_VALUE = [
  { f: 0.8, label: "Loses money in year 1" },
  { f: 1.1, label: "Up to 50% return in year 1" },
  { f: 1.25, label: "50% to 150% return in year 1" },
  { f: 1.5, label: "Over 150% return, or no cost to build" }
];
function naValue(n) {
  const c = naCb(n);
  if (!c.ok) return { f: 1, label: "No cost & benefit yet: no change", none: true };
  if (c.mid < 0) return NA_VALUE[0];
  if (c.roi == null || c.roi > 150) return NA_VALUE[3];
  return c.roi > 50 ? NA_VALUE[2] : NA_VALUE[1];
}
const naFmt = (v) => (Math.round(v * 10) / 10).toFixed(1);
/* Ranking: highest score first (ties: the one added first). A need moved by hand keeps its
   place (manualRank) until you reset it. Completed needs leave the ranking and go to the archive. */
function naRanked(items = NA.items) {
  const open = items.filter((n) => n.status !== "Done");
  const auto = open.filter((n) => !n.manualRank).sort((a, b) => (naRaw(b) - naRaw(a)) || String(a.createdAt).localeCompare(String(b.createdAt)));
  const manual = open.filter((n) => n.manualRank).sort((a, b) => (a.manualRank - b.manualRank) || String(a.movedAt || "").localeCompare(String(b.movedAt || "")));
  const active = [...auto];
  manual.forEach((n) => active.splice(Math.min(Math.max(n.manualRank - 1, 0), active.length), 0, n));
  const done = items.filter((n) => n.status === "Done").sort((a, b) => String(b.completedAt || "").localeCompare(String(a.completedAt || "")));
  active.forEach((n, i) => { n._rank = i + 1; }); done.forEach((n) => { n._rank = null; });
  return { active, done };
}
const NA_ICON = '<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 17h8"/>';

// The ranked list is a full page (menu → Needs assessment). Adding or editing a need opens a pop-up.
function naOpen() { if (state.isSuper && !sjHidden("needs")) setTool("needs"); }
async function naOpenPage() {
  if (!state.isSuper || sjHidden("needs")) return;
  NA.view = "list"; NA.edit = null;   // always open on the ranked list; the person chooses what to open
  if (!NA.loaded) {
    NA.loading = true; naRender();
    try { const d = await state.store.getNeeds(); NA.items = Array.isArray(d?.items) ? d.items : []; NA.rate = Number(d?.rate) > 0 ? Number(d.rate) : null; NA.loaded = true; }
    catch (e) { console.error(e); NA.error = e?.code === "permission-denied" ? "Reading is blocked. Publish the latest firestore.rules." : "Couldn't load. Check your connection."; }
    NA.loading = false;
  }
  naRender();
}
let naSaveTimer = null;
function naSaveSoon() { clearTimeout(naSaveTimer); naSaveTimer = setTimeout(() => naSave(), 700); }
async function naSave(msg) {
  clearTimeout(naSaveTimer);
  try { await state.store.saveNeeds({ items: NA.items.map(({ _rank, ...n }) => n), rate: NA.rate || null, updatedAt: new Date().toISOString(), updatedBy: state.user?.name || "" }); if (msg) toast(msg, "var(--s-done)"); return true; }
  catch (e) { console.error(e); toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); return false; }
}
function naRender(dir) {
  const page = $("#needs-root"), ov = $("#na");
  if (NA.view === "form") {
    const body = $("#na-body"); if (!body) return;
    body.innerHTML = naFormHtml();
    if (ov.hidden) openOverlay(ov);
    $("#na .sheet").scrollTop = 0;
    naLive(); naCbLive(); setTimeout(() => $("#na-need")?.focus({ preventScroll: true }), 260);
    return;
  }
  if (ov && !ov.hidden) closeOverlay(ov);
  if (!page) return;
  page.innerHTML = `<div class="na-page${dir ? "" : " is-anim"}">${naListHtml()}</div>`;
  if (NA.flash) { const row = $(`[data-na-row="${NA.flash}"]`); if (row) { row.classList.add("is-flash"); setTimeout(() => row.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }), 120); } NA.flash = null; }
}
function naListHtml() {
  const head = `<header class="na-phead"><div><h1 class="hero-title">Needs assessment</h1><p class="hero-sub">Type what you heard, score it, and the list ranks itself.</p></div>${NA.items.length && !NA.loading ? `<div class="na-actions"><button type="button" class="btn btn-ghost" data-na-xlsx><span class="btn-text">${svgI('<path d="M12 4v12M7.5 11.5L12 16l4.5-4.5"/><path d="M4 18v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1"/>', 16)}Excel</span><span class="spinner" aria-hidden="true"></span></button><button type="button" class="btn btn-primary" data-na-new>${svgI('<path d="M12 5v14M5 12h14"/>', 16)}Add a need</button></div>` : ""}</header>`;
  if (NA.loading) return head + `<div class="na-empty"><span class="spinner na-spin"></span></div>`;
  if (NA.error) return head + `<div class="na-empty"><p>${esc(NA.error)}</p></div>`;
  if (!NA.items.length) return head + `<div class="na-empty">
      <div class="na-empty-ico">${svgI(NA_ICON, 30)}</div>
      <h3>No needs yet</h3><p>Start with the 14 needs already gathered from Aaron's guide, or add your first one.</p>
      <div class="na-empty-btns"><button type="button" class="btn btn-ghost" data-na-seed>Load starting list (14)</button><button type="button" class="btn btn-primary" data-na-new>${svgI('<path d="M12 5v14M5 12h14"/>', 16)}Add a need</button></div></div>`;
  const { active, done } = naRanked();
  const max = 10;

  const UP = svgI('<path d="M6 15l6-6 6 6"/>', 16), DOWN = svgI('<path d="M6 9l6 6 6-6"/>', 16), TICK = svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 15);
  const row = (n, i, last) => { const s = naScore(n); const isDone = n.status === "Done"; return `
    <div role="button" tabindex="0" class="na-row${n.status === "Parked" ? " is-parked" : ""}${isDone ? " is-done" : ""}${n.manualRank && !isDone ? " is-moved" : ""}" data-na-row="${esc(n.id)}" style="--i:${Math.min(i, 20)}" aria-label="Edit ${esc(n.need)}">
      <button type="button" class="na-tick${isDone ? " is-on" : ""}" data-na-done="${esc(n.id)}" aria-pressed="${isDone}" title="${isDone ? "Mark as not complete" : "Mark complete"}" aria-label="${isDone ? "Mark as not complete" : "Mark complete"}">${TICK}</button>
      <span class="na-rank${n._rank && n._rank <= 3 ? " is-top" : ""}">${n._rank ?? "✓"}</span>
      <span class="na-main"><strong>${esc(n.need)}</strong><small>${esc(n.by || "No one named")}${n.deadline ? ((d) => ` · <em class="na-dl" title="${esc(d.label)}">${d.none ? "Deadline" : `Deadline ${esc(d.date)}${isDone ? "" : ` ×${d.f}`}`}</em>`)(naDeadline(n)) : ""}${isDone && n.completedAt ? ` · Completed ${esc(new Date(n.completedAt).toLocaleDateString())}` : ""}${n.manualRank && !isDone ? ` · <em class="na-moved">Moved by hand</em> <button type="button" class="na-reset" data-na-reset="${esc(n.id)}" title="Put it back where its score places it">Back to score order</button>` : ""}</small></span>
      <span class="na-iue" aria-label="Impact ${n.impact}, Urgency ${n.urgency}, Effort ${n.effort}"><i title="Impact">${n.impact}</i><i title="Urgency">${n.urgency}</i><i title="Effort">${n.effort}</i></span>
      <span class="na-score"><b>${naFmt(s)}${naValue(n).none ? "" : `<small class="na-vf ${naValue(n).f < 1 ? "is-down" : "is-up"}" title="${esc(naValue(n).label)}">×${naValue(n).f}</small>`}</b><span class="na-bar"><span style="width:${Math.max(6, (s / max) * 100)}%"></span></span></span>
      <span class="na-y1">${naCbTag(n)}</span>
      <span class="na-st st-${esc(n.status.toLowerCase().replace(/\s+/g, "-"))}">${esc(isDone ? "Complete" : n.status)}</span>
      ${isDone ? `<span class="na-move"></span>` : `<span class="na-move"><button type="button" data-na-move="${esc(n.id)}:up" ${i === 0 ? "disabled" : ""} title="Move up" aria-label="Move up">${UP}</button><button type="button" data-na-move="${esc(n.id)}:down" ${last ? "disabled" : ""} title="Move down" aria-label="Move down">${DOWN}</button></span>`}
    </div>`; };
  return head + `
    <div class="na-bar-top">
      <p class="na-sum"><strong>${active.length}</strong> ranked${done.length ? ` · ${done.length} completed` : ""}<span>Score out of 10: Impact × Urgency, reduced by Effort, then adjusted by Value and Deadline. Use the arrows to move a need by hand; tick it when it's done.</span></p>
    </div>
    <div class="na-cols" aria-hidden="true"><span></span><span>#</span><span>Need</span><span class="na-iue"><i>I</i><i>U</i><i>E</i></span><span>Score</span><span>Year 1</span><span>Status</span><span>Move</span></div>
    <div class="na-list">${active.length ? active.map((n, i) => row(n, i, i === active.length - 1)).join("") : `<p class="na-allclear">Everything is complete. Nice work.</p>`}</div>
    ${done.length ? `<details class="na-archive"${NA.archiveOpen ? " open" : ""}><summary>${svgI('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>', 17)}<span>Completed</span><b>${done.length}</b>${CHEV}</summary><div class="na-list">${done.map((n, i) => row(n, i, false)).join("")}</div></details>` : ""}`;
}
function naFormHtml() {
  const n = NA.edit;
  const isNew = !NA.items.some((x) => x.id === n.id);
  const scale = (s) => `
    <div class="na-scale" data-na-scale="${s.key}">
      <div class="na-scale-head"><strong>${s.label}</strong><span>${s.q}</span></div>
      <div class="na-pick" role="radiogroup" aria-label="${s.label}">${[1, 2, 3, 4, 5].map((v) => `<button type="button" role="radio" aria-checked="${n[s.key] === v}" class="${n[s.key] === v ? "is-on" : ""}" data-na-set="${s.key}:${v}">${v}</button>`).join("")}</div>
      <small class="na-hint">${n[s.key] ? esc(s.hint[n[s.key] - 1]) : "Pick 1 to 5"}</small>
    </div>`;
  return `
    <div class="modal-head"><span class="type-icon">${svgI(NA_ICON, 22)}</span><div><h2 id="na-title">${isNew ? "Add a need" : "Edit need"}</h2><p>What's the problem, who raised it, and how does it score?</p></div></div>
    <div class="na-form">
      <label class="field"><span class="field-label">Need</span><input id="na-need" maxlength="160" value="${esc(n.need)}" placeholder="e.g. Billable hours don't always reach invoices" /></label>
      <div class="na-two">
        <label class="field"><span class="field-label">Raised by</span><input id="na-by" maxlength="80" value="${esc(n.by)}" placeholder="e.g. Kristin" /></label>
        <label class="field"><span class="field-label">Status</span><select id="na-status">${NA_STATUS.map((s) => `<option${s === n.status ? " selected" : ""}>${s}</option>`).join("")}</select></label>
      </div>
      <label class="field"><span class="field-label">Example and number <span class="opt">(optional)</span></span><input id="na-ex" maxlength="200" value="${esc(n.example)}" placeholder="e.g. Taylor ran 115 hours over" /></label>

      <details class="na-qs"${isNew ? " open" : ""}><summary><span>What I heard: the ${NA_Q.length} questions</span><small>${n.answers?.filter(Boolean).length || 0} of ${NA_Q.length} answered · optional</small>${CHEV}</summary>
        <div class="na-qs-list">${NA_Q.map((q, i) => `<label class="field"><span class="field-label"><b>${i + 1}</b><em class="na-topic">${esc(q.split(":")[0])}</em> ${esc(q.replace(/^[^:]+: /, ""))}</span><textarea data-na-ans="${i}" rows="2" maxlength="800">${esc(n.answers?.[i] || "")}</textarea></label>`).join("")}</div>
      </details>

      <details class="na-qs na-cbx"${isNew ? " open" : ""}><summary><span>Cost &amp; benefit</span><small id="na-cb-sum">${esc(naCbSummary(n))}</small>${CHEV}</summary>
        ${naCbHtml()}
      </details>

      <div class="na-score-box">
        <div class="na-scales">${NA_SCALE.map(scale).join("")}</div>
        <div class="na-dlbox">
          <label class="na-deadline"><input type="checkbox" id="na-deadline"${n.deadline ? " checked" : ""} /><span class="na-sw"></span><span><strong>Has a hard deadline</strong><small>The sooner the date, the higher it ranks.</small></span></label>
          <div class="na-dl-row" id="na-dl-row"${n.deadline ? "" : " hidden"}><label class="na-dl-date"><span>Due</span><input type="date" id="na-dl-date" value="${esc(n.deadlineDate || "")}" aria-label="Deadline date" /></label><span class="na-dl-eff" id="na-dl-eff"></span></div>
        </div>
        <div class="na-result" id="na-result" aria-live="polite"></div>
      </div>
    </div>
    <div class="modal-actions na-foot">
      ${isNew ? "" : `<button type="button" class="btn su-danger na-del" data-na-del>Delete</button>`}
      <button type="button" class="btn btn-ghost" data-na-back>Cancel</button>
      <button type="button" class="btn btn-primary" data-na-save><span class="btn-text">${isNew ? "Add and rank" : "Save"}</span><span class="spinner" aria-hidden="true"></span></button>
    </div>`;
}
function naReadForm() {
  const n = NA.edit; if (!n) return;
  n.need = $("#na-need")?.value.trim() ?? n.need;
  n.by = $("#na-by")?.value.trim() ?? n.by;
  n.example = $("#na-ex")?.value.trim() ?? n.example;
  n.status = $("#na-status")?.value || n.status;
  n.deadline = Boolean($("#na-deadline")?.checked);
  n.deadlineDate = $("#na-dl-date")?.value ?? n.deadlineDate ?? "";
  n.answers = NA_Q.map((_, i) => $(`[data-na-ans="${i}"]`)?.value.trim() ?? n.answers?.[i] ?? "");
}
function naLive() {
  const box = $("#na-result"); if (!box) return;
  const n = NA.edit; const s = naScore(n);
  const dlRow = $("#na-dl-row"); if (dlRow) dlRow.hidden = !n.deadline;
  const dlEff = $("#na-dl-eff"); if (dlEff) { const d = naDeadline(n); dlEff.textContent = !n.deadline ? "" : d.none ? "Pick a date to raise its priority." : d.frozen ? `Score ×${d.f} · set ${d.setOn ? new Date(d.setOn).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "when saved"}` : `${d.when[0].toUpperCase() + d.when.slice(1)} · score ×${d.f}`; dlEff.className = "na-dl-eff"; }
  if (!s) { box.innerHTML = `<span class="na-res-wait">Pick all three grades to see the score and where it ranks.</span>`; box.classList.remove("is-ready"); return; }
  const others = NA.items.filter((x) => x.id !== n.id);
  const { active } = naRanked([...others.map((x) => ({ ...x })), { ...n, status: n.status === "Done" ? "Done" : n.status }]);
  const me = active.find((x) => x.id === n.id);
  box.classList.add("is-ready");
  box.innerHTML = `
    <div class="na-res-score"><span>Score</span><b>${naFmt(s)}<em class="na-of10">/10</em></b><small>${n.impact} × ${n.urgency} × ${NA_EFF[n.effort]} = ${naFmt(naBase(n))} of 25${naValue(n).none ? "" : ` × ${naValue(n).f} value`}${naDeadline(n).none ? "" : ` × ${naDeadline(n).f} deadline`}</small></div>
    <div class="na-res-rank"><span>Ranks</span><b>${me ? `#${me._rank}` : "Done"}</b><small>${me ? `of ${active.length}${n.manualRank ? " · moved by hand" : ""}` : "not ranked"}</small></div>
    <p class="na-res-say">${naValue(n).none ? "" : `<b class="na-res-val">Value ×${naValue(n).f}: ${esc(naValue(n).label)}.</b> `}${me ? (me._rank <= 3 ? "Top three: this is what you work on next." : me._rank <= Math.ceil(active.length / 2) ? "Upper half: worth planning soon." : "Lower half: it waits until the items above are done.") : "Marked complete, so it moves to the Completed archive."}</p>`;
}
function naNew() {
  NA.edit = { id: naId(), need: "", by: "", example: "", impact: 0, urgency: 0, effort: 0, deadline: false, status: "New", answers: NA_Q.map(() => ""), qv: 2, createdAt: new Date().toISOString() };
  NA.view = "form"; naRender("fwd");
}
function naEditOpen(id) {
  const n = NA.items.find((x) => x.id === id); if (!n) return;
  NA.edit = JSON.parse(JSON.stringify({ ...n, answers: naAns(n), qv: 2 })); delete NA.edit._rank;
  NA.view = "form"; naRender("fwd");
}
async function naCommit(btn) {
  naReadForm(); const n = NA.edit;
  if (!n.need) { const f = $("#na-need")?.closest(".field"); f?.classList.add("is-invalid"); $("#na-need")?.focus(); setTimeout(() => f?.classList.remove("is-invalid"), 900); return; }
  if (!naScore(n)) { const miss = NA_SCALE.find((s) => !n[s.key]); const el = $(`[data-na-scale="${miss.key}"]`); el?.classList.add("is-missing"); el?.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" }); setTimeout(() => el?.classList.remove("is-missing"), 1200); return; }
  if (NA.items.length >= 300 && !NA.items.some((x) => x.id === n.id)) { toast("The list is full (300). Delete some done items first.", "#E2632B"); return; }
  btn.classList.add("is-loading"); btn.disabled = true;
  const prev = NA.items;
  n.updatedAt = new Date().toISOString();
  if (n.deadline && n.deadlineDate) { if (n.deadlineFor !== n.deadlineDate || !(Number(n.deadlineF) > 0)) { const live = naDeadline({ deadline: true, deadlineDate: n.deadlineDate }); n.deadlineF = live.f; n.deadlineFor = n.deadlineDate; n.deadlineSetOn = n.updatedAt; } }
  else { n.deadlineF = null; n.deadlineFor = null; n.deadlineSetOn = null; }
  if (n.status === "Done" && !n.completedAt) { n.completedAt = n.updatedAt; n.manualRank = null; }
  if (n.status !== "Done") n.completedAt = null;
  NA.items = prev.some((x) => x.id === n.id) ? prev.map((x) => x.id === n.id ? n : x) : [...prev, n];
  const { active } = naRanked(); const me = active.find((x) => x.id === n.id);
  const ok = await naSave(me ? `Saved: ranks #${me._rank} of ${active.length}` : "Saved and moved to Completed");
  if (!ok) { NA.items = prev; btn.classList.remove("is-loading"); btn.disabled = false; return; }
  NA.flash = n.id; NA.edit = null; NA.view = "list"; naRender("back");
}
async function naDelete() {
  const n = NA.edit; if (!n) return;
  const yes = await confirmDialog({ title: "Delete this need?", body: `"${n.need || "Untitled"}" will be removed from the list.`, confirm: "Delete", danger: true });
  if (!yes) return;
  closeOverlay($("#confirm"));
  const prev = NA.items; NA.items = prev.filter((x) => x.id !== n.id);
  if (!(await naSave("Need deleted"))) { NA.items = prev; return; }
  NA.edit = null; NA.view = "list"; naRender("back");
}
async function naSeed(btn) {
  btn.disabled = true;
  const now = Date.now();
  NA.items = NA_SEED.map(([need, by, impact, urgency, effort, deadline, example, status], i) => ({ id: naId() + i, need, by, impact, urgency, effort, deadline: Boolean(deadline), deadlineDate: typeof deadline === "string" ? deadline : "", ...(typeof deadline === "string" ? { deadlineF: naDeadline({ deadline: true, deadlineDate: deadline }).f, deadlineFor: deadline, deadlineSetOn: new Date(now).toISOString() } : {}), example, status: status || "New", answers: NA_Q.map(() => ""), qv: 2, createdAt: new Date(now + i).toISOString() }));
  if (!(await naSave("Starting list loaded"))) { NA.items = []; btn.disabled = false; return; }
  naRender();
}
async function naExcel(btn) {
  btn.classList.add("is-loading"); btn.disabled = true;
  try {
    const ExcelJS = await loadExcel();
    const wb = new ExcelJS.Workbook(); wb.creator = "HRA Dashboard"; wb.created = new Date();
    const NAVY = "FF00377F", thin = { style: "thin", color: { argb: "FFD9E2EF" } }, box = { top: thin, left: thin, bottom: thin, right: thin };
    const head = (ws, r, labels) => { const row = ws.getRow(r); labels.forEach((l, i) => { const c = row.getCell(i + 1); c.value = l; c.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" }, size: 10 }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = box; }); row.height = 22; };
    const title = (ws, t, s) => { ws.getCell("A1").value = t; ws.getCell("A1").font = { name: "Arial", bold: true, size: 16, color: { argb: "FF0A1E3F" } }; ws.getCell("A2").value = s; ws.getCell("A2").font = { name: "Arial", size: 10, color: { argb: "FF62789A" } }; };
    const { active, done } = naRanked(); const all = [...active, ...done];
    // Cost & benefit columns: numbers (with a Year-1 formula) when every line is a single value; text ranges otherwise.
    const CBH = ["Build cost ($)", "Ongoing / yr ($)", "Benefit / yr ($)", "Year-1 savings ($)", "ROI", "Payback (months)", "Confidence", "To confirm", "Value ×", "Deadline date", "Deadline ×"];
    const cbCells = (ws, row, r, n, c0) => {
      const c = naCb(n), col = (i) => ws.getColumn(c0 + i).letter;
      const b = naLine(n, "build"), o = naLine(n, "ongoing"), g = naLine(n, "benefit");
      const val = (x) => x.conf === "unknown" ? "To confirm" : x.conf === "empty" ? "" : x.lo === x.hi ? x.lo : `${naUsd(x.lo)} to ${naUsd(x.hi)}`;
      const vals = [val(b), o.conf === "empty" ? 0 : val(o), val(g)];
      const single = vals.every((v) => typeof v === "number") && c.ok;
      const tbcTxt = NA_CB_LINES.filter(([k]) => n.cb?.[k]?.st === "unknown").map(([k, label]) => `${label}: ${n.cb[k].who || "?"}${n.cb[k].when ? " by " + n.cb[k].when : ""}`).join("; ");
      const out = [...vals,
        single ? { formula: `${col(2)}${r}-${col(0)}${r}-${col(1)}${r}`, result: c.y1.lo } : c.ok ? naRange(c.y1) : "",
        c.ok && c.roi != null ? (single ? { formula: `IF((${col(0)}${r}+${col(1)}${r})=0,"",${col(3)}${r}/(${col(0)}${r}+${col(1)}${r}))`, result: c.roi / 100 } : Math.round(c.roi) / 100) : "",
        c.ok ? (c.pay == null ? "Never" : Math.round(c.pay * 10) / 10) : "",
        c.ok ? NA_CONF[c.conf][0] : NA_CONF[c.conf][0], tbcTxt, naValue(n).f, n.deadline && n.deadlineDate ? new Date(n.deadlineDate + "T12:00") : "", naDeadline(n).f];
      out.forEach((v, i) => { const cell = row.getCell(c0 + i); cell.value = v; cell.border = box; cell.font = { name: "Arial", size: 10, bold: i === 3, color: { argb: i === 3 ? NAVY : "FF0A1E3F" } }; cell.alignment = { vertical: "middle", horizontal: i === 7 ? "left" : "center", wrapText: i === 7 };
        if (i <= 3 && (typeof v === "number" || v?.formula)) cell.numFmt = '"$"#,##0;[Red]-"$"#,##0';
        if (i === 4) cell.numFmt = "0%"; if (i === 8 || i === 10) { cell.numFmt = "0.00"; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i === 8 ? "FFE5F6EF" : "FFFFF1E6" } }; } if (i === 9) cell.numFmt = "mmm d, yyyy"; });
      ws.getCell(`G${r}`).value = { formula: `MIN(10,MAX(1,ROUND((1+9*(D${r}*E${r}*CHOOSE(F${r},1,0.875,0.75,0.625,0.5)-0.5)/24.5)*${col(8)}${r}*${col(10)}${r},1)))`, result: naScore(n) };
    };
    const sheet = (name, heading, sub, list, isDone) => {
      const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 4, showGridLines: false }] });
      title(ws, heading, sub);
      head(ws, 4, [isDone ? "Completed" : "Rank", "Need", "Raised by", "Impact", "Urgency", "Effort", "Score", isDone ? "Deadline" : "Placed by", "Deadline", "Example and number"].filter((_, k) => !(isDone && k === 8)).concat(CBH));
      list.forEach((n, i) => {
        const r = 5 + i; const row = ws.getRow(r);
        const first = isDone ? (n.completedAt ? new Date(n.completedAt).toLocaleDateString() : "") : n._rank;
        row.values = isDone
          ? [first, n.need, n.by, n.impact, n.urgency, n.effort, { formula: `MIN(10,MAX(1,ROUND(1+9*(D${r}*E${r}*CHOOSE(F${r},1,0.875,0.75,0.625,0.5)-0.5)/24.5,1)))`, result: naScore(n) }, n.deadline ? "Yes" : "", n.example || ""]
          : [first, n.need, n.by, n.impact, n.urgency, n.effort, { formula: `MIN(10,MAX(1,ROUND(1+9*(D${r}*E${r}*CHOOSE(F${r},1,0.875,0.75,0.625,0.5)-0.5)/24.5,1)))`, result: naScore(n) }, n.manualRank ? "Moved by hand" : "Score", n.deadline ? "Yes" : "", n.example || ""];
        const wide = isDone ? 9 : 10;
        row.eachCell({ includeEmpty: true }, (c, col) => { c.border = box; c.font = { name: "Arial", size: 10, bold: col === 1 || col === 7, color: { argb: col === 7 || col === 1 ? NAVY : "FF0A1E3F" } }; c.alignment = { vertical: "middle", wrapText: col === 2 || col === wide, horizontal: col === 2 || col === 3 || col === wide ? "left" : "center" }; });
        ws.getCell(`G${r}`).numFmt = "0.0";
        cbCells(ws, row, r, n, isDone ? 10 : 11);
        [4, 5, 6].forEach((col) => { row.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF7CC" } }; });
      });
      (isDone ? [12, 46, 16, 9, 9, 9, 9, 10, 40] : [7, 46, 16, 9, 9, 9, 9, 14, 10, 40]).concat([14, 14, 14, 15, 9, 11, 12, 24, 9, 13, 11]).forEach((w, k) => { ws.getColumn(k + 1).width = w; });
    };
    sheet("Register", "Register: ranked list", `Ranked by score out of 10 (Impact × Urgency, reduced by Effort, then Value and Deadline); "Moved by hand" rows were placed manually. Same order as the dashboard. Exported ${new Date().toLocaleString()} by ${state.user?.name || ""}.`, active, false);
    if (done.length) sheet("Completed", "Completed needs", "Ticked as complete on the dashboard, newest first.", done, true);

    const qa = wb.addWorksheet("What I heard", { views: [{ state: "frozen", ySplit: 4, xSplit: 2, showGridLines: false }] });
    title(qa, `What I heard: answers to the ${NA_Q.length} questions`, "One row per need, same order as the register.");
    head(qa, 4, ["Rank", "Need", ...NA_Q.map((q, i) => `${i + 1}. ${q}`)]);
    qa.getRow(4).height = 60;
    all.forEach((n, i) => { const row = qa.getRow(5 + i); row.values = [n._rank ?? "Completed", n.need, ...naAns(n)]; row.eachCell({ includeEmpty: true }, (c) => { c.border = box; c.font = { name: "Arial", size: 10 }; c.alignment = { vertical: "top", wrapText: true }; }); });
    qa.getColumn(1).width = 7; qa.getColumn(2).width = 34; for (let k = 3; k < 3 + NA_Q.length; k++) qa.getColumn(k).width = 38;

    const sc = wb.addWorksheet("Scoring", { views: [{ showGridLines: false }] });
    title(sc, "How the score works", "Three grades from 1 to 5. Higher score = do it first.");
    head(sc, 4, ["Grade", "1", "3", "5"]);
    NA_SCALE.forEach((s, i) => { const row = sc.getRow(5 + i); row.values = [`${s.label}: ${s.q.toLowerCase()}`, s.hint[0], s.hint[2], s.hint[4]]; row.eachCell((c, col) => { c.border = box; c.font = { name: "Arial", size: 10, bold: col === 1 }; c.alignment = { vertical: "middle", horizontal: col === 1 ? "left" : "center" }; }); });
    sc.getCell("A9").value = "Score (1 to 10): base = Impact × Urgency × Effort multiplier (0.5 to 25), scaled so 0.5 → 1 and 25 → 10, then × Value × Deadline"; sc.getCell("A9").font = { name: "Arial", bold: true, size: 13, color: { argb: NAVY } }; sc.getCell("A9").alignment = { wrapText: true, vertical: "top" }; sc.mergeCells("A9:D9"); sc.getRow(9).height = 40;
    sc.getCell("A10").value = `Effort multiplier: under a day ×1 · a few days ×0.875 · 1–2 weeks ×0.75 · 3–4 weeks ×0.625 · a month or more ×0.5. Example: 5 × 2 × 1 = 10 of 25 → 4.5 out of 10. Ranked by score, highest first (ties: the one added first). Deadline (days until the date, fixed when the date was saved): within a week or overdue ×1.5 · within a month ×1.3 · within 3 months ×1.15 · later ×1.05 · no date ×1. A need can also be moved by hand.`; sc.getCell("A10").font = { name: "Arial", size: 10 }; sc.getCell("A10").alignment = { wrapText: true, vertical: "top" }; sc.mergeCells("A10:D10"); sc.getRow(10).height = 45;
    sc.getCell("A12").value = "Cost & benefit"; sc.getCell("A12").font = { name: "Arial", bold: true, size: 13, color: { argb: NAVY } };
    sc.getCell("A13").value = `Year-1 savings = yearly benefit − cost to build − ongoing cost. Hours are turned into dollars at each need's own hourly rate (default $${NA_RATE_DEFAULT}/hr; time saved: hours/week × people × rate × 52). Value on the score: loses money ×0.8 · up to 50% return ×1.1 · 50–150% ×1.25 · over 150% or no build cost ×1.5 · no numbers yet ×1. Estimates use size ranges: Small $0–1,000, Medium $1,000–5,000, Large $5,000–15,000, Extra large $15,000–50,000. "To confirm" lines are left out of totals.`;
    sc.getCell("A13").font = { name: "Arial", size: 10 }; sc.getCell("A13").alignment = { wrapText: true, vertical: "top" }; sc.mergeCells("A13:D13"); sc.getRow(13).height = 80;
    [34, 18, 18, 22].forEach((w, i) => { sc.getColumn(i + 1).width = w; });

    const buf = await wb.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `HRA_Needs_Assessment_${new Date().toISOString().slice(0, 10)}.xlsx` }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`Excel downloaded (${all.length} needs)`, "var(--s-done)");
  } catch (e) { console.error(e); toast("Couldn't build the Excel file. Check your connection.", "#E2632B"); }
  finally { btn.classList.remove("is-loading"); btn.disabled = false; }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  if (t.closest("[data-na-open]")) { naOpen(); return; }
  if (!t.closest("#na, #needs-root")) return;
  if (t.closest("[data-na-new]")) { naNew(); return; }
  if (t.closest("[data-na-seed]")) { naSeed(t.closest("[data-na-seed]")); return; }
  if (t.closest("[data-na-xlsx]")) { naExcel(t.closest("[data-na-xlsx]")); return; }
  const tick = t.closest("[data-na-done]"); if (tick) { naToggleDone(tick.dataset.naDone, tick); return; }
  const mv = t.closest("[data-na-move]"); if (mv) { const [id, dir] = mv.dataset.naMove.split(":"); naMove(id, dir); return; }
  const rs = t.closest("[data-na-reset]"); if (rs) { naResetMove(rs.dataset.naReset); return; }
  if (t.closest(".na-archive > summary")) { NA.archiveOpen = !t.closest("details").open; return; }
  const row = t.closest("[data-na-row]"); if (row) { naEditOpen(row.dataset.naRow); return; }
  if (t.closest("[data-na-back]")) { NA.edit = null; NA.view = "list"; naRender("back"); return; }
  if (t.closest("[data-na-save]")) { naCommit(t.closest("[data-na-save]")); return; }
  if (t.closest("[data-na-del]")) { naDelete(); return; }
  const set = t.closest("[data-na-set]"); if (set) {
    const [k, v] = set.dataset.naSet.split(":"); NA.edit[k] = Number(v);
    const wrap = set.closest("[data-na-scale]");
    $$("[data-na-set]", wrap).forEach((b) => { const on = b === set; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
    const s = NA_SCALE.find((x) => x.key === k); const h = $(".na-hint", wrap); if (h) h.textContent = s.hint[Number(v) - 1];
    naReadForm(); naLive(); return;
  }
});
document.addEventListener("change", (e) => { if (e.target instanceof Element && e.target.closest("#na .na-form") && NA.edit) { naReadForm(); naLive(); } });
document.addEventListener("keydown", (e) => { const r = e.target instanceof Element && e.target.matches("#needs-root [data-na-row]") ? e.target : null; if (r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); naEditOpen(r.dataset.naRow); } });
// Move a need by hand (arrows). It keeps that place until "Back to score order".
function naMove(id, dir) {
  const { active } = naRanked(); const i = active.findIndex((x) => x.id === id); const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= active.length) return;
  const me = active[i], other = active[j], now = new Date().toISOString();
  me.manualRank = j + 1; me.movedAt = now;
  if (other.manualRank) { other.manualRank = i + 1; other.movedAt = now; }
  NA.flash = me.id; naRender(); naSaveSoon();
}
function naResetMove(id) {
  const n = NA.items.find((x) => x.id === id); if (!n) return;
  n.manualRank = null; n.movedAt = null; NA.flash = id; naRender(); naSaveSoon();
  toast(`Back to score order: #${naRanked().active.find((x) => x.id === id)?._rank}`);
}
// Tick = complete: leaves the ranking and moves to the Completed archive. Untick puts it back.
async function naToggleDone(id, btn) {
  const n = NA.items.find((x) => x.id === id); if (!n) return;
  const was = { status: n.status, completedAt: n.completedAt, manualRank: n.manualRank, prevStatus: n.prevStatus };
  const row = btn.closest(".na-row");
  if (n.status !== "Done") {
    n.prevStatus = n.status; n.status = "Done"; n.completedAt = new Date().toISOString(); n.manualRank = null;
    btn.classList.add("is-on"); row?.classList.add("is-leaving");
    await new Promise((r) => setTimeout(r, reduceMotion ? 0 : 380));
  } else {
    n.status = n.prevStatus && n.prevStatus !== "Done" ? n.prevStatus : "New"; n.completedAt = null; NA.flash = id;
  }
  naRender();
  if (!(await naSave(n.status === "Done" ? "Completed: moved to the archive" : `Back on the list at #${naRanked().active.find((x) => x.id === id)?._rank}`))) { Object.assign(n, was); naRender(); }
}

/* ---------- Needs: cost & benefit ----------
   Each need can carry n.cb = { rate, build, ongoing, benefit }. Each line: { st: "known"|"est"|"unknown", amt, hrs, ppl, size, who, when }.
   known + $ amount = exact; known + hours only = estimated (hours × rate); est = a size range; unknown = left out of totals. */
const NA_RATE_DEFAULT = 50;
const NA_SIZES = { S: ["Small", 0, 1000], M: ["Medium", 1000, 5000], L: ["Large", 5000, 15000], XL: ["Extra large", 15000, 50000] };
const NA_CB_LINES = [
  ["build", "Cost to build", "One-time: labor plus any software, setup or training", "once"],
  ["ongoing", "Ongoing cost", "", "year"],
  ["benefit", "Benefit", "Per year: time saved, money saved or recovered", "benefit"]
];
const naRate = (n) => Number(n?.cb?.rate) > 0 ? Number(n.cb.rate) : NA_RATE_DEFAULT;
const naNum = (v) => { const x = Number(String(v ?? "").replace(/[$,\s]/g, "")); return Number.isFinite(x) && x > 0 ? x : 0; };
// One line → { lo, hi, conf } (conf: known | est | unknown | empty)
function naLine(n, key) {
  const L = n?.cb?.[key]; const rate = naRate(n);
  if (!L || !L.st) return { lo: 0, hi: 0, conf: "empty" };
  if (L.st === "unknown") return { lo: null, hi: null, conf: "unknown" };
  if (L.st === "est") { const s = NA_SIZES[L.size]; return s ? { lo: s[1], hi: s[2], conf: "est" } : { lo: 0, hi: 0, conf: "empty" }; }
  const amt = naNum(L.amt);
  if (amt) return { lo: amt, hi: amt, conf: "known" };
  const hrs = naNum(L.hrs);
  if (hrs) { const v = key === "benefit" ? hrs * Math.max(1, naNum(L.ppl) || 1) * rate * 52 : hrs * rate; return { lo: v, hi: v, conf: "est" }; }
  return { lo: 0, hi: 0, conf: "empty" };
}
function naCb(n) {
  const b = naLine(n, "build"), o = naLine(n, "ongoing"), g = naLine(n, "benefit");
  const missing = [];
  if (b.conf === "unknown" || b.conf === "empty") missing.push("cost");
  if (g.conf === "unknown" || g.conf === "empty") missing.push("benefit");
  if (o.conf === "unknown") missing.push("ongoing cost");
  if (missing.length) return { ok: false, missing, b, o, g, conf: [b, o, g].some((x) => x.conf === "unknown") ? "unknown" : "empty" };
  const y1 = { lo: g.lo - b.hi - o.hi, hi: g.hi - b.lo - o.lo };
  const mid = (x) => (x.lo + x.hi) / 2;
  const cost = mid(b) + mid(o), netYear = mid(g) - mid(o);
  const roi = cost > 0 ? (mid(y1) / cost) * 100 : null;
  const pay = mid(b) > 0 ? (netYear > 0 ? (mid(b) / netYear) * 12 : null) : 0;
  const y3 = { lo: 3 * (g.lo - o.hi) - b.hi, hi: 3 * (g.hi - o.lo) - b.lo };
  const conf = [b, o, g].some((x) => x.conf === "est") ? "est" : "known";
  return { ok: true, b, o, g, y1, roi, pay, y3, conf, mid: mid(y1) };
}
const naUsd = (v) => (v < 0 ? "−" : "") + "$" + Math.round(Math.abs(v)).toLocaleString("en-US");
const naShort = (v) => { const a = Math.abs(v), s = v < 0 ? "−" : "+"; return s + "$" + (a >= 1e6 ? (a / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : a >= 1e4 ? Math.round(a / 1e3) + "K" : a >= 1e3 ? (a / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : Math.round(a)); };
const naRange = (r, fmt = naUsd) => Math.round(r.lo) === Math.round(r.hi) ? fmt(r.lo) : `${fmt(r.lo)} to ${fmt(r.hi)}`;
const NA_CONF = { known: ["Known", "is-known"], est: ["Estimated", "is-est"], unknown: ["To confirm", "is-tbc"], empty: ["Not added", "is-none"] };
function naCbTag(n) {
  const c = naCb(n);
  if (!c.ok) return c.conf === "unknown" ? `<span class="na-cbtag is-tbc" title="${esc("Still to confirm: " + c.missing.join(", "))}">To confirm</span>` : `<span class="na-cbtag is-none" title="No cost and benefit added yet">—</span>`;
  const lo = Math.round(c.y1.lo), hi = Math.round(c.y1.hi);
  const txt = lo === hi ? naShort(lo) : `${naShort(lo)}…${naShort(hi).replace(/^\+/, "")}`;
  return `<span class="na-cbtag ${c.mid >= 0 ? "is-pos" : "is-neg"}${c.conf === "est" ? " is-estv" : ""}" title="Year 1: ${esc(naRange(c.y1))}${c.conf === "est" ? " (estimated)" : ""}">${esc(txt)}</span>`;
}

/* form */
function naCbHtml() {
  const n = NA.edit; n.cb = n.cb || {};
  const L = (k) => (n.cb[k] = n.cb[k] || { st: "" });
  const line = ([key, label, sub, kind]) => {
    const l = L(key); const st = l.st;
    const seg = [["known", "Known"], ["est", "Estimate"], ["unknown", "Don't know yet"]].map(([v, t]) => `<button type="button" role="radio" aria-checked="${st === v}" class="${st === v ? "is-on" : ""}" data-cb-st="${key}:${v}">${t}</button>`).join("");
    let body = "";
    if (st === "known") body = kind === "benefit"
      ? `<div class="na-cb-in"><label class="na-money"><span>$</span><input inputmode="decimal" data-cb="${key}.amt" value="${esc(l.amt || "")}" placeholder="0" aria-label="${label} in dollars per year" /><em>per year</em></label><span class="na-or">or time saved</span><label class="na-unit"><input inputmode="decimal" data-cb="${key}.hrs" value="${esc(l.hrs || "")}" placeholder="0" aria-label="Hours saved per week" /><em>hrs / week</em></label><span class="na-x">×</span><label class="na-unit"><input inputmode="numeric" data-cb="${key}.ppl" value="${esc(l.ppl || "")}" placeholder="1" aria-label="People" /><em>people</em></label></div>`
      : `<div class="na-cb-in"><label class="na-money"><span>$</span><input inputmode="decimal" data-cb="${key}.amt" value="${esc(l.amt || "")}" placeholder="0" aria-label="${label} in dollars" /><em>${kind === "year" ? "per year" : "total"}</em></label><span class="na-or">or</span><label class="na-unit"><input inputmode="decimal" data-cb="${key}.hrs" value="${esc(l.hrs || "")}" placeholder="0" aria-label="Hours" /><em>${kind === "year" ? "hrs / year" : "hours"}</em></label>${kind === "once" ? `<span class="na-cb-tip">Built in-house? Enter just your hours.</span>` : ""}</div>`;
    else if (st === "est") body = `<div class="na-sizes" role="radiogroup" aria-label="${label} size">${Object.entries(NA_SIZES).map(([k, [t, lo, hi]]) => `<button type="button" role="radio" aria-checked="${l.size === k}" class="${l.size === k ? "is-on" : ""}" data-cb-size="${key}:${k}"><b>${t}</b><small>${naUsd(lo)} – ${naUsd(hi)}${kind === "once" ? "" : " / yr"}</small></button>`).join("")}</div>`;
    else if (st === "unknown") body = `<div class="na-cb-in"><label class="na-unit na-who"><input data-cb="${key}.who" value="${esc(l.who || "")}" maxlength="60" placeholder="Who will find out" aria-label="Who will find out" /></label><label class="na-unit na-when"><em>by</em><input type="date" data-cb="${key}.when" value="${esc(l.when || "")}" aria-label="By when" /></label></div>`;
    else body = "";
    return `<div class="na-cb-line" data-cb-line="${key}"><div class="na-cb-head"><span><strong>${label}</strong>${sub ? `<small>${sub}</small>` : ""}</span><div class="su-seg na-cb-seg" role="radiogroup" aria-label="${label}">${seg}</div></div>${body}<small class="na-cb-val" data-cb-val="${key}"></small></div>`;
  };
  return `<div class="na-cb" id="na-cb">
    <div class="na-cb-top">
      <label class="na-rate"><span>Hourly rate</span><b>$</b><input inputmode="decimal" data-cb="rate" value="${esc(n.cb.rate || NA_RATE_DEFAULT)}" placeholder="${NA_RATE_DEFAULT}" aria-label="Hourly rate for this need" /><em>/hr</em></label></div>
    ${NA_CB_LINES.map(line).join("")}
    <div class="na-cb-res" id="na-cb-res" aria-live="polite"></div>
  </div>`;
}
const naCbStarted = (n) => ["build", "benefit"].some((k) => n?.cb?.[k]?.st) || Boolean(naNum(n?.cb?.ongoing?.amt) || naNum(n?.cb?.ongoing?.hrs));
function naCbSummary(n) {
  const c = naCb(n);
  if (c.ok) { const v = naValue(n); return `${naRange(c.y1)} year 1 · score ×${v.f}`; }
  if (c.conf === "unknown") return "To confirm · optional";
  return naCbStarted(n) ? "In progress · optional" : "Not added · optional";
}
function naCbLive() {
  const n = NA.edit; if (!n) return;
  const sum = $("#na-cb-sum"); if (sum) sum.textContent = naCbSummary(n);
  for (const [key, , , kind] of NA_CB_LINES) {
    const el = $(`[data-cb-val="${key}"]`); if (!el) continue;
    const v = naLine(n, key), L = n.cb?.[key] || {};
    el.className = "na-cb-val " + NA_CONF[v.conf][1];
    el.textContent = v.conf === "empty" ? (key === "ongoing" && L.st === "known" ? "None" : "") : v.conf === "unknown" ? `To confirm${L.who ? " · " + L.who : ""}${L.when ? " · by " + new Date(L.when + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}`
      : `${naRange(v)}${kind === "once" ? "" : " per year"}${v.conf === "est" ? (naNum(L.amt) ? "" : naNum(L.hrs) ? (key === "benefit" ? ` · ${naNum(L.hrs)} hrs × ${Math.max(1, naNum(L.ppl) || 1)} × $${naRate(n)} × 52 wks` : ` · ${naNum(L.hrs)} hrs × $${naRate(n)}`) + " · estimated" : " · estimated") : ""}`;
  }
  naLive();
  const box = $("#na-cb-res"); if (!box) return;
  const c = naCb(n);
  if (!c.ok) { box.className = "na-cb-res is-wait"; box.innerHTML = ""; box.hidden = true; return; }
  box.hidden = false;
  const pos = c.mid >= 0;
  box.className = "na-cb-res " + (pos ? "is-pos" : "is-neg");
  const pay = c.pay === 0 ? "Right away" : c.pay == null ? "Doesn't pay back" : c.pay < 1 ? "Under a month" : `${Math.round(c.pay)} month${Math.round(c.pay) === 1 ? "" : "s"}`;
  box.innerHTML = `
    <div><span>First-year ${pos ? "savings" : "cost"}</span><b>${esc(naRange(c.y1))}</b><small>${esc(naRange(c.g))} benefit − ${esc(naRange(c.b))} build${c.o.hi ? ` − ${esc(naRange(c.o))} ongoing` : ""}</small></div>
    <div><span>Return (ROI)</span><b>${c.roi == null ? "—" : Math.round(c.roi) + "%"}</b><small>year 1</small></div>
    <div><span>Pays for itself in</span><b>${esc(pay)}</b><small>&nbsp;</small></div>
    <div><span>3-year value</span><b>${esc(naRange(c.y3))}</b><small>&nbsp;</small></div>
    <em class="na-conf ${NA_CONF[c.conf][1]}">${NA_CONF[c.conf][0]}</em>
    <p class="na-cb-val-note">Value ×${naValue(n).f} on the score · ${esc(naValue(n).label)}</p>`;
}
function naCbRefresh() { const box = $("#na-cb"); if (!box) return; box.outerHTML = naCbHtml(); naCbLive(); }
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#na") || !NA.edit) return;
  const st = t.closest("[data-cb-st]"); if (st) { const [k, v] = st.dataset.cbSt.split(":"); NA.edit.cb = NA.edit.cb || {}; NA.edit.cb[k] = { ...(NA.edit.cb[k] || {}), st: v }; naCbRefresh(); setTimeout(() => $(`[data-cb-line="${k}"] input`)?.focus({ preventScroll: true }), 30); return; }
  const sz = t.closest("[data-cb-size]"); if (sz) { const [k, v] = sz.dataset.cbSize.split(":"); NA.edit.cb[k] = { ...(NA.edit.cb[k] || {}), st: "est", size: v }; naCbRefresh(); }
});
document.addEventListener("input", (e) => {
  const el = e.target; if (!(el instanceof Element) || !el.matches("#na [data-cb]") || !NA.edit) return;
  const [k, f] = el.dataset.cb.split("."); NA.edit.cb = NA.edit.cb || {};
  if (!f) NA.edit.cb[k] = el.value.trim(); else NA.edit.cb[k] = { ...(NA.edit.cb[k] || {}), [f]: el.value.trim() };
  naCbLive();
});


document.addEventListener("input", (e) => { if (e.target instanceof Element && e.target.matches("#na [data-na-ans]")) { const d = e.target.closest("details"); const n = $$("[data-na-ans]", d).filter((x) => x.value.trim()).length; const sm = $("summary small", d); if (sm) sm.textContent = `${n} of ${NA_Q.length} answered · optional`; } });

/* ==========================================================================
   Assign courses (admins). Choose who sees each course: everyone, or selected people.
   Saved in Firestore training_assign/main. People only see courses assigned to them.
   ========================================================================== */
const TA = { course: null, draft: null, q: "", saving: false };
function audienceText(c) {
  const a = assignFor(c);
  if (a.mode === "everyone") return "Everyone";
  const n = a.emails.length;
  return n ? `${n} ${n === 1 ? "person" : "people"}` : "No one yet";
}
function taPeople() {
  const set = new Set([...ADMINS, ...MEMBERS].filter(Boolean));
  const known = (email) => PROF.byEmail?.get(email)?.name || TRS.team.progress.find((x) => lower(x.email || "") === email)?.name || (lower(state.user?.email || "") === email ? state.user.name : "") || "";
  return [...set].map((email) => ({ email, name: known(email) || nameFromEmail(email), uid: PROF.byEmail?.get(email)?.uid || "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
function openAssign() {
  if (!state.isAdmin) return;
  TA.course = null; TA.draft = null; TA.q = "";
  swapModal(`<div id="ta-root" class="ta"></div>`);
  renderAssign();
}
function renderAssign(dir) {
  const root = $("#ta-root"); if (!root) return;
  const people = taPeople();
  if (!TA.course) {
    const cats = (TR.categories || []).map((cat) => ({ cat, list: visibleCourses().filter((c) => c.category === cat.id && !c.soon && !isGuide(c)) })).filter((x) => x.list.length);
    root.innerHTML = `
      <div class="modal-head"><span class="type-icon">${svgI('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>', 22)}</span>
        <div><h2 id="modal-title">Assign courses</h2><p>Choose who sees each course. People only see the courses assigned to them. Account setup guides are always available to everyone.</p></div></div>
      ${cats.map(({ cat, list }) => `<div class="ta-group"><small>${esc(cat.label)}</small>${list.map((c, i) => {
        const [c1, c2] = trColor(c.color); const a = assignFor(c);
        return `<button type="button" class="ta-course" data-ta-course="${esc(c.id)}" style="--c1:${c1};--c2:${c2};--i:${i}">
          <span class="ta-ico">${TR_ICONS[c.icon] || TR_ICONS.book}</span>
          <span class="ta-main"><strong>${esc(c.title)}</strong><small>${courseSteps(c).length} steps · ~${c.minutes || 15} min</small></span>
          <span class="ta-pill ${a.mode === "everyone" ? "is-all" : a.emails.length ? "is-some" : "is-none"}">${esc(audienceText(c))}</span>
          <span class="ta-chev">${TR_ICONS.next}</span></button>`; }).join("")}</div>`).join("")}
      <div class="modal-actions"><button type="button" class="btn btn-primary" data-close>Done</button></div>`;
  } else {
    const c = courseById(TA.course); if (!c) { TA.course = null; return renderAssign(); }
    const [c1, c2] = trColor(c.color);
    const d = TA.draft;
    const q = lower(TA.q.trim());
    const list = people.filter((p) => !q || lower(p.name).includes(q) || p.email.includes(q));
    const progress = (email) => { const doc = TRS.team.progress.find((x) => lower(x.email || "") === email) || (lower(state.user.email) === email ? progDoc(state.user.uid) : null); const pc = doc?.courses?.[c.id]; return pc?.completedAt ? "Completed" : pc?.startedAt ? "In progress" : ""; };
    const n = d.emails.size;
    root.innerHTML = `
      <button type="button" class="back-link" data-ta-back>${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}All courses</button>
      <div class="modal-head ta-head" style="--c1:${c1};--c2:${c2}"><span class="ta-ico is-big">${TR_ICONS[c.icon] || TR_ICONS.book}</span>
        <div><h2 id="modal-title">${esc(c.title)}</h2><p>Who should see this course?</p></div></div>
      <div class="ta-modes" role="radiogroup" aria-label="Who sees this course">
        <button type="button" role="radio" aria-checked="${d.mode === "everyone"}" class="ta-mode${d.mode === "everyone" ? " is-on" : ""}" data-ta-mode="everyone">
          <span class="ta-radio"></span><span><strong>Everyone</strong><small>All ${people.length} people, plus anyone added later</small></span></button>
        <button type="button" role="radio" aria-checked="${d.mode === "selected"}" class="ta-mode${d.mode === "selected" ? " is-on" : ""}" data-ta-mode="selected">
          <span class="ta-radio"></span><span><strong>Only selected people</strong><small>${n ? `${n} selected` : "Pick people below"}</small></span></button>
      </div>
      <div class="ta-people${d.mode === "selected" ? " is-open" : ""}">
        <div class="ta-tools">
          <label class="ta-search">${TR_ICONS.search}<input id="ta-q" type="search" placeholder="Search people" value="${esc(TA.q)}" autocomplete="off"/></label>
          <button type="button" class="ta-link" data-ta-all>Select all</button><button type="button" class="ta-link" data-ta-none>Clear</button>
        </div>
        <div class="ta-list" id="ta-list">${list.length ? list.map((p, i) => { const on = d.emails.has(p.email); const pr = progress(p.email); return `
          <button type="button" role="checkbox" aria-checked="${on}" class="ta-person${on ? " is-on" : ""}" data-ta-person="${esc(p.email)}" style="--i:${Math.min(i, 16)}">
            <span class="ta-check">${TR_ICONS.check}</span>
            <span class="ta-av">${avatarInner(p.name, p.uid, p.email)}</span>
            <span class="ta-main"><strong>${esc(p.name)}${lower(state.user.email) === p.email ? " <em>(you)</em>" : ""}</strong><small>${esc(p.email)}</small></span>
            ${pr ? `<span class="ta-prog${pr === "Completed" ? " is-done" : ""}">${pr}</span>` : ""}
          </button>`; }).join("") : `<p class="ta-empty">No one matches “${esc(TA.q)}”.</p>`}</div>
      </div>
      <p class="ta-foot-note">${d.mode === "everyone" ? "Everyone on the dashboard will see this course." : n ? `Only the ${n} ${n === 1 ? "person" : "people"} you picked will see it. Admins can always preview it.` : "No one will see this course until you pick people."}</p>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-ta-back>Cancel</button>
        <button type="button" class="btn btn-primary" data-ta-save><span class="btn-text">Save</span><span class="spinner" aria-hidden="true"></span></button></div>`;
  }
  if (dir && !reduceMotion) { root.classList.remove("swap-fwd", "swap-back"); void root.offsetWidth; root.classList.add(dir === "back" ? "swap-back" : "swap-fwd"); }
}
function taRenderList() {
  // re-render only the people part while typing, so the search box keeps focus
  const pos = $("#ta-q")?.selectionStart; renderAssign(); const i = $("#ta-q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
}
async function taSave(btn) {
  const c = courseById(TA.course); if (!c || TA.saving) return;
  const d = TA.draft;
  const rec = { mode: d.mode, emails: d.mode === "selected" ? [...d.emails].sort() : [], at: new Date().toISOString(), by: state.user.email };
  TA.saving = true; btn.classList.add("is-loading"); btn.disabled = true;
  try {
    await state.store.saveAssign(c.id, rec, state.user.email);
    TRA.data = { ...(TRA.data || {}), courses: { ...(TRA.data?.courses || {}), [c.id]: rec } };
    toast(`${c.title}: ${d.mode === "everyone" ? "everyone can see it" : rec.emails.length ? `assigned to ${rec.emails.length} ${rec.emails.length === 1 ? "person" : "people"}` : "hidden from everyone"}`, "var(--s-done)");
    TA.course = null; TA.draft = null; renderAssign("back");
    if (currentTool === "training" && TRS.view !== "player") renderTraining();
  } catch (e) {
    console.error(e);
    toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules in Firebase." : "That didn't save. Check your connection.", "#E2632B");
  } finally { TA.saving = false; btn.classList.remove("is-loading"); btn.disabled = false; }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  if (t.closest("[data-ta-open]")) { openAssign(); return; }
  const zoom = t.closest("[data-tr-zoom]"); if (zoom) { trZoom(zoom.dataset.trZoom, zoom.dataset.alt || ""); return; }
  if (!t.closest("#ta-root")) return;
  const course = t.closest("[data-ta-course]"); if (course) {
    const c = courseById(course.dataset.taCourse); if (!c) return;
    const a = assignFor(c); TA.course = c.id; TA.q = ""; TA.draft = { mode: a.mode, emails: new Set(a.emails) };
    renderAssign("fwd"); return;
  }
  if (t.closest("[data-ta-back]")) { TA.course = null; TA.draft = null; renderAssign("back"); return; }
  const mode = t.closest("[data-ta-mode]"); if (mode) { TA.draft.mode = mode.dataset.taMode; renderAssign(); return; }
  const person = t.closest("[data-ta-person]"); if (person) {
    const em = person.dataset.taPerson; const on = !TA.draft.emails.has(em);
    on ? TA.draft.emails.add(em) : TA.draft.emails.delete(em);
    person.classList.toggle("is-on", on); person.setAttribute("aria-checked", String(on));
    const n = TA.draft.emails.size; const sm = $('[data-ta-mode="selected"] small'); if (sm) sm.textContent = n ? `${n} selected` : "Pick people below";
    const fn = $(".ta-foot-note"); if (fn) fn.textContent = n ? `Only the ${n} ${n === 1 ? "person" : "people"} you picked will see it. Admins can always preview it.` : "No one will see this course until you pick people.";
    return;
  }
  if (t.closest("[data-ta-all]")) { const q = lower(TA.q.trim()); taPeople().filter((p) => !q || lower(p.name).includes(q) || p.email.includes(q)).forEach((p) => TA.draft.emails.add(p.email)); taRenderList(); return; }
  if (t.closest("[data-ta-none]")) { TA.draft.emails.clear(); taRenderList(); return; }
  if (t.closest("[data-ta-save]")) { taSave(t.closest("[data-ta-save]")); return; }
});
document.addEventListener("input", (e) => { if (e.target instanceof Element && e.target.id === "ta-q") { TA.q = e.target.value; taRenderList(); } });

/* Screenshot zoom (training steps) */
function trZoom(src, alt) {
  if (!src) return;
  $(".tp-lightbox")?.remove();
  const box = document.createElement("div");
  box.className = "tp-lightbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", alt || "Screenshot");
  box.innerHTML = `<figure><img src="${esc(src)}" alt="${esc(alt)}"/>${alt ? `<figcaption>${esc(alt)}</figcaption>` : ""}</figure><button type="button" class="tp-lb-close" aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 20)}</button>`;
  document.body.appendChild(box);
  requestAnimationFrame(() => box.classList.add("is-open"));
  const close = () => { box.classList.remove("is-open"); document.removeEventListener("keydown", key, true); setTimeout(() => box.remove(), 220); };
  const key = (ev) => { if (ev.key === "Escape" || ev.key.startsWith("Arrow")) { ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.key === "Escape") close(); } };
  document.addEventListener("keydown", key, true);
  box.addEventListener("click", close);
  box.querySelector(".tp-lb-close").focus({ preventScroll: true });
}
// Guide PDF download: close the "more" menu after picking it.
document.addEventListener("click", (e) => { if (e.target instanceof Element && e.target.closest("[data-tr-pdf]")) { TRS.moreOpen = false; const m = $(".tp-menu"); if (m) m.hidden = true; $("[data-tr-more]")?.setAttribute("aria-expanded", "false"); toast("Downloading the PDF guide", "var(--s-done)"); } });


/* ==========================================================================
   Client history: older records kept in the weekly hiring spreadsheet (before or outside Workable).
   Only for the clients listed in config.js → clientHistory. Admins import a sheet; everyone signed in can browse.
   Stored in Firestore client_history (never in GitHub: the repo is public and this is candidate data).
   ========================================================================== */
const HIST = { client: null, id: null, data: null, loading: false, error: null, q: "", st: "", card: null, newest: true, view: "list", imp: null, limit: 150, shown: [] };
const histEnabled = (name) => (CFG.clientHistory || []).some((n) => sameName(n, name));
const HIST_ST = { hired: { label: "Hired", tone: "green" }, process: { label: "In process", tone: "amber" }, noshow: { label: "Interview no-show", tone: "red" }, left: { label: "Hired, then left", tone: "blue" } };
/* ---- Client history: read one sheet of a weekly hiring spreadsheet (ExcelJS worksheet) ---- */
function histParse(ws) {
  const txt = (v) => {
    if (v == null) return "";
    if (v instanceof Date) return v;
    if (typeof v === "object") {
      if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join("");
      if ("result" in v) return txt(v.result);
      if ("text" in v) return txt(v.text);
      if ("formula" in v || "sharedFormula" in v) return "";
      return "";
    }
    return String(v);
  };
  const clean = (s) => (s instanceof Date ? s : String(s ?? "").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim());
  // merged cells: only the first cell of the merge counts (ExcelJS repeats the value in the others)
  const cell = (row, i) => { const c = row.getCell(i); if (c.isMerged && c.master && c.master.address !== c.address) return ""; return clean(txt(c.value)); };
  // Row colors → status, following the legend at the bottom of the sheet
  const STATUS = { hired: "Hired", process: "In process", noshow: "Interview no-show", left: "Hired, then left or declined" };
  const fillKey = (row) => { const f = row.getCell(1).fill; if (!f || f.type !== "pattern" || !f.fgColor) return ""; const c = f.fgColor; return c.argb ? c.argb.toUpperCase() : c.theme != null ? `theme${c.theme}:${Math.round((c.tint || 0) * 10) / 10}` : ""; };
  const legend = {};   // filled from the legend rows when present
  const fromColor = (k) => {
    if (!k) return "";
    if (legend[k]) return legend[k];
    const rgb = /^FF([0-9A-F]{6})$/.exec(k)?.[1];
    if (!rgb) return "";
    const r = parseInt(rgb.slice(0, 2), 16), g = parseInt(rgb.slice(2, 4), 16), b = parseInt(rgb.slice(4, 6), 16);
    if (r > 235 && g > 235 && b > 235 && Math.abs(r - b) < 12) return "";             // white / near white
    if (r > 230 && g < 200 && b < 205) return "noshow";                                 // reds and pinks
    if (g > r && g > b) return "hired";                                                 // greens
    if (r > 235 && g > 235 && b < 230) return "process";                                // pale yellow
    if (b > r && b > g) return "left";                                                  // blues
    return "";
  };
  // 1) find the header row ("Candidate Submitted") and the end of the table ("Weekly Sourcing")
  let head = 0, end = ws.rowCount + 1;
  for (let r = 1; r <= Math.min(ws.rowCount, 40); r++) if (/candidate submitted/i.test(String(cell(ws.getRow(r), 1)))) { head = r; break; }
  if (!head) return { error: "Couldn't find the “Candidate Submitted” header in this sheet." };
  for (let r = head + 1; r <= ws.rowCount; r++) if (/^weekly sourcing/i.test(String(cell(ws.getRow(r), 1)))) { end = r; break; }
  // legend rows (only column A filled, after the candidates): map their colors to statuses
  const LEGEND = /^(client has passed|in process$|interview no.?show$|hired$|hired no.?show|skills assessment)/i;
  for (let r = head + 1; r < end; r++) {
    const row = ws.getRow(r), a = String(cell(row, 1)).toLowerCase();
    if (!a || !LEGEND.test(a) || cell(row, 3) !== "") continue;
    const k = fillKey(row); if (!k) continue;
    if (/hired no-?show|quit|fired|declin/.test(a)) legend[k] = "left";
    else if (/^hired/.test(a)) legend[k] = "hired";
    else if (/in process/.test(a)) legend[k] = "process";
    else if (/no ?show/.test(a)) legend[k] = "noshow";
  }
  // dates: real dates → m/d/yy; numbers Excel turned into 1900 dates (typed "8.22") → month/day with the year of the row above
  let lastYear = null, lastMD = 0;
  const fmtDate = (v) => {
    if (v instanceof Date) {
      if (v.getUTCFullYear() < 1910) {
        const serial = (v.getTime() - Date.UTC(1899, 11, 30)) / 86400e3;
        const m = Math.floor(serial + 1e-6), raw = Math.round((serial - m) * 100);
        // "9.6" and "9.60" are the same number: 9/6 or 9/60 → 9/6; "8.2" could be 8/2 or 8/20 → the one closest after the row above
        const opts = [raw, ...(raw % 10 === 0 ? [raw / 10] : [])].filter((d) => d >= 1 && d <= 31);
        const d = opts.sort((x, y) => Math.abs(m * 100 + x - lastMD) - Math.abs(m * 100 + y - lastMD))[0];
        if (m >= 1 && m <= 12 && d) { lastMD = m * 100 + d; return `${m}/${d}${lastYear ? "/" + String(lastYear).slice(-2) : ""}`; }
        return String(Math.round(serial * 100) / 100);
      }
      lastYear = v.getUTCFullYear(); lastMD = (v.getUTCMonth() + 1) * 100 + v.getUTCDate();
      return `${v.getUTCMonth() + 1}/${v.getUTCDate()}/${String(lastYear).slice(-2)}`;
    }
    const s = String(v || "").trim();
    const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/.exec(s);
    if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; lastYear = y; lastMD = +m[1] * 100 + +m[2]; return `${+m[1]}/${+m[2]}/${String(y).slice(-2)}`; }
    const md = /^(\d{1,2})[./-](\d{1,2})$/.exec(s);
    if (md && +md[1] <= 12 && +md[2] <= 31) return `${+md[1]}/${+md[2]}${lastYear ? "/" + String(lastYear).slice(-2) : ""}`;
    return s;
  };
  const sortKey = (s) => { const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}))?$/.exec(s || ""); return m ? `${m[3] ? "20" + m[3] : "0000"}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : ""; };
  const subs = [];
  for (let r = head + 1; r < end; r++) {
    const row = ws.getRow(r);
    const name = String(cell(row, 1));
    if (!name) continue;
    const rest = [2, 3, 4, 5, 6, 7, 8, 9].map((i) => cell(row, i));
    if (rest.every((x) => x === "")) continue;                                // title lines
    if (LEGEND.test(name) && rest[1] === "") continue;                         // the color legend under the table
    const extra = []; for (let i = 10; i <= Math.min(row.cellCount, 20); i++) { const x = String(cell(row, i)); if (x) extra.push(x); }
    const date = fmtDate(row.getCell(3).value instanceof Date ? row.getCell(3).value : rest[1]);
    const start = fmtDate(row.getCell(7).value instanceof Date ? row.getCell(7).value : rest[5]);
    subs.push({ name, role: String(rest[0]), date, d: sortKey(date), interview: String(rest[2]), hired: String(rest[3]), roleHired: String(rest[4]), start, recruiter: String(rest[6]), notes: [String(rest[7]), ...extra].filter(Boolean).join("\n"), st: fromColor(fillKey(row)) });
  }
  // (The "Weekly Sourcing Numbers" tables under the candidates are not read.)
  return { subs, legend: Object.keys(legend).length, statusNames: STATUS };
}

const histKey = (n) => lower(n).replace(/\(.*?\)/g, " ").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
async function histOpen(name) {
  HIST.client = name; HIST.id = slug(name); HIST.q = ""; HIST.st = ""; HIST.card = null; HIST.view = "list"; HIST.imp = null; HIST.limit = 150;
  openOverlay($("#hist"));
  if (!HIST.data || HIST.data.id !== HIST.id) {
    HIST.loading = true; HIST.error = null; histRender();
    try { const d = await state.store.getHistory(HIST.id); HIST.data = d ? histPrepare(d) : { id: HIST.id, empty: true }; }
    catch (e) { console.error(e); HIST.error = e?.code === "permission-denied" ? "Reading is blocked. Publish the latest firestore.rules in Firebase." : "Couldn't load the history. Check your connection."; HIST.data = null; }
    HIST.loading = false;
  }
  histRender();
  setTimeout(() => $("#hist-q")?.focus({ preventScroll: true }), 280);
}
function histPrepare(d) {
  const subs = d.parts.filter((p) => p.kind === "subs").flatMap((p) => p.rows || []);
  const seen = {}; subs.forEach((r) => { const k = histKey(r.name); seen[k] = (seen[k] || 0) + 1; });
  subs.forEach((r, i) => { r._i = i; r._k = histKey(r.name); r._n = seen[r._k]; r._s = lower([r.name, r.role, r.date, r.interview, r.hired, r.roleHired, r.start, r.recruiter, r.notes].join(" ")); });
  return { id: d.meta.id || HIST.id, meta: d.meta, subs };
}
function histMark(text, q) {
  const t = esc(text || "");
  if (!q) return t;
  const words = q.split(/\s+/).filter((w) => w.length > 1).map((w) => esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return words.length ? t.replace(new RegExp(`(${words.join("|")})`, "gi"), "<mark>$1</mark>") : t;
}
function histMatches(rows) {
  const words = lower(HIST.q).split(/\s+/).filter(Boolean);
  return rows.filter((r) => words.every((w) => r._s.includes(w)));
}
function histRender() {
  const body = $("#hist-body"); if (!body) return;
  const d = HIST.data, admin = state.isAdmin;
  const head = (sub) => `<div class="hist-head"><span class="hist-ico">${svgI('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v4h4"/><path d="M12 8v4.5l3 2"/>', 22)}</span>
    <div class="hist-title"><h2 id="hist-title">${esc(HIST.client)} · History</h2><p>${sub}</p></div>
    ${admin && HIST.view === "list" && d && !d.empty ? `<button type="button" class="btn btn-ghost hist-imp-btn" data-hist-import>${svgI('<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 15)}Update from spreadsheet</button>` : ""}</div>`;
  if (HIST.view === "import") { body.innerHTML = histImportHtml(); return; }
  if (HIST.loading) { body.innerHTML = head("Loading…") + `<div class="hist-empty"><span class="hist-spin"></span></div>`; return; }
  if (HIST.error) { body.innerHTML = head("") + `<div class="hist-empty"><p>${esc(HIST.error)}</p></div>`; return; }
  if (!d || d.empty) {
    body.innerHTML = head("Older records from the weekly hiring spreadsheet") + `<div class="hist-empty">
      <div class="hist-empty-ico">${svgI('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v4h4"/><path d="M12 8v4.5l3 2"/>', 30)}</div>
      <h3>No history yet</h3>
      <p>${admin ? "Import the client's tab from the weekly hiring spreadsheet. It's stored privately in the dashboard (not in Workable), so the whole team can search it." : "An admin needs to import it from the weekly hiring spreadsheet first."}</p>
      ${admin ? `<button type="button" class="btn btn-primary" data-hist-import>${svgI('<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 16)}Import spreadsheet</button>` : ""}</div>`;
    return;
  }
  const m = d.meta || {};
  const sub = `From the weekly hiring spreadsheet · ${d.subs.length} submitted${m.from ? ` · ${esc(m.from)} – ${esc(m.to)}` : ""}${m.at ? ` · updated ${esc(new Date(m.at).toLocaleDateString())}` : ""}`;
  const q = HIST.q.trim();
  const subsAll = histMatches(d.subs);
  const subsF = HIST.st ? subsAll.filter((r) => r.st === HIST.st) : subsAll;
  const counts = Object.fromEntries(Object.keys(HIST_ST).map((k) => [k, subsAll.filter((r) => r.st === k).length]));
  const rows = [...subsF].sort((a, b) => (HIST.newest ? -1 : 1) * ((a.d || "").localeCompare(b.d || "") || a._i - b._i));
  HIST.shown = rows.map((r) => r._i);   // order used by the card's previous / next
  const shown = rows.slice(0, HIST.limit);
  const chips = `<div class="hist-chips"><button type="button" class="hist-chip${!HIST.st ? " is-on" : ""}" data-hist-st="">All <b>${subsAll.length}</b></button>${Object.entries(HIST_ST).filter(([k]) => counts[k]).map(([k, v]) => `<button type="button" class="hist-chip tone-${v.tone}${HIST.st === k ? " is-on" : ""}" data-hist-st="${k}"><i></i>${v.label} <b>${counts[k]}</b></button>`).join("")}
    <button type="button" class="hist-sort" data-hist-sort>${svgI(HIST.newest ? '<path d="M12 5v14M6 13l6 6 6-6"/>' : '<path d="M12 19V5M6 11l6-6 6 6"/>', 14)}${HIST.newest ? "Newest first" : "Oldest first"}</button></div>`;
  const row = (r, i) => { const stv = HIST_ST[r.st]; return `
    <button type="button" class="hist-row hist-line" data-hist-row="${r._i}" style="--i:${Math.min(i, 24)}" aria-haspopup="dialog">
      <span class="hc-name">${stv ? `<i class="hist-dot tone-${stv.tone}" title="${esc(stv.label)}"></i>` : `<i class="hist-dot"></i>`}<span><strong>${histMark(r.name, q)}</strong>${r._n > 1 ? `<em class="hist-rep" title="This name appears ${r._n} times in the history">${r._n}×</em>` : ""}</span></span>
      <span class="hc-role">${histMark(r.role, q)}</span>
      <span class="hc-date">${histMark(r.date, q) || "—"}</span>
      <span class="hc-int">${histMark(r.interview, q) || "—"}</span>
      <span class="hc-hired">${histMark(r.hired, q) || "—"}</span>
      <span class="hc-rec">${histMark(r.recruiter, q) || "—"}</span>
      <span class="hc-notes">${r.notes ? histMark(r.notes.split("\n")[0], q) : `<span class="muted">No notes</span>`}</span>
      <span class="hc-chev">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</span>
    </button>`; };
  const list = chips + (rows.length ? `<div class="hist-cols" aria-hidden="true"><span>Candidate</span><span>Role</span><span>Submitted</span><span>Interview</span><span>Hired</span><span>Recruiter</span><span>Notes</span><span></span></div>
      <div class="hist-list">${shown.map(row).join("")}</div>
      ${rows.length > shown.length ? `<button type="button" class="hist-more" data-hist-more>Show ${Math.min(150, rows.length - shown.length)} more <small>${shown.length} of ${rows.length}</small></button>` : ""}`
    : `<p class="hist-none">${q ? `Nobody matches “${esc(q)}”.` : "No candidates in this group."}</p>`);
  const searchBox = $("#hist-q");
  const keepFocus = searchBox && document.activeElement === searchBox, pos = searchBox?.selectionStart;
  body.innerHTML = head(sub) + `
    <label class="hist-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 18)}<input id="hist-q" type="search" placeholder="Search a candidate, role, recruiter or anything in the notes" value="${esc(HIST.q)}" autocomplete="off"/>${q ? `<span class="hist-count">${subsAll.length} found</span>` : ""}</label>
    ${list}
    <p class="hist-foot">Read-only copy of the spreadsheet. It isn't in Workable and nothing here changes Workable.</p>`;
  if (keepFocus) { const i = $("#hist-q"); i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
}
/* ---- Import (admins) ---- */
function histImportHtml() {
  const im = HIST.imp || {};
  return `<button type="button" class="back-link" data-hist-back>${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}History</button>
    <div class="hist-head"><span class="hist-ico">${svgI('<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', 22)}</span><div class="hist-title"><h2 id="hist-title">Import ${esc(HIST.client)} history</h2><p>Pick the weekly hiring spreadsheet (.xlsx) and the client's tab. This replaces the history shown here.</p></div></div>
    <div class="hist-imp">
      <label class="hist-drop${im.file ? " has-file" : ""}"><input type="file" id="hist-file" accept=".xlsx"/>${svgI('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/>', 26)}<span><strong>${im.file ? esc(im.file) : "Choose the spreadsheet"}</strong><small>${im.reading ? "Reading…" : im.file ? "Click to pick another file" : "Your file stays on your computer; only the client's tab is saved"}</small></span></label>
      ${im.sheets ? `<label class="field"><span class="field-label">Client tab</span><select id="hist-sheet">${im.sheets.map((n) => `<option${n === im.sheet ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}
      ${im.error ? `<p class="hist-err">${esc(im.error)}</p>` : ""}
      ${im.preview ? `<div class="hist-prev"><div><b>${im.preview.subs.length}</b><small>submitted candidates</small></div><div><b>${esc(im.preview.from || "—")}</b><small>to ${esc(im.preview.to || "—")}</small></div></div>
        <p class="hist-prev-note">First rows: ${im.preview.subs.slice(0, 3).map((r) => `<b>${esc(r.name)}</b> (${esc(r.date || "no date")})`).join(", ")}…</p>` : ""}
    </div>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" data-hist-back>Cancel</button>
      <button type="button" class="btn btn-primary" data-hist-save ${im.preview ? "" : "disabled"}><span class="btn-text">Save history</span><span class="spinner" aria-hidden="true"></span></button></div>`;
}
async function histPickFile(file) {
  HIST.imp = { file: file.name, reading: true }; histRender();
  try {
    const ExcelJS = await loadExcel();
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const names = wb.worksheets.map((w) => w.name);
    const want = histKey(HIST.client).replace(/\band\b/g, " ").split(" ").filter((w) => w.length > 1);
    const best = names.map((n) => ({ n, s: want.filter((w) => histKey(n).replace(/&/g, " ").includes(w)).length + (histKey(n).replace(/[^a-z]/g, "") === histKey(HIST.client).replace(/and/g, "").replace(/[^a-z]/g, "") ? 5 : 0) })).sort((a, b) => b.s - a.s)[0];
    HIST.imp = { file: file.name, wb, sheets: names, sheet: best?.s ? best.n : names[0] };
    histPreview();
  } catch (e) { console.error(e); HIST.imp = { file: file.name, error: "Couldn't read that file. Is it an .xlsx spreadsheet?" }; }
  histRender();
}
function histPreview() {
  const im = HIST.imp; if (!im?.wb) return;
  const out = histParse(im.wb.getWorksheet(im.sheet));
  if (out.error) { im.preview = null; im.error = out.error; return; }
  const ds = out.subs.map((r) => r.d).filter((d) => d && d >= "2020").sort();   // the header range skips typos like 10/26/16
  const fmt = (k) => { if (!k) return ""; const [y, mo] = k.split("-"); return new Date(+y, +mo - 1, 1).toLocaleDateString([], { month: "short", year: "numeric" }); };
  im.error = out.subs.length ? "" : "No candidates found under the “Candidate Submitted” header in this tab.";
  im.preview = out.subs.length ? { ...out, from: fmt(ds[0]), to: fmt(ds[ds.length - 1]) } : null;
}
async function histSave(btn) {
  const p = HIST.imp?.preview; if (!p) return;
  btn.classList.add("is-loading"); btn.disabled = true;
  const chunk = (rows, n) => Array.from({ length: Math.ceil(rows.length / n) || 0 }, (_, i) => rows.slice(i * n, i * n + n));
  const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k, v]) => !k.startsWith("_") && v !== "" && v != null));
  const parts = chunk(p.subs.map(strip), 400).map((rows) => ({ kind: "subs", rows }));
  const meta = { id: HIST.id, client: HIST.client, sheet: HIST.imp.sheet, file: HIST.imp.file, from: p.from, to: p.to, subs: p.subs.length, at: new Date().toISOString(), by: state.user?.name || state.user?.email || "" };
  try {
    await state.store.saveHistory(HIST.id, meta, parts);
    HIST.data = histPrepare({ meta, parts: JSON.parse(JSON.stringify(parts)) });
    HIST.view = "list"; HIST.imp = null; histRender();
    toast(`History saved: ${p.subs.length} candidates`, "var(--s-done)");
  } catch (e) {
    console.error(e); btn.classList.remove("is-loading"); btn.disabled = false;
    toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules in Firebase." : "That didn't save. Check your connection.", "#E2632B");
  }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  const op = t.closest("[data-hist-open]"); if (op) { histOpen(op.dataset.histOpen); return; }
  if (!t.closest("#hist")) return;
  const row = t.closest("[data-hist-row]"); if (row) { histCard(+row.dataset.histRow); return; }
  const st = t.closest("[data-hist-st]"); if (st) { HIST.st = st.dataset.histSt; HIST.limit = 150; histRender(); return; }
  if (t.closest("[data-hist-sort]")) { HIST.newest = !HIST.newest; histRender(); return; }
  if (t.closest("[data-hist-more]")) { HIST.limit += 150; histRender(); return; }
  const same = t.closest("[data-hist-same]"); if (same) { histCardClose(); HIST.q = HIST.data.subs.find((r) => r._k === same.dataset.histSame)?.name || ""; HIST.st = ""; HIST.limit = 150; histRender(); $("#hist .sheet").scrollTop = 0; return; }
  if (t.closest("[data-hist-import]")) { if (!state.isAdmin) return; HIST.view = "import"; HIST.imp = null; histRender(); return; }
  if (t.closest("[data-hist-back]")) { HIST.view = "list"; HIST.imp = null; histRender(); return; }
  if (t.closest("[data-hist-save]")) { histSave(t.closest("[data-hist-save]")); return; }
});
document.addEventListener("input", (e) => { if (e.target instanceof Element && e.target.id === "hist-q") { HIST.q = e.target.value; HIST.limit = 150; histRender(); } });
document.addEventListener("change", (e) => {
  if (!(e.target instanceof Element)) return;
  if (e.target.id === "hist-file" && e.target.files?.[0]) histPickFile(e.target.files[0]);
  if (e.target.id === "hist-sheet" && HIST.imp) { HIST.imp.sheet = e.target.value; histPreview(); histRender(); }
});

/* Candidate card: opens over the History list (prev / next, Esc or click outside to close) */
function histCard(i) {
  const r = HIST.data?.subs.find((x) => x._i === i); if (!r) return;
  HIST.card = i;
  const stv = HIST_ST[r.st], q = HIST.q.trim();
  const pos = HIST.shown.indexOf(i), prev = HIST.shown[pos - 1], next = HIST.shown[pos + 1];
  const f = (label, v) => `<div><dt>${label}</dt><dd>${histMark(v, q) || `<span class="muted">—</span>`}</dd></div>`;
  let layer = $(".hist-layer");
  const fresh = !layer;
  if (fresh) { layer = document.createElement("div"); layer.className = "hist-layer"; document.body.appendChild(layer); }
  layer.innerHTML = `<div class="hist-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="hist-card-name">
    <div class="hcard-top">
      <div class="hcard-id"><span class="hcard-av">${esc(initials(r.name))}</span><div><h3 id="hist-card-name">${histMark(r.name, q)}</h3><p>${histMark(r.role, q) || "No role"}${r.date ? ` · submitted ${histMark(r.date, q)}` : ""}</p></div></div>
      <div class="hcard-nav">
        <button type="button" class="hcard-btn" data-hcard-go="${prev ?? ""}" ${prev == null ? "disabled" : ""} aria-label="Previous candidate" title="Previous (←)">${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}</button>
        <button type="button" class="hcard-btn" data-hcard-go="${next ?? ""}" ${next == null ? "disabled" : ""} aria-label="Next candidate" title="Next (→)">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</button>
        <button type="button" class="hcard-btn" data-hcard-close aria-label="Close" title="Close (Esc)">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button>
      </div>
    </div>
    ${stv || r._n > 1 ? `<div class="hcard-tags">${stv ? `<span class="hist-tag tone-${stv.tone}"><i></i>${stv.label}</span>` : ""}${r._n > 1 ? `<span class="hist-rep">${r._n}× in history</span>` : ""}</div>` : ""}
    <dl class="hcard-grid">
      ${f("Role submitted", r.role)}${f("Date submitted", r.date)}
      ${f("Wants to interview", r.interview)}${f("Hired", r.hired)}
      ${f("Role hired for", r.roleHired)}${f("Start date", r.start)}
      ${f("Recruiter", r.recruiter)}
    </dl>
    <div class="hist-notes"><h4>Notes</h4>${r.notes ? `<p>${histMark(r.notes, q)}</p>` : `<p class="muted">No notes for this candidate.</p>`}</div>
    ${r._n > 1 ? `<button type="button" class="hist-same" data-hist-same="${esc(r._k)}">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 14)}Show all ${r._n} entries for ${esc(r.name)}</button>` : ""}
    ${pos >= 0 ? `<p class="hcard-pos">${pos + 1} of ${HIST.shown.length}</p>` : ""}
  </div>`;
  if (fresh) { requestAnimationFrame(() => layer.classList.add("is-open")); document.addEventListener("keydown", histCardKey, true); }
  else layer.querySelector(".hist-card").classList.add("is-swap");
  $$(".hist-row.is-current").forEach((x) => x.classList.remove("is-current"));
  $(`.hist-row[data-hist-row="${i}"]`)?.classList.add("is-current");
  layer.querySelector(".hist-card").focus({ preventScroll: true });
}
function histCardClose() {
  const layer = $(".hist-layer"); if (!layer) return;
  document.removeEventListener("keydown", histCardKey, true);
  layer.classList.remove("is-open"); HIST.card = null;
  setTimeout(() => layer.remove(), 220);
  $(`.hist-row[data-hist-row].is-current`)?.focus({ preventScroll: true });
}
function histCardKey(e) {
  if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); histCardClose(); return; }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const pos = HIST.shown.indexOf(HIST.card), to = HIST.shown[pos + (e.key === "ArrowLeft" ? -1 : 1)];
    e.preventDefault(); e.stopImmediatePropagation(); if (to != null) histCard(to);
  }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest(".hist-layer")) return;
  if (!t.closest(".hist-card") || t.closest("[data-hcard-close]")) { histCardClose(); return; }
  const go = t.closest("[data-hcard-go]"); if (go && go.dataset.hcardGo !== "") { histCard(+go.dataset.hcardGo); return; }
  const same = t.closest("[data-hist-same]"); if (same) { histCardClose(); HIST.q = HIST.data.subs.find((r) => r._k === same.dataset.histSame)?.name || ""; HIST.st = ""; HIST.limit = 150; histRender(); $("#hist .sheet").scrollTop = 0; }
});

/* ==========================================================================
   Staffing desk (RS4TW · JS4TW · HRA RPO)
   Sample data for now. Later: Pipedrive (companies, deals, job orders) and Workable (candidates, stages).
   People listed in CFG.staffingDesk.users see ONLY this tool. The super admin sees it too.
   ========================================================================== */
const SDC = CFG.staffingDesk || {};
const STAFF = (SDC.users || []).map(lower);
const SD_BLOCKED = (SDC.blockedStates || ["OH", "WA", "ND", "WY"]).map((s) => s.toUpperCase());
const SD = { tab: "overview", part: "all", owner: "all", service: "all", client: "all", rec: "all", period: "month", docF: "all", q: "", subF: "all", sort: { key: "days", dir: -1 }, cal: null, data: null, stack: [], animate: true };
// Same sections as the Staffing Desk Plan (page 5): pipeline, companies, job orders, candidates, submittals, interviews and offers, placements, documents, reports
const SD_TABS = [["overview", "Overview"], ["pipeline", "Pipeline & leads"], ["companies", "Companies"], ["jobs", "Job orders"], ["cands", "Candidates"], ["subs", "Submittals"], ["ivs", "Interviews & offers"], ["starts", "Placements"], ["docs", "Documents"], ["reports", "Reports"]];
// Plan page 4, readiness boundary: no contractor starts until all five are approved
const SD_READY = [["employer", "Employer of record"], ["insurance", "Insurance / workers' comp"], ["payroll", "Payroll set up"], ["funding", "Funding approved"], ["terms", "Client terms signed"]];
const sdIsContract = (j) => j && j.service !== "Direct" && j.service !== "RPO";
const sdReadyN = (j) => SD_READY.filter(([k]) => j.ready?.[k]).length;
const sdReadyOk = (j) => !sdIsContract(j) || sdReadyN(j) === SD_READY.length;
const SD_PARTS = { RPO: "HRA · RPO", RS4TW: "RS4TW", JS4TW: "JS4TW" };
const SD_STAGES = ["Target", "Engaged", "Qualified", "Proposal", "Approved"];
const SD_SUBST = ["Submitted", "Interview", "Offer", "Placed"];
const SD_PERIOD = { week: ["This week", 7], month: ["This month", 31], quarter: ["This quarter", 92], all: ["All time", 9999] };
const sdCanSee = () => Boolean(state.user) && ((state.isSuper && !sjHidden("staffing")) || state.staffOnly);

function sdSample() {
  const now = new Date(), D = 864e5;
  const at = (d, h = 9, m = 0) => { const x = new Date(now.getTime() - d * D); x.setHours(h, m, 0, 0); return x; };
  // Kept small on purpose for demos, and matched to the Staffing Desk Plan (Dec 7, 2026): Northgate is the plan's "sample client"
  const co = [
    ["c1", "Northgate Controls", "Active customer", "Indianapolis, IN", { RS4TW: "Ryan", JS4TW: "John", RPO: "RPO team" }, [["Dana Whitfield", "Engineering Manager"], ["Marcus Lee", "Plant HR Lead"]]],
    ["c2", "Ironwood Automation", "Active customer", "Greenville, SC", { RS4TW: "Ryan" }, [["Tom Reyes", "Engineering Director"]]],
    ["c3", "Ridgeline Utilities", "Active customer", "Tulsa, OK", { RS4TW: "Ryan" }, [["Priya Natarajan", "Director of Operations"]]],
    ["c4", "Summit Packaging", "Active customer", "Columbus, OH", { RS4TW: "Ryan", JS4TW: "John" }, [["Erin Matthews", "HR Manager"]]],
    ["c5", "Cedar Valley Foods", "New lead", "Cedar Rapids, IA", {}, [["Hannah Cole", "Talent Acquisition Lead"]]]
  ].map(([id, name, status, city, owners, contacts]) => ({ id, name, status, city, state: city.slice(-2), owners, contacts: contacts.map(([n, t]) => ({ name: n, title: t })) }));
  const opps = [
    ["o1", "c1", "Controls team (JO-1001)", "RS4TW", "Ryan", "Approved", 24000, 6, "Client feedback", 0],
    ["o2", "c1", "Field technicians (JO-1002)", "JS4TW", "John", "Approved", 62000, 4, "Submit 1 more", 1],
    ["o3", "c1", "OPP-2001 Recruiting capacity 2027", "RPO", "RPO team", "Proposal", 96000, 8, "Send revised proposal", 0],
    ["o4", "c2", "Mechanical design (JO-1003)", "RS4TW", "Ryan", "Approved", 18500, 12, "2nd interview", 1],
    ["o5", "c2", "Electrical technicians", "JS4TW", "John", "Engaged", 33000, 5, "Intro call with Tom", 2],
    ["o6", "c3", "Project engineer (JO-1004)", "RS4TW", "Ryan", "Approved", 36000, 19, "Restart the search", -2],
    ["o7", "c3", "Lineworker crew", "JS4TW", "John", "Target", 0, 3, "Find decision maker", 3],
    ["o8", "c4", "Maintenance contractors (JO-1005)", "JS4TW", "John", "Qualified", 29000, 9, "Workers' comp check", 0],
    ["o9", "c5", "Seasonal hiring support", "RPO", "RPO team", "Target", 0, 2, "Assign an owner", 1]
  ].map(([id, co, title, part, owner, stage, value, days, next, due]) => ({ id, co, title, part, owner, stage, value, days, next, due }));
  const jobs = [
    ["JO-1001", "c1", "Controls Engineer", "Direct", "RS4TW", "Ryan", 6, 1, "Open", "IN", { fee: 24000 }, "Feedback due", "amber"],
    ["JO-1002", "c1", "Field Technician", "Contract", "JS4TW", "John", 4, 3, "Open", "IN", { pay: 32, bill: 48 }, "Submit 1 more", "blue"],
    ["JO-1003", "c2", "Mechanical Designer", "Direct", "RS4TW", "Ryan", 12, 1, "Open", "SC", { fee: 18500 }, "2nd interview", "green"],
    ["JO-1004", "c3", "Project Engineer", "Contract to hire", "RS4TW", "Ryan", 19, 1, "Open", "OK", { pay: 45, bill: 68 }, "Stalled", "red"],
    ["JO-1005", "c4", "Maintenance Technician", "Contract", "JS4TW", "John", 9, 2, "Open", "OH", { pay: 28, bill: 42 }, "Coverage hold", "red"],
    ["JO-1006", "c4", "Production Supervisor", "Direct", "RS4TW", "Ryan", 41, 1, "Filled", "OH", { fee: 21000 }, "Start confirmed", "green"]
  ].map(([id, co, title, service, part, owner, days, openings, status, st, money, next, tone]) => ({ id, co, title, service, part, owner, days, openings, status, state: st, ...money, next, tone, bcc: `${id.toLowerCase().replace("-", "")}@hra.pipedrivemail.com` }));
  const RD = { "JO-1002": "11110", "JO-1004": "11111", "JO-1005": "10111" };   // employer, insurance, payroll, funding, client terms
  jobs.forEach((j) => { if (RD[j.id]) j.ready = Object.fromEntries(SD_READY.map(([k], i) => [k, RD[j.id][i] === "1"])); });
  const R = ["Taylor Brooks", "Jordan Pike"];
  const subs = [
    ["JO-1001", "Evan Mitchell", 5, 10, 14, "Interview", "Not required", "Email", 1],
    ["JO-1001", "Rachel Kim", 4, 15, 2, "Submitted", "Not required", "Email", null],
    ["JO-1001", "Luis Ortega", 3, 11, 30, "Rejected", "Not required", "Email", 1],
    ["JO-1002", "Darnell Hayes", 3, 9, 5, "Interview", "Signed", "Client portal", 1],
    ["JO-1002", "Kyle Brennan", 2, 13, 20, "Submitted", "Signed", "Client portal", null],
    ["JO-1002", "Marco Silva", 2, 14, 0, "Submitted", "Signed", "Client portal", null],
    ["JO-1002", "Tyrell Moore", 1, 10, 45, "Submitted", "Sent, not signed", "Client portal", null],
    ["JO-1002", "Ben Carter", 4, 16, 10, "Rejected", "Signed", "Client portal", 2],
    ["JO-1003", "Hannah Price", 10, 10, 0, "Interview", "Not required", "Email", 2],
    ["JO-1003", "Owen Patel", 9, 9, 40, "Offer", "Not required", "Email", 1],
    ["JO-1003", "Grace Liu", 8, 14, 15, "Rejected", "Not required", "Email", 6],
    ["JO-1003", "Sean Murphy", 7, 11, 0, "Submitted", "Not required", "Email", null, true],
    ["JO-1004", "Nadia Rahman", 14, 10, 30, "Submitted", "Signed", "VMS", null],
    ["JO-1005", "Chris Walton", 6, 9, 15, "Submitted", "Signed", "Email", null, false, true],
    ["JO-1006", "Brian Foster", 35, 9, 30, "Placed", "Not required", "Email", 28],
    ["JO-1006", "Kara Simmons", 36, 15, 0, "Rejected", "Not required", "Email", 30]
  ].map(([jo, name, d, h, m, status, rtr, method, fb, noConsent, noBcc], i) => {
    const job = jobs.find((j) => j.id === jo), company = co.find((c) => c.id === job.co);
    const sent = at(d, h, m), by = i % 4 === 3 && job.part !== "RPO" ? R[i % 2] : job.owner === "RPO team" ? "Kristin Cooney" : job.owner;
    const consent = noConsent ? null : name === "Evan Mitchell" ? (() => { const c = new Date(sent.getTime() - D); c.setHours(14, 30, 0, 0); return c; })() : new Date(sent.getTime() - (2 + (i % 5) * 7) * 36e5);   // plan page 3: yes Tuesday 2:30, submitted Wednesday 10:14
    return { id: "S" + (101 + i), jo, co: job.co, part: job.part, owner: job.owner, service: job.service, name, sent, by, to: company.contacts[0].name, method, status, rtr, consent,
      feedback: fb == null ? null : at(fb, 11, 0), conf: method === "Email" ? "Original email saved" : method === "VMS" ? `VMS ID ${48200 + i * 7}` : `Portal ref ${7310 + i * 3}`,
      file: `${name.split(" ")[0]}_${(name.split(" ")[1] || "batch")}_resume_as_sent.pdf`,
      bcc: method === "Email" ? !noBcc : null,   // Pipedrive Smart Bcc copy of the submittal email
      ivAt: status === "Interview" ? at(-((i % 4) + 1), 10 + (i % 3), 0) : null, offerAt: status === "Offer" ? at(2, 16, 0) : null };
  });
  const starts = [];
  const bf = subs.find((x) => x.name === "Brian Foster"); if (bf) { const job = jobs.find((j) => j.id === bf.jo); starts.push({ id: bf.id, name: bf.name, jo: bf.jo, co: bf.co, part: bf.part, owner: bf.owner, service: job.service, start: at(10, 8, 0), end: null, title: job.title, fee: job.fee, gp: null }); }
  const offer = subs.find((s) => s.status === "Offer");
  if (offer) { const job = jobs.find((j) => j.id === offer.jo); starts.push({ id: offer.id, name: offer.name, jo: offer.jo, co: offer.co, part: offer.part, owner: offer.owner, service: job.service, start: at(-14, 8, 0), end: null, title: job.title, fee: job.fee, gp: null, pending: true }); }
  const iv = subs.find((s) => s.jo === "JO-1002" && s.status === "Interview");
  if (iv) { const job = jobs.find((j) => j.id === iv.jo); starts.push({ id: iv.id + "b", name: "Field tech crew (3)", jo: iv.jo, co: iv.co, part: iv.part, owner: iv.owner, service: job.service, start: at(-12, 7, 0), end: at(-12 - 90, 17, 0), title: job.title, gp: job.bill - job.pay, fee: null, pending: true }); }
  return { co, opps, jobs, subs, starts, updated: now };
}

/* ---------- filters ---------- */
const sdCo = (id) => SD.data.co.find((c) => c.id === id) || { name: "Unknown", contacts: [], owners: {} };
const sdJob = (id) => SD.data.jobs.find((j) => j.id === id);
function sdPass(x) {
  if (SD.part !== "all" && x.part !== SD.part) return false;
  if (SD.client !== "all" && x.co !== SD.client) return false;
  if (SD.owner !== "all" && x.owner !== SD.owner) return false;
  if (SD.service !== "all" && x.service && x.service !== SD.service) return false;
  return true;
}
const sdInPeriod = (d) => d && (Date.now() - d.getTime()) / 864e5 <= SD_PERIOD[SD.period][1];
function sdView() {
  const d = SD.data;
  const opps = d.opps.filter((o) => (SD.client === "all" || o.co === SD.client) && (SD.part === "all" || o.part === SD.part) && (SD.owner === "all" || o.owner === SD.owner) && (SD.service === "all" || (SD.service === "RPO") === (o.part === "RPO")));
  const jobs = d.jobs.filter(sdPass);
  const subs = d.subs.filter(sdPass).filter((s) => SD.rec === "all" || s.by === SD.rec);
  const starts = d.starts.filter(sdPass);
  return { opps, jobs, subs, starts };
}

/* ---------- formatting ---------- */
const sdMoney = (n) => n == null ? "—" : n >= 1000 ? "$" + (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "K" : "$" + n;
const sdDay = (d) => d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";
const sdWhen = (d) => d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "—";
const sdAgo = (d) => { if (!d) return "—"; const n = Math.floor((Date.now() - d.getTime()) / 864e5); return n <= 0 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`; };
const sdPartTag = (p) => `<span class="sd-part sd-part-${p.toLowerCase()}">${esc(SD_PARTS[p] || p)}</span>`;
const sdChip = (txt, tone) => `<span class="sd-chip tone-${tone}">${esc(txt)}</span>`;
const sdAgeTone = (n) => n > 30 ? "red" : n > 14 ? "amber" : "green";
const sdStTone = { Submitted: "blue", Interview: "violet", Offer: "amber", Placed: "green", Rejected: "gray" };
const sdRtrTone = { Signed: "green", "Not required": "gray", "Sent, not signed": "amber", Missing: "red" };
function sdMoneyLine(j) { return j.fee ? `${sdMoney(j.fee)} fee` : j.bill ? `$${j.bill - j.pay}/hr GP` : "—"; }
const SD_I = {
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  warn: '<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.5v.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>'
};

/* ---------- render ---------- */
function renderStaffing() {
  const root = $("#sd-root"); if (!root || !sdCanSee()) return;
  if (!SD.data) SD.data = sdSample();
  const v = sdView();
  const owners = [...new Set(SD.data.jobs.map((j) => j.owner))];
  const head = `
    <header class="sd-head">
      <div>
        <h1 class="hero-title">Staffing desk</h1>
        <p class="hero-sub">Pipeline, job orders, submittals and starts in one place.</p>
      </div>
      <div class="sd-sample" title="These are made-up records to show the layout. Pipedrive and Workable connect later.">
        <span class="sd-pulse"></span>Sample data <small>Pipedrive + Workable connect later</small>
      </div>
    </header>
    <div class="sd-bar">
      <div class="sd-parts" role="group" aria-label="Partnership">
        ${[["all", "All HRA"], ["RPO", "RPO"], ["RS4TW", "RS4TW"], ["JS4TW", "JS4TW"]].map(([k, l]) => `<button type="button" class="sd-pbtn${SD.part === k ? " is-on" : ""}" data-sd-part="${k}">${l}</button>`).join("")}
      </div>
      <div class="sd-filters">
        ${ddHTML("sd-owner", { label: "Owner", value: SD.owner, options: [{ value: "all", label: "Everyone" }, ...owners.map((o) => ({ value: o, label: o }))] })}
        ${ddHTML("sd-client", { label: "Client", value: SD.client, options: [{ value: "all", label: "All" }, ...SD.data.co.map((c) => ({ value: c.id, label: c.name }))] })}
        ${ddHTML("sd-rec", { label: "Recruiter", value: SD.rec, options: [{ value: "all", label: "All" }, ...[...new Set(SD.data.subs.map((x) => x.by))].map((r) => ({ value: r, label: r }))] })}
        ${ddHTML("sd-service", { label: "Service", value: SD.service, options: [{ value: "all", label: "All" }, ...["Direct", "Contract", "Contract to hire", "RPO"].map((s) => ({ value: s, label: s }))] })}
        ${ddHTML("sd-period", { label: "", value: SD.period, align: "right", options: Object.entries(SD_PERIOD).map(([k, [l]]) => ({ value: k, label: l })) })}
        <span class="sd-upd">${svgI(SD_I.clock, 14)}Updated ${SD.data.updated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
      </div>
    </div>
    <nav class="sd-tabs" role="tablist" aria-label="Staffing desk sections">
      ${SD_TABS.map(([k, l]) => `<button type="button" role="tab" class="sd-tab${SD.tab === k ? " is-on" : ""}" data-sd-tab="${k}" aria-selected="${SD.tab === k}">${l}${k === "subs" ? `<span class="sd-tcount">${v.subs.filter((s) => sdInPeriod(s.sent)).length}</span>` : k === "jobs" ? `<span class="sd-tcount">${v.jobs.filter((j) => j.status === "Open").length}</span>` : ""}</button>`).join("")}
    </nav>`;
  const body = { overview: sdOverview, pipeline: sdPipeline, companies: sdCompanies, jobs: sdJobs, cands: sdCands, subs: sdSubs, ivs: sdIvs, starts: sdStarts, docs: sdDocs, reports: sdReports }[SD.tab](v);
  root.innerHTML = `<div class="sd${SD.animate ? " is-anim" : ""}">${head}<div class="sd-body" data-sd-body="${SD.tab}">${body}</div></div>`;
  if (SD.animate) sdCountUp(root);
  SD.animate = false;
}
function sdCountUp(root) {
  if (reduceMotion) return;
  $$("[data-sd-n]", root).forEach((el) => {
    const end = Number(el.dataset.sdN), t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(end * e); if (p < 1) requestAnimationFrame(step); };
    el.textContent = "0"; requestAnimationFrame(step);
  });
}

function sdAttention(v) {
  const items = [];
  for (const s of v.subs) if (!s.consent) items.push({ tone: "red", text: `Consent not documented: ${s.name} → ${s.jo}`, open: `sub:${s.id}` });
  for (const s of v.subs) if (s.rtr === "Missing" || s.rtr === "Sent, not signed") items.push({ tone: s.rtr === "Missing" ? "red" : "amber", text: `RTR ${s.rtr === "Missing" ? "missing" : "not signed yet"}: ${s.name} → ${s.jo}`, open: `sub:${s.id}` });
  for (const j of v.jobs) if (j.status === "Open" && sdIsContract(j) && !sdReadyOk(j)) items.push({ tone: "red", text: `${j.id} not ready for contractor starts: ${sdReadyN(j)} of ${SD_READY.length} approved`, open: `job:${j.id}` });
  for (const s of v.subs) if (s.bcc === false) items.push({ tone: "amber", text: `Submittal email not copied to Pipedrive: ${s.name} → ${s.jo}`, open: `sub:${s.id}` });
  for (const j of v.jobs) if (j.status === "Open" && j.service !== "Direct" && j.service !== "RPO" && SD_BLOCKED.includes(j.state)) items.push({ tone: "red", text: `${j.id} is contract work in ${j.state}: no starts until state-fund coverage`, open: `job:${j.id}` });
  const waiting = v.subs.filter((s) => s.status === "Submitted" && !s.feedback && (Date.now() - s.sent) / 864e5 >= 3);
  if (waiting.length) items.push({ tone: "amber", text: `${waiting.length} submittal${waiting.length > 1 ? "s" : ""} with no client reply in 3+ days`, go: "subs:waiting" });
  for (const j of v.jobs) { const n = SD.data.subs.filter((s) => s.jo === j.id).length; if (j.status === "Open" && n === 0) items.push({ tone: "amber", text: `${j.id} ${j.title}: no submittals yet`, open: `job:${j.id}` }); else if (j.status === "Open" && j.days > 14 && n < 3) items.push({ tone: "amber", text: `${j.id} open ${j.days} days · ${n} submittal${n === 1 ? "" : "s"}`, open: `job:${j.id}` }); }
  for (const o of v.opps) if (o.due < 0) items.push({ tone: "amber", text: `Follow-up overdue: ${sdCo(o.co).name} · ${o.next}`, open: `opp:${o.id}` });
  if (SD.part === "all" && SD.owner === "all") for (const c of SD.data.co) if (!Object.keys(c.owners).length) items.push({ tone: "blue", text: `New lead with no owner: ${c.name}`, open: `co:${c.id}` });
  const rank = { red: 0, amber: 1, blue: 2 };
  return items.sort((a, b) => rank[a.tone] - rank[b.tone]);
}

function sdFunnel(rows, color) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return `<div class="sd-funnel">${rows.map(([l, n], i) => `<div class="sd-frow"><span>${esc(l)}</span><span class="sd-ftrack"><i style="width:${Math.max(3, (n / max) * 100)}%;background:${color};animation-delay:${i * 60}ms"></i></span><b>${n}</b></div>`).join("")}</div>`;
}
function sdOverview(v) {
  const reached = (i) => v.opps.filter((o) => SD_STAGES.indexOf(o.stage) >= i).length;
  const ps = v.subs.filter((s) => sdInPeriod(s.sent));
  const ix = (st) => ps.filter((s) => s.status !== "Rejected" ? SD_SUBST.indexOf(s.status) >= SD_SUBST.indexOf(st) : false).length;
  const open = v.jobs.filter((j) => j.status === "Open");
  const due = v.opps.filter((o) => o.due <= 0).length + v.subs.filter((s) => s.status === "Submitted" && (Date.now() - s.sent) / 864e5 >= 3).length;
  const ivs = v.subs.filter((s) => s.status === "Interview").length;
  const up = v.starts.filter((s) => { const d = (s.start - Date.now()) / 864e5; return d >= -1 && d <= 30; }).length;
  const kpis = [
    ["Qualified opportunities", reached(2), "pipeline"], ["Open job orders", open.length, "jobs"], ["Follow-ups due", due, "subs:waiting"],
    ["Interviews in play", ivs, "subs:interview"], ["Upcoming starts", up, "starts"]
  ];
  const att = sdAttention(v);
  const buckets = [["0-2", 0, 2], ["3-5", 3, 5], ["6-10", 6, 10], ["11-15", 11, 15], ["16-30", 16, 30], ["31-60", 31, 60], ["61+", 61, 1e9]].map(([l, a, b]) => [l, open.filter((j) => j.days >= a && j.days <= b).length]);
  const bmax = Math.max(1, ...buckets.map((b) => b[1]));
  const estFee = open.reduce((a, j) => a + (j.fee || 0), 0), estGp = open.reduce((a, j) => a + (j.bill ? (j.bill - j.pay) * 40 * j.openings : 0), 0);
  const soon = v.starts.filter((s) => { const d = (s.start - Date.now()) / 864e5, e = s.end ? (s.end - Date.now()) / 864e5 : null; return (d >= -1 && d <= 45) || (e != null && e >= -1 && e <= 45); })
    .flatMap((s) => [((s.start - Date.now()) / 864e5 >= -1 && (s.start - Date.now()) / 864e5 <= 45) ? { kind: "Start", d: s.start, s } : null, s.end && (s.end - Date.now()) / 864e5 >= -1 && (s.end - Date.now()) / 864e5 <= 45 ? { kind: "End", d: s.end, s } : null]).filter(Boolean).sort((a, b) => a.d - b.d);
  return `
    <section class="sd-kpis">${kpis.map(([l, n, go], i) => `<button type="button" class="sd-kpi" data-sd-go="${go}" style="--i:${i}"><b data-sd-n="${n}">${n}</b><span>${l}</span></button>`).join("")}</section>
    <section class="sd-row3">
      <article class="sd-card"><h3>Business development</h3><p class="sd-cap">Pipedrive deals that reached each stage</p>${sdFunnel(SD_STAGES.map((s, i) => [s === "Target" ? "Targets" : s, reached(i)]), "linear-gradient(90deg,#0A1E3F,#1F3B6E)")}</article>
      <article class="sd-card"><h3>Recruiting activity</h3><p class="sd-cap">${esc(SD_PERIOD[SD.period][0])} · from submittals</p>${sdFunnel([["Submittals", ps.length], ["Interviews", ix("Interview")], ["Offers", ix("Offer")], ["Starts", ix("Placed")]], "linear-gradient(90deg,#3E6FA8,#6C9BD2)")}</article>
      <article class="sd-card sd-att"><h3>Needs attention <span class="sd-count">${att.length}</span></h3>
        <ul>${att.slice(0, 6).map((a) => `<li><button type="button" class="tone-${a.tone}" ${a.open ? `data-sd-open="${a.open}"` : `data-sd-go="${a.go}"`}>${esc(a.text)}</button></li>`).join("") || `<li class="sd-none">All clear. Nothing needs attention.</li>`}</ul>
        ${att.length > 6 ? `<button type="button" class="sd-more" data-sd-allatt>Show all ${att.length}</button>` : ""}
      </article>
    </section>
    <section class="sd-card sd-wide">
      <div class="sd-card-head"><div><h3>Open job orders</h3><p class="sd-cap">Est. ${sdMoney(estFee)} in direct fees · ${sdMoney(estGp)} gross profit per week on contract</p></div><button type="button" class="sd-link" data-sd-go="jobs">See all</button></div>
      ${sdJobTable(open.slice().sort((a, b) => b.days - a.days).slice(0, 6), true)}
    </section>
    <section class="sd-row2">
      <article class="sd-card"><h3>Job order aging</h3><p class="sd-cap">Open job orders by days open</p>
        <div class="sd-aging">${buckets.map(([l, n], i) => `<div class="sd-acol"><span class="sd-abar" style="height:${n ? Math.max(10, (n / bmax) * 100) : 0}%;--c:${["#3B82C4", "#3B82C4", "#E0A800", "#E0A800", "#F26A26", "#E5484D", "#8B5CF6"][i]};animation-delay:${i * 50}ms">${n ? `<b>${n}</b>` : ""}</span><small>${l}</small></div>`).join("")}</div>
      </article>
      <article class="sd-card"><div class="sd-card-head"><div><h3>Starts & ends</h3><p class="sd-cap">Next 45 days</p></div><button type="button" class="sd-link" data-sd-go="starts">Calendar</button></div>
        <ul class="sd-se">${soon.map((x) => `<li><button type="button" data-sd-open="job:${x.s.jo}"><span class="sd-se-d"><b>${x.d.getDate()}</b><small>${x.d.toLocaleDateString("en-US", { month: "short" })}</small></span><span class="sd-se-t"><b>${esc(x.s.name)}</b><small>${esc(x.s.title)} · ${esc(sdCo(x.s.co).name)}</small></span>${sdChip(x.kind + (x.s.pending ? " (pending)" : ""), x.kind === "Start" ? "green" : "orange")}</button></li>`).join("") || `<li class="sd-none">No starts or ends coming up.</li>`}</ul>
      </article>
    </section>`;
}

function sdJobTable(list, compact) {
  if (!list.length) return `<p class="sd-empty">No job orders match these filters.</p>`;
  const th = (k, l) => compact ? `<th>${l}</th>` : `<th><button type="button" data-sd-sort="${k}" class="${SD.sort.key === k ? "is-on" : ""}">${l}${SD.sort.key === k ? (SD.sort.dir > 0 ? " ↑" : " ↓") : ""}</button></th>`;
  return `<div class="sd-tablewrap"><table class="sd-table">
    <thead><tr>${th("id", "JO")}${th("client", "Client · role")}${th("service", "Service")}${th("owner", "Owner")}${compact ? "" : th("status", "Status")}${th("days", "Days")}${th("subs", "Subs")}${compact ? "" : th("money", "Est.")}<th>Next step</th><th>Open in</th></tr></thead>
    <tbody>${list.map((j) => { const n = SD.data.subs.filter((s) => s.jo === j.id).length; return `<tr data-sd-open="job:${j.id}" tabindex="0">
      <td class="sd-mono">${j.id.replace("JO-", "")}</td>
      <td><b>${esc(sdCo(j.co).name)}</b> · ${esc(j.title)}${j.openings > 1 ? ` <span class="sd-muted">(${j.openings})</span>` : ""}</td>
      <td>${esc(j.service)}${sdIsContract(j) && j.ready ? ` <span class="sd-rdy${sdReadyOk(j) ? " is-ok" : ""}" title="Contractor readiness: ${sdReadyN(j)} of ${SD_READY.length} approved">${sdReadyN(j)}/${SD_READY.length}</span>` : ""}</td><td>${sdPartTag(j.part)} <span class="sd-muted">${esc(j.owner)}</span></td>
      ${compact ? "" : `<td>${sdChip(j.status, j.status === "Open" ? "blue" : j.status === "Filled" ? "green" : "gray")}</td>`}
      <td><span class="sd-age tone-${sdAgeTone(j.days)}">${j.days}</span></td><td>${n}</td>
      ${compact ? "" : `<td class="sd-nowrap">${sdMoneyLine(j)}</td>`}
      <td>${sdChip(j.next, j.tone)}</td>
      <td class="sd-nowrap"><span class="sd-src" title="Opens the record once Pipedrive is connected">Pipedrive</span><span class="sd-src" title="Opens the job once Workable is connected">Workable</span></td>
    </tr>`; }).join("")}</tbody></table></div>`;
}

function sdPipeline(v) {
  const cols = SD_STAGES.map((st) => ({ st, list: v.opps.filter((o) => o.stage === st).sort((a, b) => a.due - b.due) }));
  const total = v.opps.reduce((a, o) => a + o.value, 0);
  return `<p class="sd-note">Read-only view of Pipedrive deals. Changes happen in Pipedrive, so nothing is counted twice. Total est. value ${sdMoney(total)}.</p>
  <div class="sd-board">${cols.map((c, ci) => `<section class="sd-col" style="--i:${ci}">
    <header><b>${c.st}</b><span>${c.list.length}</span><small>${sdMoney(c.list.reduce((a, o) => a + o.value, 0))}</small></header>
    <div class="sd-col-list">${c.list.map((o) => `<button type="button" class="sd-deal" data-sd-open="opp:${o.id}">
      <span class="sd-deal-top">${sdPartTag(o.part)}${o.value ? `<b>${sdMoney(o.value)}</b>` : ""}</span>
      <strong>${esc(sdCo(o.co).name)}</strong><span class="sd-deal-t">${esc(o.title)}</span>
      <span class="sd-deal-f"><span class="sd-muted">${esc(o.owner)} · ${o.days}d in stage</span><span class="sd-due tone-${o.due < 0 ? "red" : o.due === 0 ? "amber" : "gray"}">${o.due < 0 ? `${-o.due}d overdue` : o.due === 0 ? "Today" : `In ${o.due}d`}</span></span>
    </button>`).join("") || `<p class="sd-empty">Nothing here</p>`}</div></section>`).join("")}</div>`;
}

function sdCompanies(v) {
  const list = SD.data.co.filter((c) => (SD.part === "all" || c.owners[SD.part]) && (SD.owner === "all" || Object.values(c.owners).includes(SD.owner)));
  const byStatus = ["Active customer", "Prospect", "New lead"].map((s) => [s, list.filter((c) => c.status === s).length]);
  const smax = Math.max(1, ...byStatus.map((b) => b[1]));
  const jobsOf = (c) => v.jobs.filter((j) => j.co === c.id && j.status === "Open");
  const top = list.map((c) => [c.name, jobsOf(c).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const tmax = Math.max(1, ...top.map((t) => t[1]));
  return `<section class="sd-row2">
    <article class="sd-card"><h3>Companies by status</h3>${sdFunnel(byStatus.map(([s, n]) => [s, n]), "linear-gradient(90deg,#0E9F7E,#5CC9A7)")}</article>
    <article class="sd-card"><h3>Companies by open job orders</h3>${top.length ? sdFunnel(top, "linear-gradient(90deg,#00377F,#2D6BFF)") : `<p class="sd-empty">No open job orders.</p>`}</article>
  </section>
  <section class="sd-cos">${list.map((c, i) => { const opps = v.opps.filter((o) => o.co === c.id), jobs = jobsOf(c); return `<button type="button" class="sd-co" data-sd-open="co:${c.id}" style="--i:${i}">
    <span class="sd-co-top"><span class="sd-co-av">${esc(initials(c.name))}</span><span><b>${esc(c.name)}</b><small>${esc(c.city)}</small></span>${sdChip(c.status, c.status === "Active customer" ? "green" : c.status === "Prospect" ? "blue" : "amber")}</span>
    <span class="sd-co-own">${Object.entries(c.owners).map(([p, o]) => `<span>${sdPartTag(p)}<small>${esc(o)}</small></span>`).join("") || `<span class="sd-muted">No owner yet</span>`}</span>
    <span class="sd-co-stats"><span><b>${jobs.length}</b> open orders</span><span><b>${opps.length}</b> deals</span><span><b>${SD.data.starts.filter((s) => s.co === c.id && !s.pending).length}</b> placements</span></span>
  </button>`; }).join("") || `<p class="sd-empty">No companies match these filters.</p>`}</section>`;
}

function sdJobs(v) {
  const q = SD.q.trim().toLowerCase();
  const val = (j, k) => ({ id: j.id, client: sdCo(j.co).name + j.title, service: j.service, owner: j.owner, status: j.status, days: j.days, subs: SD.data.subs.filter((s) => s.jo === j.id).length, money: j.fee || (j.bill ? (j.bill - j.pay) * 2080 * j.openings / 52 : 0) })[k];
  const list = v.jobs.filter((j) => !q || `${j.id} ${j.title} ${sdCo(j.co).name} ${j.owner} ${j.service} ${j.state}`.toLowerCase().includes(q))
    .sort((a, b) => { const x = val(a, SD.sort.key), y = val(b, SD.sort.key); return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * SD.sort.dir; });
  return `<div class="sd-tools"><label class="sd-search">${svgI(SD_I.search, 16)}<input id="sd-q" type="search" placeholder="Search job orders, clients, owners…" value="${esc(SD.q)}" autocomplete="off" /></label><span class="sd-muted">${list.length} job order${list.length === 1 ? "" : "s"}</span></div>
  <section class="sd-card sd-wide">${sdJobTable(list, false)}</section>`;
}

function sdSubs(v) {
  const F = {
    all: ["All", () => true], waiting: ["Awaiting feedback", (s) => s.status === "Submitted" && !s.feedback && (Date.now() - s.sent) / 864e5 >= 3],
    interview: ["Interviewing", (s) => s.status === "Interview" || s.status === "Offer"], gaps: ["Consent / RTR gaps", (s) => !s.consent || s.rtr === "Missing" || s.rtr === "Sent, not signed"]
  };
  const q = SD.q.trim().toLowerCase();
  const base = v.subs.filter((s) => SD.subF !== "all" || sdInPeriod(s.sent));
  const list = base.filter(F[SD.subF][1]).filter((s) => !q || `${s.name} ${s.jo} ${sdCo(s.co).name} ${s.by} ${s.to}`.toLowerCase().includes(q)).sort((a, b) => b.sent - a.sent);
  return `<div class="sd-tools"><div class="sd-sf">${Object.entries(F).map(([k, [l, fn]]) => `<button type="button" class="sd-pbtn${SD.subF === k ? " is-on" : ""}" data-sd-subf="${k}">${l}<span>${(k === "all" ? base : v.subs).filter(fn).length}</span></button>`).join("")}</div>
    <label class="sd-search">${svgI(SD_I.search, 16)}<input id="sd-q" type="search" placeholder="Search candidates, job orders, clients…" value="${esc(SD.q)}" autocomplete="off" /></label></div>
  <p class="sd-note">Every submittal keeps its proof: consent, RTR, the resume as sent, who sent it, to whom, when and how. Records lock once saved.</p>
  <section class="sd-card sd-wide">${list.length ? `<div class="sd-tablewrap"><table class="sd-table">
    <thead><tr><th>Candidate</th><th>Job order</th><th>Sent</th><th>By → to</th><th>Method</th><th>Consent</th><th>RTR</th><th>Status</th></tr></thead>
    <tbody>${list.map((s) => `<tr data-sd-open="sub:${s.id}" tabindex="0">
      <td><b>${esc(s.name)}</b></td><td><span class="sd-mono">${s.jo}</span> <span class="sd-muted">${esc(sdCo(s.co).name)}</span></td>
      <td class="sd-nowrap">${sdWhen(s.sent)}</td><td>${esc(s.by)} <span class="sd-muted">→ ${esc(s.to)}</span></td><td>${esc(s.method)}</td>
      <td>${s.consent ? `<span class="sd-ok">${svgI(SD_I.check, 14)}${sdDay(s.consent)}</span>` : sdChip("Missing", "red")}</td>
      <td>${sdChip(s.rtr, sdRtrTone[s.rtr])}</td><td>${sdChip(s.status, sdStTone[s.status])}</td></tr>`).join("")}</tbody></table></div>` : `<p class="sd-empty">No submittals match these filters.</p>`}</section>`;
}

function sdStarts(v) {
  const now = new Date();
  if (!SD.cal) SD.cal = new Date(now.getFullYear(), now.getMonth(), 1);
  const m = SD.cal, first = new Date(m.getFullYear(), m.getMonth(), 1), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const ev = [];
  for (const s of v.starts) { ev.push({ d: s.start, kind: "Start", s }); if (s.end) ev.push({ d: s.end, kind: "End", s }); }
  const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(`<span class="sd-cd is-out"></span>`);
  for (let d = 1; d <= days; d++) {
    const day = new Date(m.getFullYear(), m.getMonth(), d), es = ev.filter((e) => same(e.d, day));
    cells.push(`<span class="sd-cd${same(day, now) ? " is-today" : ""}${es.length ? " has-ev" : ""}"><small>${d}</small>${es.map((e) => `<button type="button" class="sd-ev tone-${e.kind === "Start" ? "green" : "orange"}" data-sd-open="job:${e.s.jo}" title="${esc(e.kind + ": " + e.s.name)}">${esc(e.s.name.split(" ")[0])}</button>`).join("")}</span>`);
  }
  const month = ev.filter((e) => e.d.getMonth() === m.getMonth() && e.d.getFullYear() === m.getFullYear()).sort((a, b) => a.d - b.d);
  return `<section class="sd-row2 sd-row-cal">
    <article class="sd-card"><div class="sd-card-head"><h3>${m.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
      <span class="sd-calnav"><button type="button" class="hcard-btn" data-sd-cal="-1" aria-label="Previous month">${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}</button><button type="button" class="hcard-btn" data-sd-cal="0" aria-label="This month">${svgI(SD_I.clock, 15)}</button><button type="button" class="hcard-btn" data-sd-cal="1" aria-label="Next month">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</button></span></div>
      <div class="sd-cal">${["S", "M", "T", "W", "T", "F", "S"].map((d) => `<b>${d}</b>`).join("")}${cells.join("")}</div>
      <p class="sd-legend"><span class="tone-green"></span>Start <span class="tone-orange"></span>Assignment end</p>
    </article>
    <article class="sd-card"><h3>This month</h3><ul class="sd-se">${month.map((x) => `<li><button type="button" data-sd-open="job:${x.s.jo}"><span class="sd-se-d"><b>${x.d.getDate()}</b><small>${x.d.toLocaleDateString("en-US", { month: "short" })}</small></span><span class="sd-se-t"><b>${esc(x.s.name)}</b><small>${esc(x.s.title)} · ${esc(sdCo(x.s.co).name)} · ${x.s.gp ? `$${x.s.gp}/hr GP` : sdMoney(x.s.fee) + " fee"}</small></span>${sdChip(x.kind + (x.s.pending ? " (pending)" : ""), x.kind === "Start" ? "green" : "orange")}</button></li>`).join("") || `<li class="sd-none">Nothing this month.</li>`}</ul></article>
  </section>
  <section class="sd-card sd-wide"><div class="sd-card-head"><div><h3>All placements</h3><p class="sd-cap">Direct hires and contractors. Contract starts wait until the job is ready (employer, insurance, payroll, funding, client terms).</p></div></div>
    <div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Person</th><th>Job order</th><th>Service</th><th>Owner</th><th>Start</th><th>End</th><th>Value</th><th>Ready?</th></tr></thead><tbody>
    ${v.starts.slice().sort((a, b) => a.start - b.start).map((x) => { const j = sdJob(x.jo); const ok = sdReadyOk(j); return `<tr data-sd-open="job:${x.jo}" tabindex="0"><td><b>${esc(x.name)}</b>${x.pending ? ` <span class="sd-muted">(pending)</span>` : ""}</td><td><span class="sd-mono">${x.jo}</span> <span class="sd-muted">${esc(sdCo(x.co).name)}</span></td><td>${esc(x.service)}</td><td>${sdPartTag(x.part)} <span class="sd-muted">${esc(x.owner)}</span></td><td class="sd-nowrap">${sdDay(x.start)}</td><td class="sd-nowrap">${x.end ? sdDay(x.end) : "—"}</td><td class="sd-nowrap">${x.gp ? `$${x.gp}/hr GP` : sdMoney(x.fee) + " fee"}</td><td>${sdIsContract(j) ? (ok ? sdChip("Ready", "green") : sdChip(`Hold · ${sdReadyN(j)}/${SD_READY.length}`, "red")) : sdChip("Direct", "gray")}</td></tr>`; }).join("") || `<tr><td colspan="8" class="sd-empty">No placements match these filters.</td></tr>`}
    </tbody></table></div></section>`;
}

/* ---------- Candidates: searchable, owned, easy to move later (plan page 1) ---------- */
function sdCandList(v) {
  const m = new Map();
  for (const s of v.subs) { if (/batch/i.test(s.name)) continue; const c = m.get(s.name) || { name: s.name, owner: s.by, subs: [], last: null }; c.subs.push(s); if (!c.last || s.sent > c.last.sent) { c.last = s; c.owner = s.by; } m.set(s.name, c); }
  return [...m.values()];
}
function sdCands(v) {
  const q = SD.q.trim().toLowerCase();
  const list = sdCandList(v).filter((c) => !q || `${c.name} ${c.owner} ${c.subs.map((s) => s.jo + " " + sdJob(s.jo).title + " " + sdCo(s.co).name).join(" ")}`.toLowerCase().includes(q)).sort((a, b) => b.last.sent - a.last.sent);
  return `<div class="sd-tools"><label class="sd-search">${svgI(SD_I.search, 16)}<input id="sd-q" type="search" placeholder="Search candidates, skills, clients…" value="${esc(SD.q)}" autocomplete="off" /></label><span class="sd-muted">${list.length} candidate${list.length === 1 ? "" : "s"}</span><button type="button" class="btn btn-ghost" data-sd-csv>${svgI('<path d="M12 4v12M7.5 11.5L12 16l4.5-4.5"/><path d="M4 18v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1"/>', 15)}Export CSV</button></div>
  <p class="sd-note">Candidates live in Workable, owned by the person who submitted them. No spreadsheets, and the CSV makes them easy to move later.</p>
  <section class="sd-card sd-wide">${list.length ? `<div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Candidate</th><th>Owner</th><th>Submitted to</th><th>Latest</th><th>Consent</th><th>Last activity</th></tr></thead><tbody>
    ${list.map((c) => `<tr data-sd-open="sub:${c.last.id}" tabindex="0"><td><b>${esc(c.name)}</b><small class="sd-sub">${esc(sdJob(c.last.jo).title)}</small></td><td>${esc(c.owner)}</td><td>${c.subs.map((s) => `<span class="sd-mono">${s.jo}</span>`).join(" ")}</td><td>${sdChip(c.last.status, sdStTone[c.last.status])}</td><td>${c.subs.every((s) => s.consent) ? `<span class="sd-ok">${svgI(SD_I.check, 14)}On file</span>` : sdChip("Missing", "red")}</td><td class="sd-nowrap">${sdAgo(c.last.sent)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="sd-empty">No candidates match.</p>`}</section>`;
}
function sdCsv() {
  const rows = [["Candidate", "Owner", "Job orders", "Latest status", "Consent on file", "Last submitted"], ...sdCandList(sdView()).map((c) => [c.name, c.owner, c.subs.map((s) => s.jo).join(" "), c.last.status, c.subs.every((s) => s.consent) ? "Yes" : "No", sdDay(c.last.sent)])];
  const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "staffing-desk-candidates-SAMPLE.csv"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}

/* ---------- Interviews & offers ---------- */
function sdIvs(v) {
  const iv = v.subs.filter((s) => s.status === "Interview").sort((a, b) => (a.ivAt || 0) - (b.ivAt || 0));
  const of = v.subs.filter((s) => s.status === "Offer");
  const row = (s, when, next) => `<tr data-sd-open="sub:${s.id}" tabindex="0"><td><b>${esc(s.name)}</b></td><td><span class="sd-mono">${s.jo}</span> ${esc(sdJob(s.jo).title)} <span class="sd-muted">${esc(sdCo(s.co).name)}</span></td><td>${sdPartTag(s.part)} <span class="sd-muted">${esc(s.owner)}</span></td><td class="sd-nowrap">${when}</td><td>${next}</td></tr>`;
  const now = Date.now();
  return `<section class="sd-card sd-wide"><div class="sd-card-head"><div><h3>Interviews <span class="sd-count">${iv.length}</span></h3><p class="sd-cap">Every interview logs a follow-up for client feedback.</p></div></div>
    ${iv.length ? `<div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Candidate</th><th>Job order</th><th>Owner</th><th>Interview</th><th>Next step</th></tr></thead><tbody>${iv.map((s) => row(s, s.ivAt ? sdWhen(s.ivAt) : "To schedule", s.ivAt && s.ivAt < now ? sdChip("Get feedback", "amber") : sdChip("Prep candidate", "blue"))).join("")}</tbody></table></div>` : `<p class="sd-empty">No interviews right now.</p>`}</section>
  <section class="sd-card sd-wide"><div class="sd-card-head"><div><h3>Offers <span class="sd-count">${of.length}</span></h3><p class="sd-cap">Offer out → accepted → start date set in Placements.</p></div></div>
    ${of.length ? `<div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Candidate</th><th>Job order</th><th>Owner</th><th>Answer due</th><th>Next step</th></tr></thead><tbody>${of.map((s) => row(s, s.offerAt ? sdWhen(s.offerAt) : "—", sdChip("Waiting on candidate", "amber"))).join("")}</tbody></table></div>` : `<p class="sd-empty">No offers out.</p>`}</section>`;
}

/* ---------- Documents: where the proof lives ---------- */
function sdDocList(v) {
  const docs = [];
  for (const s of v.subs) {
    docs.push({ type: "Resume as sent", name: s.file, link: `${s.jo} · ${s.name}`, date: s.sent, where: "SharePoint", ok: true, open: `sub:${s.id}` });
    if (s.method === "Email") docs.push({ type: "Submittal email", name: `Submittal: ${s.name} → ${s.to}`, link: s.jo, date: s.sent, where: s.bcc ? "Outlook + Pipedrive" : "Outlook only", ok: s.bcc !== false, open: `sub:${s.id}` });
    if (s.consent) docs.push({ type: "Candidate consent", name: `“Yes, you may present me for ${s.jo}”`, link: `${s.jo} · ${s.name}`, date: s.consent, where: "Outlook", ok: true, open: `sub:${s.id}` });
    if (s.rtr !== "Not required") docs.push({ type: "RTR", name: `RTR · ${s.name} · ${s.jo}`, link: `${s.jo} · ${s.name}`, date: s.consent || s.sent, where: "DocuSign", ok: s.rtr === "Signed", status: s.rtr, open: `sub:${s.id}` });
  }
  for (const c of SD.data.co) if (c.status === "Active customer" && (SD.client === "all" || SD.client === c.id)) docs.push({ type: "Client agreement", name: `${c.name} · signed terms`, link: c.name, date: null, where: "SharePoint", ok: true, open: `co:${c.id}` });
  return docs;
}
function sdDocs(v) {
  const all = sdDocList(v); const types = ["Resume as sent", "Submittal email", "Candidate consent", "RTR", "Client agreement"];
  const q = SD.q.trim().toLowerCase();
  const list = all.filter((d) => (SD.docF === "all" || d.type === SD.docF) && (!q || `${d.name} ${d.link} ${d.type}`.toLowerCase().includes(q))).sort((a, b) => (b.date || 0) - (a.date || 0));
  return `<div class="sd-tools"><div class="sd-sf">${[["all", "All"], ...types.map((t) => [t, t])].map(([k, l]) => `<button type="button" class="sd-pbtn${SD.docF === k ? " is-on" : ""}" data-sd-docf="${esc(k)}">${esc(l)}<span>${k === "all" ? all.length : all.filter((d) => d.type === k).length}</span></button>`).join("")}</div>
    <label class="sd-search">${svgI(SD_I.search, 16)}<input id="sd-q" type="search" placeholder="Search documents…" value="${esc(SD.q)}" autocomplete="off" /></label></div>
  <p class="sd-note">Originals stay in HRA's approved systems (SharePoint, Outlook, DocuSign). This list only points to them.</p>
  <section class="sd-card sd-wide">${list.length ? `<div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Type</th><th>Document</th><th>Linked to</th><th>Date</th><th>Where it lives</th><th></th></tr></thead><tbody>
    ${list.map((d) => `<tr data-sd-open="${d.open}" tabindex="0"><td>${sdChip(d.type, d.type === "RTR" ? "violet" : d.type === "Client agreement" ? "green" : "blue")}</td><td><span class="sd-file">${svgI(SD_I.file, 14)}${esc(d.name)}</span></td><td class="sd-muted">${esc(d.link)}</td><td class="sd-nowrap">${d.date ? sdDay(d.date) : "—"}</td><td>${esc(d.where)}</td><td>${d.ok ? `<span class="sd-ok">${svgI(SD_I.check, 14)}</span>` : sdChip(d.status || "Check", "amber")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="sd-empty">No documents match.</p>`}</section>`;
}

/* ---------- Reports + the plan's three checks: find it, prove it, reconcile it ---------- */
function sdReports(v) {
  const d = SD.data;
  // find it: every client has an owner and every job order sits under a company record
  const noOwner = d.co.filter((c) => !Object.keys(c.owners).length);
  const orphan = d.jobs.filter((j) => !d.co.some((c) => c.id === j.co));
  // prove it: consent + original submittal on file
  const proofOk = v.subs.filter((s) => s.consent && s.file && (s.rtr === "Signed" || s.rtr === "Not required"));
  const proofPct = v.subs.length ? proofOk.length / v.subs.length : 1;
  // reconcile it: no duplicate candidates on the same job, no duplicate companies, counts match the sources
  const dupSub = []; const seen = new Set(); for (const s of d.subs) { const k = s.jo + "|" + s.name.toLowerCase(); if (seen.has(k)) dupSub.push(s); seen.add(k); }
  const dupCo = d.co.filter((c, i) => d.co.findIndex((x) => x.name.toLowerCase().replace(/\W/g, "") === c.name.toLowerCase().replace(/\W/g, "")) !== i);
  const checks = [
    ["Find it", noOwner.length + orphan.length === 0, noOwner.length ? `${noOwner.length} compan${noOwner.length === 1 ? "y has" : "ies have"} no owner yet (${noOwner.map((c) => c.name).join(", ")})` : "Every client has an owner and every job order sits under its company", "Both owners pull up a client, its job orders and next steps in a minute."],
    ["Prove it", proofPct === 1, `${proofOk.length} of ${v.subs.length} submittals have consent, the resume as sent and the RTR when needed (${Math.round(proofPct * 100)}%)`, "Consent and the original submittal are there for the right people."],
    ["Reconcile it", dupSub.length + dupCo.length === 0, `${dupSub.length} duplicate submittal${dupSub.length === 1 ? "" : "s"} · ${dupCo.length} duplicate compan${dupCo.length === 1 ? "y" : "ies"} · ${d.opps.length} deals and ${d.jobs.length} job orders, same as Pipedrive and Workable`, "No duplicates, and the reports match the source systems."]
  ];
  // activity by person
  const people = [...new Set(v.subs.map((s) => s.by))];
  const act = people.map((p) => { const ss = v.subs.filter((s) => s.by === p && sdInPeriod(s.sent)); return { p, subs: ss.length, iv: ss.filter((s) => ["Interview", "Offer", "Placed"].includes(s.status)).length, off: ss.filter((s) => ["Offer", "Placed"].includes(s.status)).length, pl: ss.filter((s) => s.status === "Placed").length }; }).sort((a, b) => b.subs - a.subs);
  // submittals to starts by service
  const svc = ["Direct", "Contract", "Contract to hire", "RPO"].map((sv) => { const ss = v.subs.filter((s) => s.service === sv); const pl = ss.filter((s) => s.status === "Placed").length; return [sv, ss.length, pl]; }).filter((x) => x[1]);
  const open = v.jobs.filter((j) => j.status === "Open");
  const fee = open.reduce((a, j) => a + (j.fee || 0), 0), gp = open.reduce((a, j) => a + (j.bill ? (j.bill - j.pay) * 40 * j.openings : 0), 0);
  const waiting = v.subs.filter((s) => s.status === "Submitted" && !s.feedback);
  return `<section class="sd-checks">${checks.map(([t, ok, txt, goal]) => `<article class="sd-card sd-check${ok ? " is-ok" : ""}"><span class="sd-check-i">${svgI(ok ? SD_I.check : '<path d="M12 7v6M12 16.5v.01"/>', 16)}</span><h3>${t}</h3><p class="sd-cap">${esc(goal)}</p><p>${esc(txt)}</p></article>`).join("")}</section>
  <section class="sd-row2">
    <article class="sd-card"><h3>Activity by person</h3><p class="sd-cap">${esc(SD_PERIOD[SD.period][0])}</p><div class="sd-tablewrap"><table class="sd-table"><thead><tr><th>Person</th><th>Submittals</th><th>Interviews</th><th>Offers</th><th>Starts</th></tr></thead><tbody>${act.map((a) => `<tr><td><b>${esc(a.p)}</b></td><td>${a.subs}</td><td>${a.iv}</td><td>${a.off}</td><td>${a.pl}</td></tr>`).join("")}</tbody></table></div></article>
    <article class="sd-card"><h3>Submittals to starts</h3><p class="sd-cap">By service</p>${sdFunnel(svc.map(([sv, n, pl]) => [`${sv} · ${pl} start${pl === 1 ? "" : "s"}`, n]), "linear-gradient(90deg,#3E6FA8,#6C9BD2)")}</article>
  </section>
  <section class="sd-row2">
    <article class="sd-card"><h3>Outstanding feedback</h3><p class="sd-cap">${waiting.length} submittal${waiting.length === 1 ? "" : "s"} waiting on the client</p><ul class="sd-attlist">${waiting.sort((a, b) => a.sent - b.sent).slice(0, 8).map((s) => `<li><button type="button" class="tone-${(Date.now() - s.sent) / 864e5 >= 3 ? "amber" : "blue"}" data-sd-open="sub:${s.id}">${esc(s.name)} → ${s.jo} · ${sdAgo(s.sent)}</button></li>`).join("") || `<li class="sd-none">Nothing waiting.</li>`}</ul></article>
    <article class="sd-card"><h3>Estimated revenue</h3><p class="sd-cap">Open job orders · estimates now, actuals as we grow</p><div class="sd-est"><div><span>Direct fees</span><b>${sdMoney(fee)}</b></div><div><span>Contract GP / week</span><b>${sdMoney(gp)}</b></div><div><span>Pipeline value</span><b>${sdMoney(v.opps.reduce((a, o) => a + o.value, 0))}</b></div></div></article>
  </section>`;
}

/* ---------- pop-up cards ---------- */
function sdCardHtml(key) {
  const [kind, id] = key.split(":");
  const d = SD.data;
  const grid = (rows) => `<dl class="hcard-grid">${rows.map(([l, val]) => `<div><dt>${esc(l)}</dt><dd>${val || `<span class="muted">—</span>`}</dd></div>`).join("")}</dl>`;
  const top = (av, title, sub, tags) => `<div class="hcard-top"><div class="hcard-id"><span class="hcard-av sd-av-${kind}">${esc(av)}</span><div><h3 id="sd-card-title">${esc(title)}</h3><p>${sub}</p></div></div>
    <div class="hcard-nav">${SD.stack.length > 1 ? `<button type="button" class="hcard-btn" data-sd-back aria-label="Back" title="Back">${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}</button>` : ""}<button type="button" class="hcard-btn" data-sd-close aria-label="Close" title="Close (Esc)">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button></div></div>${tags ? `<div class="hcard-tags">${tags}</div>` : ""}`;
  const srcBtns = (a) => `<div class="sd-srcs">${a.map((s) => `<button type="button" class="sd-srcbtn" disabled title="Available once ${s} is connected">${svgI(SD_I.ext, 14)}Open in ${s}</button>`).join("")}</div>`;
  if (kind === "job") {
    const j = sdJob(id), c = sdCo(j.co), subs = d.subs.filter((s) => s.jo === id);
    const groups = [...SD_SUBST, "Rejected"].map((st) => [st, subs.filter((s) => s.status === st)]);
    const blocked = j.service !== "Direct" && j.service !== "RPO" && SD_BLOCKED.includes(j.state);
    return top(j.id.replace("JO-", ""), `${j.id} · ${j.title}`, `${esc(c.name)} · ${esc(c.city)}`, `${sdPartTag(j.part)}${sdChip(j.status, j.status === "Open" ? "blue" : j.status === "Filled" ? "green" : "gray")}${sdChip(j.service, "gray")}${blocked ? sdChip("Workers' comp hold", "red") : ""}`)
      + grid([["Owner", esc(j.owner)], ["Openings", String(j.openings)], ["Days open", `<span class="sd-age tone-${sdAgeTone(j.days)}">${j.days}</span>`], ["Estimate", j.fee ? `${sdMoney(j.fee)} fee` : `Pay $${j.pay} · bill $${j.bill} · <b>$${j.bill - j.pay}/hr GP</b>`], ["Hiring contact", esc(c.contacts[0]?.name + " · " + c.contacts[0]?.title)], ["Next step", sdChip(j.next, j.tone)]])
      + (blocked ? `<p class="sd-warn">${svgI(SD_I.warn, 16)}Contract work in ${j.state} needs state-fund workers' comp. No contractor starts until it's in place.</p>` : "")
      + (sdIsContract(j) && j.ready ? `<div class="sd-ready${sdReadyOk(j) ? " is-ok" : ""}"><h4>Ready for contractor starts? <span>${sdReadyN(j)} of ${SD_READY.length}</span></h4><ul>${SD_READY.map(([k, l]) => `<li class="${j.ready[k] ? "is-on" : ""}">${svgI(j.ready[k] ? SD_I.check : '<path d="M12 7v6M12 16.5v.01"/>', 13)}${l}</li>`).join("")}</ul><p>${sdReadyOk(j) ? "All approved. Contractors can start." : "No contractor starts until all five are approved. Direct placement can go ahead on approved terms."}</p></div>` : "")
      + `<div class="sd-bcc"><span>${svgI(SD_I.send, 14)}<b>Pipedrive Bcc for this job order</b><small>Bcc this address on every submittal email so it lands on the right deal. Pipedrive notes can be edited, so the original also stays in SharePoint.</small></span><code>${esc(j.bcc)}</code><button type="button" class="sd-link" data-sd-copy="${esc(j.bcc)}">Copy</button></div>`
      + `<div class="sd-subgroups"><h4>Submissions on this job <span>${subs.length}</span></h4>${groups.map(([st, l]) => `<div class="sd-sg${l.length ? "" : " is-empty"}"><span class="sd-sg-h">${sdChip(st, sdStTone[st])}<small>${l.length}</small></span>${l.map((s) => `<button type="button" class="sd-sg-row" data-sd-open="sub:${s.id}"><b>${esc(s.name)}</b><span class="sd-muted">${sdWhen(s.sent)} · ${esc(s.by)}</span>${!s.consent || s.rtr === "Missing" ? `<span class="sd-dotwarn" title="Consent or RTR gap"></span>` : ""}</button>`).join("")}</div>`).join("")}</div>`
      + srcBtns(["Pipedrive", "Workable"]);
  }
  if (kind === "sub") {
    const s = d.subs.find((x) => x.id === id), j = sdJob(s.jo), c = sdCo(s.co);
    const steps = [
      [s.consent ? "done" : "miss", "Candidate consent", s.consent ? sdWhen(s.consent) : "Not documented"],
      [s.rtr === "Signed" ? "done" : s.rtr === "Not required" ? "skip" : "miss", "Right to Represent", s.rtr === "Signed" ? "Signed in DocuSign" : s.rtr === "Not required" ? "Not required for this client" : s.rtr],
      ["done", `Submitted by ${s.method.toLowerCase()}`, `${sdWhen(s.sent)} · ${esc(s.by)} → ${esc(s.to)}`],
      ["done", "Submission confirmation", esc(s.conf)],
      ...(s.bcc === null ? [] : [[s.bcc ? "done" : "miss", "Copied to the Pipedrive deal (Bcc)", s.bcc ? `Logged on ${esc(s.jo)} in Pipedrive` : "Not copied. Forward the original to the job order's Bcc address."]]),
      [s.feedback ? "done" : s.status === "Submitted" ? "wait" : "done", "Client feedback", s.feedback ? sdWhen(s.feedback) : `Waiting · sent ${sdAgo(s.sent)}`]
    ];
    if (s.status !== "Submitted") steps.push([s.status === "Rejected" ? "skip" : "done", s.status === "Rejected" ? "Not selected" : s.status, ""]);
    return top(initials(s.name), s.name, `${esc(j.id)} · ${esc(j.title)} · ${esc(c.name)}`, `${sdChip(s.status, sdStTone[s.status])}${sdPartTag(s.part)}<span class="sd-lock">${svgI(SD_I.shield, 13)}Locked record</span>`)
      + `<ol class="sd-proof">${steps.map(([st, l, sub]) => `<li class="is-${st}"><span class="sd-pdot">${st === "done" ? svgI(SD_I.check, 12) : st === "miss" ? "!" : ""}</span><b>${esc(l)}</b>${sub ? `<small>${sub}</small>` : ""}</li>`).join("")}</ol>`
      + grid([["Resume as sent", `<span class="sd-file">${svgI(SD_I.file, 14)}${esc(s.file)}</span>`], ["Recipient", esc(s.to)], ["Method", esc(s.method)], ["Sent by", esc(s.by)]])
      + srcBtns(["Workable", "SharePoint"]);
  }
  if (kind === "opp") {
    const o = d.opps.find((x) => x.id === id), c = sdCo(o.co);
    return top(initials(c.name), o.title, esc(c.name), `${sdPartTag(o.part)}${sdChip(o.stage, "blue")}`)
      + grid([["Owner", esc(o.owner)], ["Est. value", o.value ? sdMoney(o.value) : "Not set"], ["Days in stage", String(o.days)], ["Next step", `${esc(o.next)} · <span class="sd-due tone-${o.due < 0 ? "red" : o.due === 0 ? "amber" : "gray"}">${o.due < 0 ? `${-o.due}d overdue` : o.due === 0 ? "today" : `in ${o.due}d`}</span>`], ["Contact", esc(c.contacts[0]?.name + " · " + c.contacts[0]?.title)], ["Company status", esc(c.status)]])
      + `<div class="sd-stagebar">${SD_STAGES.map((st, i) => `<span class="${SD_STAGES.indexOf(o.stage) >= i ? "is-on" : ""}">${st}</span>`).join("")}</div>`
      + `<p class="sd-cap"><button type="button" class="sd-link" data-sd-open="co:${c.id}">See everything at ${esc(c.name)}</button></p>` + srcBtns(["Pipedrive"]);
  }
  if (kind === "co") {
    const c = sdCo(id), opps = d.opps.filter((o) => o.co === id), jobs = d.jobs.filter((j) => j.co === id);
    return top(initials(c.name), c.name, `${esc(c.city)} · one company record for every service`, `${sdChip(c.status, c.status === "Active customer" ? "green" : c.status === "Prospect" ? "blue" : "amber")}`)
      + `<div class="sd-owners">${["RPO", "RS4TW", "JS4TW"].map((p) => `<div class="${c.owners[p] ? "" : "is-off"}">${sdPartTag(p)}<b>${esc(c.owners[p] || "No owner")}</b><small>${((n) => `${n} deal${n === 1 ? "" : "s"}`)(opps.filter((o) => o.part === p).length)} · ${((n) => `${n} job order${n === 1 ? "" : "s"}`)(jobs.filter((j) => j.part === p).length)}</small></div>`).join("")}</div>`
      + `<div class="sd-mini"><h4>Contacts</h4>${c.contacts.map((p) => `<p><b>${esc(p.name)}</b> <span class="sd-muted">${esc(p.title)}</span></p>`).join("")}</div>`
      + `<div class="sd-mini"><h4>Job orders</h4>${jobs.map((j) => `<button type="button" class="sd-sg-row" data-sd-open="job:${j.id}"><b>${j.id} · ${esc(j.title)}</b><span class="sd-muted">${esc(j.owner)} · ${j.status} · ${j.days}d</span></button>`).join("") || `<p class="sd-muted">None yet</p>`}</div>`
      + `<div class="sd-mini"><h4>Deals</h4>${opps.map((o) => `<button type="button" class="sd-sg-row" data-sd-open="opp:${o.id}"><b>${esc(o.title)}</b><span class="sd-muted">${esc(o.owner)} · ${o.stage}${o.value ? " · " + sdMoney(o.value) : ""}</span></button>`).join("") || `<p class="sd-muted">None yet</p>`}</div>`
      + srcBtns(["Pipedrive"]);
  }
  if (kind === "att") {
    const att = sdAttention(sdView());
    return top("!", "Needs attention", `${att.length} item${att.length === 1 ? "" : "s"} across the desk`, "")
      + `<ul class="sd-attlist">${att.map((a) => `<li><button type="button" class="tone-${a.tone}" ${a.open ? `data-sd-open="${a.open}"` : `data-sd-go="${a.go}"`}>${esc(a.text)}</button></li>`).join("")}</ul>`;
  }
  return "";
}
function sdOpen(key, push = true) {
  if (push) SD.stack.push(key);
  let layer = $(".sd-layer"); const fresh = !layer;
  if (fresh) { layer = document.createElement("div"); layer.className = "sd-layer"; document.body.appendChild(layer); document.addEventListener("keydown", sdKey, true); }
  layer.innerHTML = `<div class="hist-card sd-cardpop" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sd-card-title">${sdCardHtml(key)}</div>`;
  if (fresh) requestAnimationFrame(() => layer.classList.add("is-open")); else layer.firstElementChild.classList.add("is-swap");
  layer.firstElementChild.focus({ preventScroll: true });
}
function sdClose() {
  const layer = $(".sd-layer"); if (!layer) return;
  SD.stack = []; document.removeEventListener("keydown", sdKey, true);
  layer.classList.remove("is-open"); setTimeout(() => layer.remove(), reduceMotion ? 0 : 220);
}
function sdKey(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); if (SD.stack.length > 1) { SD.stack.pop(); sdOpen(SD.stack[SD.stack.length - 1], false); } else sdClose(); } }
function sdGo(go) {
  const [tab, f] = go.split(":");
  sdClose(); SD.tab = tab; SD.q = ""; if (tab === "subs") SD.subF = f || "all"; SD.animate = true; renderStaffing();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}
function sdFilter(k, val) { SD[k] = val; SD.animate = true; renderStaffing(); }

document.addEventListener("click", (e) => {
  const t = e.target;
  if (t.classList?.contains("sd-layer")) { sdClose(); return; }
  if (!t.closest?.("#sd-root, .sd-layer")) return;
  const op = t.closest("[data-sd-open]"); if (op) { sdOpen(op.dataset.sdOpen); return; }
  const go = t.closest("[data-sd-go]"); if (go) { sdGo(go.dataset.sdGo); return; }
  if (t.closest("[data-sd-close]")) { sdClose(); return; }
  if (t.closest("[data-sd-back]")) { SD.stack.pop(); sdOpen(SD.stack[SD.stack.length - 1], false); return; }
  if (t.closest("[data-sd-allatt]")) { sdOpen("att:all"); return; }
  const cp = t.closest("[data-sd-copy]"); if (cp) { navigator.clipboard?.writeText(cp.dataset.sdCopy).then(() => toast("Copied", "var(--s-done)"), () => {}); return; }
  const df = t.closest("[data-sd-docf]"); if (df) { SD.docF = df.dataset.sdDocf; renderStaffing(); return; }
  if (t.closest("[data-sd-csv]")) { sdCsv(); return; }
  const tb = t.closest("[data-sd-tab]"); if (tb) { SD.tab = tb.dataset.sdTab; SD.q = ""; SD.animate = true; renderStaffing(); return; }
  const pb = t.closest("[data-sd-part]"); if (pb) { sdFilter("part", pb.dataset.sdPart); return; }
  const sf = t.closest("[data-sd-subf]"); if (sf) { SD.subF = sf.dataset.sdSubf; renderStaffing(); return; }
  const so = t.closest("[data-sd-sort]"); if (so) { const k = so.dataset.sdSort; SD.sort = { key: k, dir: SD.sort.key === k ? -SD.sort.dir : (k === "days" || k === "subs" || k === "money" ? -1 : 1) }; renderStaffing(); return; }
  const cal = t.closest("[data-sd-cal]"); if (cal) { const n = Number(cal.dataset.sdCal), now = new Date(); SD.cal = n ? new Date(SD.cal.getFullYear(), SD.cal.getMonth() + n, 1) : new Date(now.getFullYear(), now.getMonth(), 1); renderStaffing(); return; }
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("#sd-root tr[data-sd-open]")) { e.preventDefault(); sdOpen(e.target.dataset.sdOpen); }
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "sd-q") return;
  const pos = e.target.selectionStart; SD.q = e.target.value; renderStaffing();
  const i = $("#sd-q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
});

/* ==========================================================================
   Hours bank (Super J admin only unless shown): hours sold, used and left per client,
   imported from the Schedule Maker (+ Operations Updates for start dates). Data lives in Firebase only.
   ========================================================================== */
const HB = { data: null, manual: {}, loaded: false, loading: false, f: "active", q: "", imp: null, sort: "status", open: (() => { try { return JSON.parse(localStorage.getItem("hra_hb_open") || "{}"); } catch { return {}; } })() };
const HB_STOP = new Set(["and", "the", "llc", "inc", "co", "company", "service", "services", "plumbing", "heating", "air", "hvac", "electric", "home", "nexhire", "nexstar", "sons", "mgmnt", "formerly", "conditioning", "cooling", "logistics", "warehouse", "logistoics", "oh", "sewer", "drain", "defense"]);
const hbTokens = (s) => String(s || "").toLowerCase().replace(/([a-z])\s*&\s*([a-z])\b/g, "$1$2").replace(/&/g, " ").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).map((w) => w.length > 3 ? w.replace(/s$/, "") : w).filter((w) => w.length > 1 && !HB_STOP.has(w) && !HB_STOP.has(w + "s"));   // "S&J" → "sj"
const hbCanSee = () => Boolean(state.user) && state.isSuper && !state.staffOnly && !sjHidden("hoursbank");
const hbHas = (n) => Number.isFinite(n);
const hbH = (n) => (n < 0 ? "−" : "") + Math.abs(Math.round(n * 10) / 10).toLocaleString("en-US") + "";
const hbDay = (iso, y) => { if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return ""; const d = new Date(iso.slice(0, 10) + "T12:00"); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(y || d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
// --- parsing (same logic as tested offline) ---
const hbVal = (c) => { const v = c?.value; if (v == null) return null; if (typeof v === "object" && !(v instanceof Date)) { if ("result" in v) return v.result ?? null; if (v.richText) return v.richText.map((t) => t.text).join(""); if (v.text) return v.text; return null; } return v; };
const hbNum = (v) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[,\s]/g, "")); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const hbWeekDate = (s) => { const m = String(s || "").trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/); if (!m) return null; const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[1] - 1, +m[2]); };
const hbIso = (d) => d instanceof Date && !isNaN(d) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";
const hbKey = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const HB_ROLES = ["Director", "SRC / RC", "Recruiter 1", "Recruiter 2", "Recruiter 3 (Project Lead)", "US Contractors", "PHP Recruiter 1", "PHP Recruiter 2", "PHP Recruiter 3", "Coordinator"];
function hbParseSchedule(wb, today = new Date()) {
  const pf = wb.worksheets.find((w) => /^pro\s*-?\s*forma\s*hours?$/i.test(w.name.trim())) || wb.worksheets.find((w) => /pro\s*-?\s*forma/i.test(w.name) && /hour/i.test(w.name));
  if (!pf) { const tabs = wb.worksheets.map((w) => w.name.trim()).filter(Boolean); return { error: `No “Pro Forma Hours” tab in this file. Tabs found: ${tabs.slice(0, 5).join(", ")}${tabs.length > 5 ? `, +${tabs.length - 5} more` : ""}. Please pick the Schedule Maker (.xlsm).` }; }
  const label = (r) => String(hbVal(pf.getRow(r).getCell(1)) ?? "").trim();
  const clients = []; const head = pf.getRow(1);
  for (let c = 2; c <= Math.min(pf.columnCount, 400); c++) { const n = String(hbVal(head.getCell(c)) ?? "").trim(); if (n) clients.push({ c, name: n }); }
  const weeks = []; let remStart = 0; const rows = {};
  for (let r = 1; r <= pf.rowCount; r++) {
    const l = label(r);
    if (hbWeekDate(l)) weeks.push({ r, label: l, d: hbWeekDate(l) });
    else if (/^remaining hours$/i.test(l)) remStart = r;
    else if (remStart && /^adjustment/i.test(l)) rows.adj = r;
    else if (remStart && /^total hours/i.test(l)) rows.used = r;
    else if (/^hours remaining$/i.test(l)) rows.left = r;
    else if (/^date hours are recorded/i.test(l)) rows.recorded = r;
    else if (/^date invoiced/i.test(l)) rows.invoiced = r;
    else if (/^months used/i.test(l)) rows.months = r;
    else if (/^paused/i.test(l)) rows.paused = r;
    else if (/^total hours/i.test(l) && !weeks.length && !rows.sold) rows.sold = r;
  }
  if (!rows.left || !clients.length) return { error: "Couldn't find the hours totals in the Pro Forma Hours tab." };
  const roleRows = (start) => { const out = {}; for (let r = start + 1; r < start + 12; r++) { const l = label(r); const role = HB_ROLES.find((x) => x.toLowerCase() === l.toLowerCase()); if (role) out[role] = r; } return out; };
  const soldRoles = roleRows(1), usedRoles = remStart ? roleRows(remStart) : {};
  const monday = new Date(today); monday.setHours(0, 0, 0, 0);
  const cur = weeks.filter((w) => w.d <= monday).pop() || weeks[0];
  const out = clients.map(({ c, name }) => {
    const v = (r) => r ? hbVal(pf.getRow(r).getCell(c)) : null;
    const dv = (r) => { const x = v(r); return x instanceof Date ? hbIso(x) : (x ? String(x) : ""); };
    return { name, key: hbKey(name), sold: hbNum(v(rows.sold)), used: hbNum(v(rows.used)), left: hbNum(v(rows.left)), adj: hbNum(v(rows.adj)),
      recorded: dv(rows.recorded), invoiced: dv(rows.invoiced), months: v(rows.months) != null ? String(v(rows.months)) : "",
      paused: v(rows.paused) != null && String(v(rows.paused)).trim() !== "" ? String(v(rows.paused)).slice(0, 120) : "",
      roles: HB_ROLES.map((role) => ({ role, sold: hbNum(v(soldRoles[role])), used: hbNum(v(usedRoles[role])) })).filter((x) => x.sold || x.used),
      weeks: weeks.map((w) => ({ w: hbIso(w.d), h: hbNum(hbVal(pf.getRow(w.r + 11).getCell(c))) })) };
  });
  const tab = cur && wb.getWorksheet(cur.label);
  if (tab) {
    const hdr = tab.getRow(1); const col = {}; for (let c = 1; c <= 34; c++) { const h = String(hbVal(hdr.getCell(c)) ?? "").trim(); if (h && !col[h]) col[h] = c; }
    for (let r = 2; r <= Math.min(tab.rowCount, 400); r++) {
      const row = tab.getRow(r); const n = String(hbVal(row.getCell(1)) ?? "").trim(); if (!n) continue;
      const cl = out.find((x) => x.name === n) || out.find((x) => x.key === hbKey(n)); if (!cl) continue;
      cl.billing = String(hbVal(row.getCell(col["Billing Status Frequency"] || 2)) ?? "").trim();
      cl.weeklyAvg = hbNum(hbVal(row.getCell(col["Weekly Average Hours"] || 4)));
      cl.thisWeek = hbNum(hbVal(row.getCell(col["Client Hours Scheduled"] || 25)));
      cl.active = String(hbVal(row.getCell(col["Active?"] || 27)) ?? "").trim().toUpperCase() === "Y";
      const team = []; for (let c = 5; c <= 23; c += 2) { const who = String(hbVal(row.getCell(c)) ?? "").trim(); const h = hbNum(hbVal(row.getCell(c + 1))); const role = String(hbVal(hdr.getCell(c)) ?? "").trim(); if (who && who !== "0") team.push({ role, who, h }); }
      cl.team = team;
    }
  }
  // Full team (Master List) so anyone can be scheduled, not only people already on a client.
  const team = []; const tn = wb.worksheets.find((w) => /team names/i.test(w.name));
  if (tn) for (let r = 2; r <= Math.min(tn.rowCount, 400); r++) { const n = String(hbVal(tn.getRow(r).getCell(1)) ?? "").trim(); if (!n) break; if (!team.includes(n)) team.push(n); }
  return { clients: out, week: cur ? hbIso(cur.d) : "", weekLabel: cur?.label || "", team };
}
function hbParseOps(wb) {
  const dated = wb.worksheets.map((w) => ({ w, d: hbWeekDate(w.name) })).filter((x) => x.d).sort((a, b) => b.d - a.d);
  const ws = dated[0]?.w; if (!ws) return { error: "No dated tabs (like 12.4.26) in this file. Is it the Operations Updates?" };
  const hdr = ws.getRow(1); const col = {};
  for (let c = 1; c <= Math.min(ws.columnCount, 80); c++) { const h = String(hbVal(hdr.getCell(c)) ?? "").trim().toLowerCase(); if (h && !(h in col)) col[h] = c; }
  const find = (re) => { const k = Object.keys(col).find((h) => re.test(h)); return k ? col[k] : 0; };
  const C = { start: find(/estimated start/), stop: find(/stop|pause/), billed: find(/how billed/), am: find(/account manager/), rec: find(/^recruiter/), notes: find(/notes|concern/), loc: find(/city|state/), roles: find(/names of roles/) };
  const rows = [];
  for (let r = 2; r <= Math.min(ws.rowCount, 600); r++) {
    const row = ws.getRow(r); const n = String(hbVal(row.getCell(1)) ?? "").trim(); if (!n) continue;
    const g = (c) => c ? hbVal(row.getCell(c)) : null;
    const t = (c) => { const x = g(c); return x == null ? "" : x instanceof Date ? hbIso(x) : String(x).trim(); };
    const stopRaw = g(C.stop);
    rows.push({ name: n, start: g(C.start) instanceof Date ? hbIso(g(C.start)) : "", stopDate: stopRaw instanceof Date ? hbIso(stopRaw) : "", stop: stopRaw instanceof Date ? "" : t(C.stop).slice(0, 120), billed: t(C.billed), am: t(C.am), rec: t(C.rec), notes: t(C.notes).slice(0, 400), loc: t(C.loc), roles: t(C.roles).slice(0, 160) });
  }
  return { rows, tab: ws.name };
}
// Match each Schedule Maker client to its Operations row by name words (greedy, best match first).
function hbMatch(clients, ops) {
  const cand = [];
  clients.forEach((cl, i) => { const a = hbTokens(cl.name); ops.forEach((o, j) => { const b = hbTokens(o.name); const ov = a.filter((w) => b.includes(w)).length; if (!ov) return; if (a[0] !== b[0] && ov < 2) return; cand.push({ i, j, s: ov * 2 + (a[0] === b[0] ? 1 : 0) - Math.abs(a.length - b.length) * 0.1 }); }); });
  cand.sort((x, y) => y.s - x.s); const usedC = new Set(), usedO = new Set();
  for (const c of cand) { if (usedC.has(c.i)) continue; const o = ops[c.j]; if (usedO.has(o.name) && ops.filter((x) => x.name === o.name).length < 2) continue; usedC.add(c.i); usedO.add(o.name); const cl = clients[c.i]; cl.ops = { name: o.name, start: o.start, stopDate: o.stopDate, stop: o.stop, billed: o.billed, am: o.am, rec: o.rec, notes: o.notes, loc: o.loc, roles: o.roles }; }
  return clients;
}

/* --- derived numbers --- */
function hbView(cl) {
  const m = HB.manual[cl.key] || {};
  const start = m.start || cl.ops?.start || "";
  const pace = cl.thisWeek > 0 ? cl.thisWeek : cl.weeklyAvg || 0;
  const weeksLeft = cl.left > 0 && pace > 0 ? cl.left / pace : null;
  const pre = start ? Math.round(cl.weeks.filter((w) => w.w && w.w < start).reduce((a, w) => a + w.h, 0) * 10) / 10 : 0;
  const minM = Number(m.minMonths) > 0 ? Number(m.minMonths) : 0;
  let until = ""; if (start && minM) { const d = new Date(start + "T12:00"); d.setMonth(d.getMonth() + minM); until = hbIso(d); }
  const daysToEnd = until ? Math.round((new Date(until + "T12:00") - new Date()) / 864e5) : null;
  const status = cl.paused ? "paused" : !cl.active ? "inactive" : cl.left < 0 ? "over" : weeksLeft != null && weeksLeft < 2 ? "low" : "ok";
  return { start, pace, weeksLeft, pre, minM, until, daysToEnd, status, notes: m.notes || "" };
}
const HB_ST = { over: ["Over hours", "red", 0], low: ["Running low", "amber", 1], ok: ["On track", "green", 2], paused: ["Paused", "gray", 3], inactive: ["Inactive", "gray", 4] };

/* --- page --- */
async function hbOpenPage() {
  if (!hbCanSee()) return;
  if (!HB.loaded && !HB.loading) {
    HB.loading = true; renderHours();
    try { const d = await state.store.getHoursBank(); HB.data = d?.main || null; HB.manual = d?.manual?.map || {}; HB.live = d?.live || {}; HB.loaded = true; }
    catch (e) { console.error(e); toast(e?.code === "permission-denied" ? "Blocked by the database rules. Publish the latest firestore.rules." : "Couldn't load the HRA Scheduler.", "#E2632B"); }
    HB.loading = false;
  }
  renderHours();
}
function renderHours() {
  const root = $("#hb-root"); if (!root) return;
  const D = HB.data;
  const head = `<header class="sd-head"><div><h1 class="hero-title">HRA Scheduler</h1><p class="hero-sub">Hours sold, used and left for every client, from the Schedule Maker.</p></div>
    ${D && !HB.imp ? `<div class="hb-headr"><span class="sd-upd">${svgI('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 14)}Week of ${esc(hbDay(D.week))} · ${D.source === "live" ? `synced ${esc(hbAgo(D.importedAt))}${D.fileModified ? ` · file edited ${esc(hbAgo(D.fileModified))}` : ""}` : `updated ${esc(hbDay((D.importedAt || "").slice(0, 10)))}`}</span><button type="button" class="btn btn-primary hb-syncbtn" data-hb-sync>${svgI('<path d="M20 11a8 8 0 0 0-14.7-4.4M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4M20 20v-4h-4"/>', 16)}<span class="btn-text">Sync now</span><span class="spinner" aria-hidden="true"></span></button><button type="button" class="btn btn-ghost" data-hb-import>${svgI('<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 18v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1"/>', 16)}Update from spreadsheets</button></div>` : ""}</header>`;
  if (HB.loading) { root.innerHTML = `<div class="sd hb">${head}<p class="sd-empty">Loading…</p></div>`; return; }
  if (HB.liveSetup) { root.innerHTML = `<div class="sd hb">${head}${hbLiveSetupHtml()}</div>`; return; }
  if (HB.imp || !D) { root.innerHTML = `<div class="sd hb">${head}${hbImportHtml()}</div>`; return; }
  const rows = D.clients.map((cl) => ({ cl, v: hbView(cl) }));
  const act = rows.filter((r) => r.cl.active);
  const k = { active: act.length, week: act.reduce((a, r) => a + (r.cl.thisWeek || 0), 0), over: act.filter((r) => r.v.status === "over").length, low: act.filter((r) => r.v.status === "low").length, ending: rows.filter((r) => r.v.daysToEnd != null && r.v.daysToEnd >= 0 && r.v.daysToEnd <= 30).length };
  const kpi = (n, l) => `<div class="sd-kpi hb-kpi"><b>${n}</b><span>${l}</span></div>`;
  root.innerHTML = `<div class="sd hb">${head}
    <section class="sd-kpis">${kpi(k.active, "Active clients", "active")}${kpi(hbH(k.week), "Hours scheduled this week", "active")}${kpi(k.over, "Over their hours", "over")}${kpi(k.low, "Under 2 weeks left", "low")}${kpi(k.ending, "Minimum term ends ≤ 30 days", "all")}</section>
    ${hbsHtml()}
  </div>`;
}
function hbImportHtml() {
  const im = HB.imp || {};
  const slot = (kind, title, sub, req) => { const s = im[kind] || {}; return `<label class="hb-drop${s.ok ? " is-ok" : ""}${s.error ? " is-err" : ""}">
      <input type="file" accept=".xlsx,.xlsm" data-hb-file="${kind}" hidden />
      <span class="hb-drop-ico">${s.reading ? `<span class="spinner" style="display:inline-block"></span>` : svgI(s.ok ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', 20)}</span>
      <span class="hb-drop-t"><b>${title}${req ? "" : ` <em>optional</em>`}</b><small>${esc(s.reading ? "Reading…" : s.error || s.name || sub)}</small></span>
      <span class="hb-drop-btn">${s.ok ? "Change" : "Choose file"}</span></label>`; };
  const s = im.sched?.ok ? im.sched.parsed : null;
  const matched = s ? s.clients.filter((c) => c.ops).length : 0;
  return `<section class="sd-card hb-import">
    <h3>${HB.data ? "Update from spreadsheets" : "Bring in the Schedule Maker"}</h3>
    <div class="hb-livecta"><span>${svgI('<path d="M20 11a8 8 0 0 0-14.7-4.4M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4M20 20v-4h-4"/>', 16)}<b>Read it straight from Jaqueline's live Excel</b> · one click, read only</span><span class="hb-livecta-b">${HB.live?.clientId ? `<button type="button" class="pf-link" data-hb-livesetup>Settings</button>` : ""}<button type="button" class="btn btn-primary" data-hb-sync><span class="btn-text">Sync from the live file</span><span class="spinner" aria-hidden="true"></span></button></span></div>
    <p class="sd-cap">Or pick the files from your computer. Only the numbers are saved, privately in the dashboard's database (never on GitHub).</p>
    <div class="hb-drops">${slot("sched", "Schedule Maker", "The .xlsm with the “Pro Forma Hours” tab", true)}${slot("ops", "Operations Updates", "Adds start dates, how each client is billed and notes", false)}</div>
    ${s ? `<div class="hb-prev"><div><b>${s.clients.length}</b><span>clients</span></div><div><b>${s.clients.filter((c) => c.active).length}</b><span>active</span></div><div><b>${esc(s.weekLabel)}</b><span>current week</span></div><div><b>${im.ops?.ok ? matched : "—"}</b><span>matched with Operations</span></div></div>` : ""}
    <div class="hb-imp-act">${HB.data ? `<button type="button" class="btn btn-ghost" data-hb-cancel>Cancel</button>` : ""}<button type="button" class="btn btn-primary" data-hb-save${s ? "" : " disabled"}><span class="btn-text">Save to the hours bank</span><span class="spinner" aria-hidden="true"></span></button></div>
  </section>`;
}
async function hbPick(kind, file) {
  HB.imp = HB.imp || {}; HB.imp[kind] = { name: file.name, reading: true }; renderHours();
  try {
    const ExcelJS = await loadExcel(); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const parsed = kind === "sched" ? hbParseSchedule(wb) : hbParseOps(wb);
    HB.imp[kind] = parsed.error ? { name: file.name, error: parsed.error } : { name: file.name, ok: true, parsed };
  } catch (e) { console.error(e); HB.imp[kind] = { name: file.name, error: "Couldn't read that file. Is it the right spreadsheet?" }; }
  if (HB.imp.sched?.ok && HB.imp.ops?.ok) { HB.imp.sched.parsed.clients.forEach((c) => delete c.ops); hbMatch(HB.imp.sched.parsed.clients, HB.imp.ops.parsed.rows); }
  renderHours();
}
async function hbSave(btn) {
  const s = HB.imp?.sched?.parsed; if (!s) return;
  btn.classList.add("is-loading"); btn.disabled = true;
  if (!HB.imp.ops?.ok && HB.data) { for (const c of s.clients) { const old = HB.data.clients.find((x) => x.key === c.key); if (old?.ops) c.ops = old.ops; } }   // keep earlier Operations dates if only the Schedule Maker was updated
  const main = { clients: s.clients, team: s.team || [], week: s.week, weekLabel: s.weekLabel, schedFile: HB.imp.sched.name, opsFile: HB.imp.ops?.name || HB.data?.opsFile || "", opsTab: HB.imp.ops?.parsed?.tab || HB.data?.opsTab || "", importedAt: new Date().toISOString(), importedBy: state.user?.email || "" };
  try { await state.store.saveHoursBank({ main }); HB.data = main; HB.imp = null; HBS.week = ""; renderHours(); toast(`HRA Scheduler updated: ${s.clients.filter((c) => c.active).length} active clients`, "var(--s-done)"); }
  catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}

/* --- Live sync: reads Jaqueline's Schedule Maker straight from SharePoint/OneDrive, READ ONLY.
   Uses the person's own Microsoft sign-in (their access to the file), so no admin secret is stored anywhere.
   Setup once: an app registration (client ID + tenant ID, both public IDs) and the file's share link, saved in hours_bank/live. --- */
const hbAgo = (iso) => { if (!iso) return "—"; const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); if (m < 1) return "just now"; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`; return hbDay(iso.slice(0, 10)); };
const HB_MS_REDIRECT = () => location.origin + location.pathname.replace(/[^/]*$/, "") + "ms-redirect.html";
let hbMsal = null;
async function hbMsToken(cfg) {
  if (!window.msal) await new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/@azure/msal-browser@3.28.1/lib/msal-browser.min.js"; sc.onload = res; sc.onerror = () => rej(new Error("The Microsoft sign-in library didn't load. Check your connection.")); document.head.appendChild(sc); });
  if (!hbMsal || hbMsal.__id !== cfg.clientId) { hbMsal = new msal.PublicClientApplication({ auth: { clientId: cfg.clientId, authority: `https://login.microsoftonline.com/${cfg.tenantId}`, redirectUri: HB_MS_REDIRECT() }, cache: { cacheLocation: "localStorage" } }); await hbMsal.initialize(); hbMsal.__id = cfg.clientId; }
  const scopes = ["Files.Read.All"]; const hint = state.user?.email || "";
  const acct = hbMsal.getAllAccounts().find((a) => a.username?.toLowerCase() === hint.toLowerCase()) || hbMsal.getAllAccounts()[0];
  if (acct) { try { return (await hbMsal.acquireTokenSilent({ scopes, account: acct })).accessToken; } catch {} }
  return (await hbMsal.acquireTokenPopup({ scopes, loginHint: hint || undefined })).accessToken;
}
function hbMsError(e) {
  const t = String(e?.errorMessage || e?.message || e || "");
  if (/AADSTS65001|consent|AADSTS90094|admin approval|AADSTS900941/i.test(t)) return "Microsoft says this needs an admin's approval in your company. Ask your Microsoft 365 admin to approve the app, or we use the admin setup instead.";
  if (/AADSTS50011/.test(t)) return "The sign-in address isn't registered. In Entra → the app → Authentication, add the address shown in the setup as a Single-page application redirect.";
  if (/AADSTS700016|AADSTS90002/.test(t)) return "Microsoft doesn't recognize that client or tenant ID. Copy both again from the app's Overview page.";
  if (/user_cancelled|popup_window_error|BrowserAuthError: popup/i.test(t)) return "The Microsoft sign-in window was closed or blocked. Allow pop-ups for the dashboard and try again.";
  return t.slice(0, 200) || "Couldn't reach Microsoft.";
}
async function hbLiveSync(btn) {
  const cfg = HB.live || {};
  if (!cfg.clientId || !cfg.tenantId || !cfg.link) { HB.liveSetup = true; renderHours(); return; }
  btn?.classList.add("is-loading"); if (btn) btn.disabled = true;
  try {
    const token = await hbMsToken(cfg);
    const share = "u!" + btoa(unescape(encodeURIComponent(cfg.link.trim()))).replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-");
    const r = await fetch(`https://graph.microsoft.com/v1.0/shares/${share}/driveItem`, { headers: { Authorization: "Bearer " + token } });
    if (r.status === 403 || r.status === 401) throw new Error("Your Microsoft account can't open that file. Check that you have access to it.");
    if (r.status === 404) throw new Error("The file wasn't found. Check the link in the sync setup.");
    if (!r.ok) throw new Error(`Microsoft answered ${r.status}.`);
    const item = await r.json(); const url = item["@microsoft.graph.downloadUrl"];
    const bin = url ? await fetch(url) : await fetch(`https://graph.microsoft.com/v1.0/shares/${share}/driveItem/content`, { headers: { Authorization: "Bearer " + token } });
    if (!bin.ok) throw new Error("Couldn't download the file (it may block downloads for your account).");
    const ExcelJS = await loadExcel(); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await bin.arrayBuffer());
    const parsed = hbParseSchedule(wb); if (parsed.error) throw new Error(parsed.error);
    if (HB.data) for (const c of parsed.clients) { const old = HB.data.clients.find((x) => x.key === c.key); if (old?.ops) c.ops = old.ops; }   // keep the Operations details
    const main = { clients: parsed.clients, team: parsed.team || [], week: parsed.week, weekLabel: parsed.weekLabel, schedFile: item.name || "Schedule Maker", source: "live", fileModified: item.lastModifiedDateTime || "", fileModifiedBy: item.lastModifiedBy?.user?.displayName || "", opsFile: HB.data?.opsFile || "", opsTab: HB.data?.opsTab || "", importedAt: new Date().toISOString(), importedBy: state.user?.email || "" };
    await state.store.saveHoursBank({ main, live: { lastSync: main.importedAt, lastBy: state.user?.name || "", fileName: item.name || "" } });
    HB.data = main; HB.imp = null; HBS.week = ""; HBS.pto = null; renderHours();
    toast(`Synced from ${item.name || "the live file"}: ${parsed.clients.filter((c) => c.active).length} active clients`, "var(--s-done)");
  } catch (e) { console.error(e); btn?.classList.remove("is-loading"); if (btn) btn.disabled = false; toast(hbMsError(e), "#E2632B"); }
}
function hbLiveSetupHtml() {
  const L = HB.live || {}; const red = HB_MS_REDIRECT();
  return `<section class="sd-card hb-import hb-live"><h3>Connect the live Schedule Maker (read only)</h3>
    <p class="sd-cap">One-time setup. The dashboard signs in with <b>your</b> Microsoft account and only reads the file. No password or secret is saved.</p>
    <ol class="hb-live-steps">
      <li>Open <b>portal.azure.com → Microsoft Entra ID → App registrations → New registration</b>. Name it “HRA Dashboard – read only”, choose <b>this organization only</b>.</li>
      <li>Redirect URI: platform <b>Single-page application</b>, address: <span class="hb-copy"><code>${esc(red)}</code><button type="button" class="btn btn-ghost btn-mini" data-hb-copy="${esc(red)}">Copy</button></span></li>
      <li><b>API permissions → Add → Microsoft Graph → Delegated → Files.Read.All</b>. No admin consent needed in most companies; you approve it yourself the first time.</li>
      <li>From the app's <b>Overview</b>, copy the two IDs below. Paste the share link of the Schedule Maker.</li>
    </ol>
    <div class="pf-grid pf-grid-3"><label class="pf-f"><span>Application (client) ID</span><input class="pf-in" id="hb-l-client" value="${esc(L.clientId || "")}" placeholder="00000000-0000-0000-0000-000000000000" autocomplete="off" /></label>
      <label class="pf-f"><span>Directory (tenant) ID</span><input class="pf-in" id="hb-l-tenant" value="${esc(L.tenantId || "")}" placeholder="00000000-0000-0000-0000-000000000000" autocomplete="off" /></label>
      <label class="pf-f"><span>Schedule Maker link</span><input class="pf-in" id="hb-l-link" value="${esc(L.link || "")}" placeholder="https://…sharepoint.com/:x:/…" autocomplete="off" /></label></div>
    <div class="hb-imp-act"><button type="button" class="btn btn-ghost" data-hb-livecancel>Cancel</button><button type="button" class="btn btn-primary" data-hb-livesave><span class="btn-text">Save and sync</span><span class="spinner" aria-hidden="true"></span></button></div>
  </section>`;
}
async function hbLiveSave(btn) {
  const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const live = { clientId: $("#hb-l-client").value.trim(), tenantId: $("#hb-l-tenant").value.trim(), link: $("#hb-l-link").value.trim() };
  if (!guid.test(live.clientId) || !guid.test(live.tenantId)) { toast("Paste both IDs. Each looks like 00000000-0000-0000-0000-000000000000.", "#E2632B"); return; }
  if (!/^https:\/\/[^/]+\.sharepoint\.com\//i.test(live.link)) { toast("Paste the SharePoint/OneDrive link of the Schedule Maker.", "#E2632B"); return; }
  btn.classList.add("is-loading"); btn.disabled = true;
  try { await state.store.saveHoursBank({ live }); HB.live = { ...(HB.live || {}), ...live }; HB.liveSetup = false; renderHours(); hbLiveSync($("[data-hb-sync]")); }
  catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast("Couldn't save the setup.", "#E2632B"); }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#hb-root")) return;
  const sy = t.closest("[data-hb-sync]"); if (sy) { if (e.altKey) { HB.liveSetup = true; renderHours(); return; } hbLiveSync(sy); return; }   // Alt+click opens the setup again
  if (t.closest("[data-hb-livesetup]")) { HB.liveSetup = true; HB.imp = null; renderHours(); return; }
  if (t.closest("[data-hb-livecancel]")) { HB.liveSetup = false; renderHours(); return; }
  const ls = t.closest("[data-hb-livesave]"); if (ls) { hbLiveSave(ls); return; }
  const cp = t.closest("[data-hb-copy]"); if (cp) { navigator.clipboard?.writeText(cp.dataset.hbCopy).then(() => toast("Copied", "var(--s-done)")).catch(() => {}); return; }
});

/* --- client card --- */
function hbCard(key) {
  const cl = HB.data?.clients.find((c) => c.key === key); if (!cl) return;
  const v = hbView(cl); const st = HB_ST[v.status];
  const pct = cl.sold > 0 ? Math.max(0, Math.min(100, (cl.used / cl.sold) * 100)) : 0;
  const wk = cl.weeks.filter((w) => w.w); const curI = Math.max(0, wk.findIndex((w) => w.w === HB.data.week));
  const span = wk.slice(Math.max(0, curI - 11), curI + 5); const mx = Math.max(1, ...span.map((w) => w.h));
  const m = HB.manual[key] || {};
  let layer = $(".hb-layer"); const fresh = !layer;
  if (fresh) { layer = document.createElement("div"); layer.className = "sd-layer hb-layer"; document.body.appendChild(layer); document.addEventListener("keydown", hbKeyEsc, true); }
  layer.innerHTML = `<div class="hist-card sd-cardpop hb-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="hb-title" data-hb-card="${esc(key)}">
    <div class="hcard-top"><div class="hcard-id"><span class="hcard-av">${esc(initials(cl.name))}</span><div><h3 id="hb-title">${esc(cl.name)}</h3><p>${esc([cl.billing, cl.ops?.loc].filter(Boolean).join(" · ") || "Client")}</p></div></div>
      <div class="hcard-nav"><button type="button" class="hcard-btn" data-hb-close aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button></div></div>
    <div class="hcard-tags">${sdChip(st[0], st[1])}${cl.paused ? sdChip("Paused: hours banked", "gray") : ""}</div>
    <div class="hb-big"><div><span>Sold</span><b>${hbH(cl.sold)}</b></div><div><span>Used</span><b>${hbH(cl.used)}</b></div><div class="${cl.left < 0 ? "is-neg" : ""}"><span>Left</span><b>${hbH(cl.left)}</b></div><div><span>Weeks left</span><b>${v.weeksLeft != null ? v.weeksLeft.toFixed(1) : cl.left < 0 ? "0" : "—"}</b></div></div>
    <div class="hb-bar hb-bar-lg"><i style="width:${pct}%" class="${cl.left < 0 ? "is-over" : v.status === "low" ? "is-low" : ""}"></i></div>
    <p class="hb-note">Used = hours scheduled through ${esc(hbDay(cl.recorded, true) || "—")}${cl.invoiced ? ` · invoiced through ${esc(hbDay(cl.invoiced, true))}` : ""}${cl.adj ? ` · includes a ${hbH(cl.adj)} h adjustment` : ""}.</p>
    ${v.pre > 0 ? `<p class="sd-warn hb-pre">${svgI('<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.5v.01"/>', 16)}${hbH(v.pre)} hours were scheduled before the start date (${esc(hbDay(v.start, true))}). They count against the hours sold.</p>` : ""}
    ${span.length ? `<div class="hb-chart"><h4>Hours per week</h4><div class="hb-bars">${span.map((w) => `<div class="hb-wk${w.w === HB.data.week ? " is-cur" : w.w > HB.data.week ? " is-next" : ""}" title="${esc(hbDay(w.w, true))}: ${hbH(w.h)} h"><span style="height:${w.h ? Math.max(4, (w.h / mx) * 100) : 0}%"></span><small>${esc(hbDay(w.w).replace(/ \d{4}$/, ""))}</small></div>`).join("")}</div></div>` : ""}
    ${cl.roles.length ? `<div class="sd-mini"><h4>By role</h4><table class="hb-roles"><thead><tr><th>Role</th><th>Sold</th><th>Used</th><th>Left</th></tr></thead><tbody>${cl.roles.map((r) => `<tr><td>${esc(r.role)}</td><td>${hbH(r.sold)}</td><td>${hbH(r.used)}</td><td class="${r.sold - r.used < 0 ? "is-neg" : ""}">${hbH(r.sold - r.used)}</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${(cl.team || []).length ? `<div class="sd-mini"><h4>Team this week</h4><div class="hb-team">${cl.team.map((t) => `<span><b>${esc(t.who)}</b><small>${esc(t.role)} · ${hbH(t.h)} h</small></span>`).join("")}</div></div>` : ""}
    <div class="sd-mini"><h4>Contract</h4>
      <dl class="hcard-grid">
        <div><dt>Start</dt><dd>${esc(hbDay(v.start, true)) || "—"}${m.start ? ` <small class="sd-muted">(set here)</small>` : cl.ops?.start ? ` <small class="sd-muted">(Operations)</small>` : ""}</dd></div>
        <div><dt>How billed</dt><dd>${esc(cl.ops?.billed || cl.billing || "—")}</dd></div>
        <div><dt>Minimum term ends</dt><dd>${v.until ? `${esc(hbDay(v.until, true))}${v.daysToEnd != null ? ` <small class="sd-muted">(${v.daysToEnd < 0 ? "passed, month to month" : `in ${v.daysToEnd} days`})</small>` : ""}` : "Add the minimum months below"}</dd></div>
        <div><dt>Estimated stop / pause</dt><dd>${esc(hbDay(cl.ops?.stopDate, true) || cl.ops?.stop || "—")}</dd></div>
      </dl>
      ${cl.ops?.notes ? `<p class="hb-opsnote"><b>Operations notes:</b> ${esc(cl.ops.notes)}</p>` : ""}
    </div>
    <div class="hb-man">
      <label><span>Start date</span><input type="date" id="hb-m-start" value="${esc(m.start || cl.ops?.start || "")}" /></label>
      <label><span>Minimum months</span><input type="number" min="0" max="60" id="hb-m-min" value="${esc(m.minMonths || "")}" placeholder="e.g. 3" /></label>
      <label class="hb-man-notes"><span>My notes</span><textarea id="hb-m-notes" rows="2" maxlength="600" placeholder="Anything to remember about this client's hours">${esc(m.notes || "")}</textarea></label>
      <div class="hb-man-act"><button type="button" class="btn btn-primary" data-hb-mansave><span class="btn-text">Save</span><span class="spinner" aria-hidden="true"></span></button></div>
    </div>
  </div>`;
  if (fresh) requestAnimationFrame(() => layer.classList.add("is-open"));
  layer.firstElementChild.focus({ preventScroll: true });
}
function hbClose() { const l = $(".hb-layer"); if (!l) return; document.removeEventListener("keydown", hbKeyEsc, true); l.classList.remove("is-open"); setTimeout(() => l.remove(), reduceMotion ? 0 : 220); }
function hbKeyEsc(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); hbClose(); } }
async function hbManSave(btn) {
  const key = btn.closest("[data-hb-card]")?.dataset.hbCard; if (!key) return;
  const cl = HB.data.clients.find((c) => c.key === key);
  const start = $("#hb-m-start").value, minMonths = $("#hb-m-min").value, notes = $("#hb-m-notes").value.trim();
  const entry = { start: start && start !== cl?.ops?.start ? start : "", minMonths: minMonths ? String(Math.max(0, Math.min(60, Math.round(Number(minMonths))))) : "", notes };
  btn.classList.add("is-loading"); btn.disabled = true;
  const map = { ...HB.manual, [key]: entry };
  try { await state.store.saveHoursBank({ manual: { map, updatedAt: new Date().toISOString() } }); HB.manual = map; renderHours(); hbCard(key); toast("Saved", "var(--s-done)"); }
  catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  if (t.classList.contains("hb-layer")) { hbClose(); return; }
  if (!t.closest("#hb-root, .hb-layer")) return;
  if (t.closest("[data-hb-close]")) { hbClose(); return; }
  if (t.closest("[data-hb-mansave]")) { hbManSave(t.closest("[data-hb-mansave]")); return; }
  const op = t.closest("[data-hb-open]"); if (op) { hbCard(op.dataset.hbOpen); return; }
  const sec = t.closest("[data-hb-sec]"); if (sec) { const k = sec.dataset.hbSec; HB.open[k] = !HB.open[k]; try { localStorage.setItem("hra_hb_open", JSON.stringify(HB.open)); } catch {} const el = sec.closest(".hb-sec"); el.classList.toggle("is-open", HB.open[k]); sec.setAttribute("aria-expanded", String(HB.open[k])); return; }
  const f = t.closest("[data-hb-f]"); if (f) { HB.f = f.dataset.hbF; if (f.classList.contains("sd-kpi")) { HB.open.clients = true; try { localStorage.setItem("hra_hb_open", JSON.stringify(HB.open)); } catch {} } renderHours(); return; }
  if (t.closest("[data-hb-import]")) { HB.imp = {}; renderHours(); return; }
  if (t.closest("[data-hb-cancel]")) { HB.imp = null; renderHours(); return; }
  if (t.closest("[data-hb-save]")) { hbSave(t.closest("[data-hb-save]")); return; }
});
document.addEventListener("change", (e) => { const el = e.target; if (el instanceof Element && el.matches("#hb-root [data-hb-file]") && el.files?.[0]) hbPick(el.dataset.hbFile, el.files[0]); });
document.addEventListener("input", (e) => { if (e.target.id !== "hb-q") return; const pos = e.target.selectionStart; HB.q = e.target.value; renderHours(); const i = $("#hb-q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} } });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("#hb-root tr[data-hb-open]")) { e.preventDefault(); hbCard(e.target.dataset.hbOpen); } });

/* ---------- Scheduler (demo) + PTO checker (demo) ----------
   Plans a week per client from the real team and hours left. Saved only in this browser (never written to the
   Schedule Maker). PTO is read-only: example PTO for now; later approved PTO from QuickBooks / the PEO.
   As hours are typed, each person's PTO and remaining capacity show right on their box. */
const HBS = { week: "", plan: null, pto: null, addFor: "", addClient: false, newClient: false, openC: new Set(), openP: new Set(), asg: null, hl: "", view: (() => { try { return localStorage.getItem("hra_hb_view") === "people" ? "people" : "clients"; } catch { return "clients"; } })() };
const HBS_KEY = "hra_hb_sched_v2";
const HBS_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const hbsAdd = (iso, days) => { const d = new Date(iso + "T12:00"); d.setDate(d.getDate() + days); return hbIso(d); };
function hbsLoad() {
  if (!HBS.week) HBS.week = hbsAdd(HB.data.week, 7);
  if (!HBS.plan) { let s = {}; try { s = JSON.parse(localStorage.getItem(HBS_KEY) || "{}"); } catch {} HBS.plan = s.plan || {}; }
  if (!HBS.pto) HBS.pto = hbsSamplePto();
}
function hbsSave() { try { localStorage.setItem(HBS_KEY, JSON.stringify({ plan: HBS.plan })); } catch {} }
const hbsActive = () => HB.data.clients.filter((c) => c.active && !c.paused);
function hbsPeople() {
  const m = new Map();
  for (const c of HB.data.clients.filter((x) => x.active)) for (const t of c.team || []) { if (/director/i.test(t.role) && !t.h) continue; m.set(t.who, (m.get(t.who) || 0) + (t.h || 0)); }
  for (const who of HB.data.team || []) if (!m.has(who)) m.set(who, 0);
  return [...m.entries()].map(([who, h]) => ({ who, h })).sort((a, b) => a.who.localeCompare(b.who));
}
// Example PTO (clearly labeled) chosen so next week shows one conflict and one PTO that still fits.
function hbsSamplePto() {
  const ppl = hbsPeople(); if (!ppl.length) return [];
  const busy = ppl.slice().sort((a, b) => b.h - a.h), light = ppl.filter((p) => p.h > 0 && p.h <= 25).sort((a, b) => b.h - a.h);
  const w1 = hbsAdd(HB.data.week, 7), xmas = "2026-12-21", ny = "2026-12-28";
  const pick = (arr, i) => arr[i % Math.max(1, arr.length)]?.who;
  const list = [
    { who: pick(busy, 0), from: hbsAdd(w1, 0), to: hbsAdd(w1, 1), type: "Vacation" },             // busy person, 2 days → conflict
    { who: pick(light, 0) || pick(busy, 3), from: hbsAdd(w1, 4), to: hbsAdd(w1, 4), type: "Sick day" },   // light person, 1 day → still fits
    { who: pick(busy, 1), from: xmas, to: hbsAdd(xmas, 4), type: "Vacation" },
    { who: pick(busy, 2), from: hbsAdd(xmas, 3), to: hbsAdd(xmas, 4), type: "Holiday PTO" },
    { who: pick(light, 1) || pick(busy, 4), from: hbsAdd(ny, 0), to: hbsAdd(ny, 1), type: "Vacation" },
    { who: pick(busy, 4), from: hbsAdd(w1, 21), to: hbsAdd(w1, 23), type: "Vacation" }
  ];
  return list.filter((p, i, a) => p.who && a.findIndex((q) => q.who === p.who && q.from === p.from) === i).map((p, i) => ({ id: "s" + i, hpd: 8, ...p }));
}
function hbsPtoFor(who, wk) {
  const days = [];
  for (const p of HBS.pto) { if (p.who !== who) continue; for (let i = 0; i < 5; i++) { const d = hbsAdd(wk, i); if (d >= p.from && d <= p.to && !days.some((x) => x.i === i)) days.push({ i, d, h: Number(p.hpd) || 8, type: p.type }); } }
  days.sort((a, b) => a.i - b.i);
  return { h: Math.min(40, days.reduce((a, x) => a + x.h, 0)), days };
}
const hbsDaysTxt = (days) => { if (!days.length) return ""; const idx = days.map((x) => x.i); const run = idx.every((v, k) => k === 0 || v === idx[k - 1] + 1); return run && idx.length > 1 ? `${HBS_DAYS[idx[0]]}–${HBS_DAYS[idx[idx.length - 1]]}` : idx.map((i) => HBS_DAYS[i]).join(", "); };
function hbsWeekPlan(wk) {
  if (!HBS.plan[wk]) { const p = {}; for (const c of hbsActive()) { p[c.key] = {}; for (const t of c.team || []) if (t.h) p[c.key][t.who] = t.h; } HBS.plan[wk] = p; }
  return HBS.plan[wk];
}
const hbsSum = (o) => Object.values(o || {}).reduce((a, h) => a + (Number(h) || 0), 0);
function hbsClientAfter(cl, wk, planned) {
  const sheetWeek = cl.weeks.find((w) => w.w === wk)?.h || 0;
  const counted = cl.recorded && wk <= cl.recorded;
  return Math.round((cl.left + (counted ? sheetWeek : 0) - planned) * 10) / 10;
}
// Everyone's week: planned hours (all clients), PTO, what they can work, and what's left.
function hbsCapacity(wk) {
  const plan = hbsWeekPlan(wk); const out = new Map();
  for (const p of hbsPeople()) out.set(p.who, { who: p.who, sched: 0, by: [] });
  for (const [ck, ppl] of Object.entries(plan)) for (const [who, h] of Object.entries(ppl)) { if (!out.has(who)) out.set(who, { who, sched: 0, by: [] }); const r = out.get(who); r.sched += Number(h) || 0; r.by.push({ ck, h: Number(h) || 0 }); }
  const m = new Map();
  for (const r of out.values()) { const pto = hbsPtoFor(r.who, wk); const can = Math.max(0, 40 - pto.h); m.set(r.who, { ...r, pto: pto.h, days: pto.days, can, free: Math.round((can - r.sched) * 10) / 10 }); }
  return m;
}
const hbsClientName = (ck) => ck.startsWith("new:") ? ck.slice(4) : (HB.data.clients.find((c) => c.key === ck)?.name || ck);
function hbsRerender() { const el = $("#hb-sched"); if (!el) return; const y = window.scrollY; el.outerHTML = hbsHtml(); window.scrollTo(0, y); }
/* --- client view: one row per client; the bar is that client's hours left --- */
const HBS_SHADES = ["#0A1E3F", "#2B4A7A", "#4F6E9E", "#7C95BC", "#A7B9D4"];
const hbsFirst = (who) => String(who || "").replace(/["“”]/g, "").trim().split(/\s+/)[0] || who;
function hbsClientRows(wk) {
  const plan = hbsWeekPlan(wk), cap = hbsCapacity(wk);
  const keys = [...hbsActive().map((c) => c.key), ...Object.keys(plan).filter((k) => k.startsWith("new:"))];
  return keys.map((ck) => {
    const cl = ck.startsWith("new:") ? null : HB.data.clients.find((c) => c.key === ck);
    const ppl = Object.entries(plan[ck] || {}).map(([who, h]) => { const c = cap.get(who) || { sched: 0, can: 40, pto: 0, days: [] }; return { who, h: Number(h) || 0, cap: c, over: c.sched > c.can }; });
    const planned = ppl.reduce((a, p) => a + p.h, 0);
    const before = cl ? hbsClientAfter(cl, wk, 0) : null, after = cl ? hbsClientAfter(cl, wk, planned) : null;
    const clash = ppl.filter((p) => p.over && p.h > 0), withPto = ppl.filter((p) => p.cap.pto > 0 && p.h > 0);
    const st = cl && after < 0 ? "bad" : clash.length ? "warn" : cl && planned > 0 && after < planned * 2 ? "low" : withPto.length ? "pto" : planned > 0 || !cl ? "ok" : "none";
    return { ck, cl, name: hbsClientName(ck), ppl, planned, before, after, clash, st };
  }).sort((a, b) => ({ bad: 0, warn: 1, low: 2, pto: 3, ok: 4, none: 5 }[a.st] - { bad: 0, warn: 1, low: 2, pto: 3, ok: 4, none: 5 }[b.st]) || a.name.localeCompare(b.name));
}
// Bar = the client's hours left before this week. Each person's planned hours fill from the left; past zero turns red.
function hbsClientBar(r) {
  if (!r.cl) return `<div class="hbs-bar40 is-new" data-hbs-cbar="${esc(r.ck)}" title="New client: no hours bank yet"><i style="width:100%;background:repeating-linear-gradient(135deg,#DCE6F5 0 3px,#EEF3FA 3px 6px)"></i></div>`;
  const base = Math.max(r.before, r.planned, 1), w = (h) => `${Math.max(0, Math.min(100, (h / base) * 100))}%`;
  const over = r.before <= 0 ? r.planned : Math.max(0, r.planned - r.before);
  return `<div class="hbs-bar40" data-hbs-cbar="${esc(r.ck)}" title="${hbH(r.before)} h left · ${hbH(r.planned)} h planned · ${hbH(r.after)} h left after">
    ${r.ppl.filter((p) => p.h > 0).map((p, i) => `<i style="width:${w(p.h)};background:${HBS_SHADES[i % HBS_SHADES.length]}" title="${esc(p.who)}: ${hbH(p.h)} h"></i>`).join("")}
    ${over ? `<b class="is-over" style="left:auto;right:0;width:${w(over)}"></b>` : ""}
  </div>`;
}
function hbsCStatusHtml(r) {
  const ok = svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 13), x = svgI('<path d="M6 6l12 12M18 6L6 18"/>', 13), warn = svgI('<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.5v.01"/>', 13);
  if (r.st === "bad") return `<span class="hbs-st is-bad">${x}Over by ${hbH(-r.after)} h</span>`;
  if (r.st === "warn") return `<span class="hbs-st is-warn">${warn}Check ${esc(hbsFirst(r.clash[0].who))}${r.clash.length > 1 ? ` +${r.clash.length - 1}` : ""}</span>`;
  if (r.st === "low") return `<span class="hbs-st is-low">${warn}Running low</span>`;
  if (r.st === "pto") return `<span class="hbs-st is-pto">${ok}Fits with PTO</span>`;
  if (r.st === "none") return `<span class="hbs-st is-none">No one yet</span>`;
  return `<span class="hbs-st is-ok">${ok}Fits</span>`;
}
function hbsPersonTag(p) {
  if (p.over) return `<small class="hbs-ptag is-bad">${p.cap.pto ? `Off ${esc(hbsDaysTxt(p.cap.days))} · ` : ""}${hbH(p.cap.sched)} of ${hbH(p.cap.can)} h this week</small>`;
  if (p.cap.pto) return `<small class="hbs-ptag is-pto">Off ${esc(hbsDaysTxt(p.cap.days))} · ${esc(p.cap.days[0].type)}</small>`;
  return `<small class="hbs-ptag">${hbH(Math.max(0, p.cap.free))} h free this week</small>`;
}
function hbsBannerHtml(rows) {
  const bad = rows.filter((r) => r.st === "bad").length, warn = rows.filter((r) => r.st === "warn").length;
  if (!bad && !warn) return `<div class="hbs-banner is-ok">${svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18)}<span><b>Every client fits this week.</b> Hours left and PTO are already taken into account.</span></div>`;
  const parts = [bad ? `${bad} ${bad === 1 ? "client goes" : "clients go"} over ${bad === 1 ? "its" : "their"} hours` : "", warn ? `${warn} ${warn === 1 ? "client has" : "clients have"} someone who doesn't fit (PTO or over 40 h)` : ""].filter(Boolean);
  return `<div class="hbs-banner is-bad">${svgI('<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.5v.01"/>', 18)}<span><b>${parts.join(" · ")}.</b> They're at the top.</span></div>`;
}
function hbsPeopleHtml(wk) {
  const cap = [...hbsCapacity(wk).values()].filter((c) => c.sched > c.can).sort((a, b) => (b.sched - b.can) - (a.sched - a.can));
  return cap.length ? `<h4>People who don't fit this week</h4><div class="hbs-overl">${cap.map((c) => `<span class="hbs-overi"><b>${esc(c.who)}</b><span>${hbH(c.sched)} of ${hbH(c.can)} h${c.pto ? ` · off ${esc(hbsDaysTxt(c.days))}` : ""} · move ${hbH(c.sched - c.can)} h</span></span>`).join("")}</div>`
    : `<h4>People</h4><p class="hbs-allgood">Everyone fits in their week with this plan, PTO included.</p>`;
}
const hbsInit = (who) => String(who || "").replace(/["“”]/g, "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
function hbsChipsHtml(r) { const on = r.ppl.filter((p) => p.h > 0); return on.length ? `<span class="hbs-chips">${on.slice(0, 5).map((p, i) => `<span class="hbs-chip${p.over ? " is-bad" : p.cap.pto ? " is-pto" : ""}" style="background:${HBS_SHADES[i % HBS_SHADES.length]}" title="${esc(p.who)}: ${hbH(p.h)} h">${esc(hbsInit(p.who))}</span>`).join("")}${on.length > 5 ? `<span class="hbs-chip is-more">+${on.length - 5}</span>` : ""}</span><span class="hbs-chipt">${on.length} ${on.length === 1 ? "person" : "people"}${r.clash.length ? ` · <em>${r.clash.length} doesn't fit</em>` : ""}</span>` : `<span class="hbs-chipt is-none">No one assigned yet</span>`; }
/* --- Team panel (right side of the Clients view): everyone's week at a glance while scheduling --- */
function hbsTeamHtml(wk, pop) {
  const cap = [...hbsCapacity(wk).values()].sort((a, b) => (Number(b.sched > b.can) - Number(a.sched > a.can)) || a.who.localeCompare(b.who));
  const over = cap.filter((c) => c.sched > c.can).length, free = cap.reduce((a, c) => a + Math.max(0, c.free), 0);
  return `<div class="hbs-team-h"><b>Team this week</b><small>${over ? `<em class="is-bad">${over} over</em> · ` : ""}${hbH(free)} h free</small></div>
    <div class="hbs-team-l">${cap.map((c) => { const pct = c.can ? Math.min(100, (c.sched / c.can) * 100) : 100; const bad = c.sched > c.can; const on = pop ? HBS.asg?.who === c.who : HBS.hl === c.who; return `<button type="button" class="hbs-tm${bad ? " is-bad" : ""}${on ? " is-hl" : ""}" ${pop ? "data-hbs-pickwho" : "data-hbs-hl"}="${esc(c.who)}" title="${esc(c.who)}: ${hbH(c.sched)} of ${hbH(c.can)} h planned${c.pto ? ` · off ${hbsDaysTxt(c.days)}` : ""}. ${pop ? "Click to pick them." : "Click to show their clients."}">
      <span class="hbs-tm-n"><b>${esc(c.who)}</b>${c.pto ? `<small class="is-pto">Off ${esc(hbsDaysTxt(c.days))}</small>` : ""}</span>
      <span class="hbs-tm-bar"><i style="width:${pct}%"></i>${c.pto ? `<s style="width:${Math.min(100, (c.pto / 40) * 100)}%"></s>` : ""}</span>
      <span class="hbs-tm-v"><b>${hbH(c.sched)}</b>/${hbH(c.can)}</span></button>`; }).join("")}</div>
    <p class="hbs-team-f">${pop ? "Hours planned of what they can work (40 h minus PTO). Click someone to pick them." : HBS.hl ? `Showing ${esc(hbsFirst(HBS.hl))}'s clients · <button type="button" class="pf-link" data-hbs-hl="">Show all</button>` : "Hours planned of what they can work (40 h minus PTO). Click someone to see their clients."}</p>`;
}
/* --- Recruiters view: one row per person; the bar is their 40 h week split by client --- */
function hbsPeopleView(wk) {
  const cap = [...hbsCapacity(wk).values()].sort((a, b) => (Number(b.sched > b.can) - Number(a.sched > a.can)) || a.who.localeCompare(b.who));
  const plan = hbsWeekPlan(wk), clients = hbsActive();
  const row = (c) => { const open = HBS.openP.has(c.who); const bad = c.sched > c.can; const by = c.by.filter((x) => x.h > 0).sort((a, b) => b.h - a.h);
    return `<div class="hbs-cr hbs-pr${bad ? " is-bad" : c.pto ? " is-pto" : " is-ok"}${open ? " is-exp" : ""}" data-hbs-person="${esc(c.who)}">
      <div class="hbs-pn"><button type="button" class="hbs-cname" data-hbs-ptog="${esc(c.who)}" aria-expanded="${open}">${svgI('<path d="M9 6l6 6-6 6"/>', 14)}<span>${esc(c.who)}</span></button><small class="hbs-csub">${c.pto ? `Off ${esc(hbsDaysTxt(c.days))} · ${esc(c.days[0].type)}` : `${by.length} client${by.length === 1 ? "" : "s"}`}</small></div>
      <div class="hbs-cls"><div class="hbs-bar40" data-hbs-pbar="${esc(c.who)}">${by.map((x, i) => `<i style="width:${Math.min(100, (x.h / 40) * 100)}%;background:${HBS_SHADES[i % HBS_SHADES.length]}" title="${esc(hbsClientName(x.ck))}: ${hbH(x.h)} h"></i>`).join("")}${c.pto ? `<b class="is-pto" style="width:${(c.pto / 40) * 100}%" title="PTO ${hbH(c.pto)} h"></b>` : ""}</div>
        <span class="hbs-chipt">${by.slice(0, 3).map((x) => `${esc(hbsClientName(x.ck))} ${hbH(x.h)}`).join(" · ")}${by.length > 3 ? ` · +${by.length - 3}` : ""}</span>
        ${open ? `<div class="hbs-list hbs-explist">${by.length ? by.map((x) => `<div class="hbs-li hbs-li-p"><span class="hbs-li-n">${esc(hbsClientName(x.ck))}</span><input type="number" min="0" max="60" step="0.5" value="${esc(String(x.h))}" data-hbs-h="${esc(x.ck)}|${esc(c.who)}" aria-label="${esc(c.who)} hours on ${esc(hbsClientName(x.ck))}" /><button type="button" class="hbs-cx" data-hbs-rm="${esc(x.ck)}|${esc(c.who)}" aria-label="Remove" title="Remove">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 12)}</button></div>`).join("") : `<p class="hbs-asg-empty">No clients this week.</p>`}
          <select class="hbs-addsel" data-hbs-padd="${esc(c.who)}"><option value="">+ Add a client…</option>${clients.filter((cl) => !(plan[cl.key] && c.who in plan[cl.key])).map((cl) => `<option value="${esc(cl.key)}">${esc(cl.name)}</option>`).join("")}</select></div>` : ""}</div>
      <div class="hbs-tot hbs-r"><b data-hbs-ptot="${esc(c.who)}">${hbH(c.sched)}</b><small>of ${hbH(c.can)} h</small></div>
      <div class="hbs-stc"><span class="hbs-st ${bad ? "is-bad" : c.free <= 2 ? "is-low" : "is-ok"}" data-hbs-pst="${esc(c.who)}">${bad ? `Over by ${hbH(c.sched - c.can)} h` : `${hbH(Math.max(0, c.free))} h free`}</span></div>
    </div>`; };
  return `<div class="sd-card hbs-people hbs-clients"><div class="hbs-th hbs-cth"><span>Recruiter</span><span>This week · by client</span><span class="hbs-r">Planned</span><span>Status</span></div><div id="hbs-rows">${cap.map(row).join("")}</div></div>`;
}
function hbsHtml() {
  hbsLoad();
  const wk = HBS.week, rows = hbsClientRows(wk), people = hbsPeople();
  const fmtWk = (w) => `${hbDay(w)} – ${hbDay(hbsAdd(w, 4))}`;
  const shortDay = (w) => new Date(w + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const fc = Array.from({ length: 8 }, (_, i) => { const w = hbsAdd(hbsAdd(HB.data.week, 7), i * 7); return { w, h: people.reduce((a, p) => a + hbsPtoFor(p.who, w).h, 0) }; });
  const fmax = Math.max(8, ...fc.map((x) => x.h));
  const need = rows.filter((r) => r.st === "bad" || r.st === "warn").length;
  const sum = `${esc(fmtWk(wk))} · ${need ? `<em class="is-bad">${need} need attention</em>` : `<em class="is-ok">all fit</em>`}`;
  const row = (r) => { const open = HBS.openC.has(r.ck); const hl = HBS.hl && r.ppl.some((p) => p.who === HBS.hl && p.h > 0); return `<div class="hbs-cr is-${r.st}${open ? " is-exp" : ""}${hl ? " is-hl" : ""}" data-hbs-client="${esc(r.ck)}">
      <div class="hbs-pn"><button type="button" class="hbs-cname" data-hbs-tog="${esc(r.ck)}" aria-expanded="${open}">${svgI('<path d="M9 6l6 6-6 6"/>', 14)}<span>${r.cl ? "" : `<em class="hbs-newtag">New</em>`}${esc(r.name)}</span></button><small class="hbs-csub">${r.cl ? `${hbH(r.before)} h left before this week` : "Not in the sheet yet"}</small></div>
      <div class="hbs-cls">${hbsClientBar(r)}<button type="button" class="hbs-chipsrow" data-hbs-tog="${esc(r.ck)}">${hbsChipsHtml(r)}</button>
        ${open ? `<div class="hbs-list hbs-explist">${r.ppl.length ? r.ppl.map((p) => `<div class="hbs-li hbs-li-p"><button type="button" class="hbs-li-n hbs-li-btn" data-hbs-asg="${esc(r.ck)}|${esc(p.who)}" title="Edit ${esc(p.who)}">${esc(p.who)}<span data-hbs-ptag="${esc(r.ck)}|${esc(p.who)}">${hbsPersonTag(p)}</span></button><input type="number" min="0" max="60" step="0.5" value="${esc(String(p.h))}" data-hbs-h="${esc(r.ck)}|${esc(p.who)}" aria-label="${esc(p.who)} hours on ${esc(r.name)}" /><button type="button" class="hbs-cx" data-hbs-rm="${esc(r.ck)}|${esc(p.who)}" aria-label="Remove ${esc(p.who)}" title="Remove">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 12)}</button></div>`).join("") : `<p class="hbs-asg-empty">No one on this client this week.</p>`}
          ${r.cl ? `<button type="button" class="hbs-addl" data-hb-open="${esc(r.ck)}">Client details</button>` : ""}</div>` : ""}</div>
      <div class="hbs-tot hbs-r"><b data-hbs-ctot="${esc(r.ck)}">${r.cl ? hbH(r.after) : hbH(r.planned)}</b><small data-hbs-csm="${esc(r.ck)}">${r.cl ? `left · ${hbH(r.planned)} planned` : "h planned"}</small></div>
      <div class="hbs-stc"><div data-hbs-cst="${esc(r.ck)}">${hbsCStatusHtml(r)}</div><button type="button" class="hbs-asgbtn" data-hbs-asg="${esc(r.ck)}">${svgI('<path d="M12 5v14M5 12h14"/>', 14)}Assign</button></div>
    </div>`; };
  return `<section class="hb-sec hbs${HB.open.sched ? " is-open" : ""}" id="hb-sched">
    <button type="button" class="hb-sec-h" data-hb-sec="sched" aria-expanded="${HB.open.sched ? "true" : "false"}"><span><b>Scheduler <span class="hbs-demo">Demo</span></b><small>${sum}</small></span>${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</button>
    <div class="hb-sec-b"><div class="hb-sec-in">
    <div class="hbs-head"><div class="hbs-viewsw" role="tablist" aria-label="View"><button type="button" role="tab" class="${HBS.view === "clients" ? "is-on" : ""}" data-hbs-view="clients" aria-selected="${HBS.view === "clients"}">Clients</button><button type="button" role="tab" class="${HBS.view === "people" ? "is-on" : ""}" data-hbs-view="people" aria-selected="${HBS.view === "people"}">Recruiters</button></div>
      <p class="sd-cap">${HBS.view === "clients" ? "Each client's hours left this week. Click a client to see who's on it, or Assign to add someone." : "Each person's week, split by client. Click a name to change their hours."} PTO is already counted. <span class="hbs-srcinl">Example PTO · will come from QuickBooks</span></p>
      <div class="hbs-week"><button type="button" class="hcard-btn" data-hbs-wk="-7" aria-label="Previous week">${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}</button><span><small>Week of</small><b>${esc(fmtWk(wk))}</b></span><button type="button" class="hcard-btn" data-hbs-wk="7" aria-label="Next week">${svgI('<path d="M9 6l6 6-6 6"/>', 16)}</button></div></div>
    <div class="hbs-strip" aria-label="PTO in the next 8 weeks">${fc.map((x) => `<button type="button" class="${x.w === wk ? "is-cur" : ""}${x.h ? " has-pto" : ""}" data-hbs-goto="${esc(x.w)}" title="${esc(fmtWk(x.w))}: ${hbH(x.h)} h PTO"><small>${esc(shortDay(x.w))}</small><span><i style="width:${x.h ? Math.max(8, (x.h / fmax) * 100) : 0}%"></i></span><b>${x.h ? `${hbH(x.h)} h PTO` : "No PTO"}</b></button>`).join("")}</div>
    <div id="hbs-banner">${hbsBannerHtml(rows)}</div>
    ${HBS.view === "people" ? `${hbsPeopleView(wk)}<div class="sd-card hbs-over" id="hbs-over">${hbsPeopleHtml(wk)}</div>` : `<div class="hbs-split${HBS.hl ? " has-hl" : ""}"><div class="hbs-splitm">
    <div class="sd-card hbs-people hbs-clients">
      <div class="hbs-th hbs-cth"><span>Client</span><span>Hours left · who's on it</span><span class="hbs-r">Left after</span><span>Status</span></div>
      <div id="hbs-rows">${rows.map(row).join("")}</div>
      <div class="hbs-addp">${HBS.newClient ? `<span class="hbs-newc"><input type="text" maxlength="60" placeholder="New client name" data-hbs-newname /><button type="button" class="btn btn-primary" data-hbs-newok>Add</button></span>`
        : HBS.addClient ? `<select class="hbs-addsel" data-hbs-addclient><option value="">Add a client…</option><option value="__new">+ New client (not in the sheet yet)</option></select>`
        : `<button type="button" class="hbs-addc" data-hbs-addc>+ Add a new client</button>`}</div>
    </div></div>
    <aside class="sd-card hbs-team" id="hbs-team">${hbsTeamHtml(wk)}</aside></div>`}
    </div></div>
  </section>`;
}
/* --- Assign pop-up: pick a person, see their week, set hours for this client --- */
function hbsAssignOpen(ck, who) {
  const wk = HBS.week, plan = hbsWeekPlan(wk), r = hbsClientRows(wk).find((x) => x.ck === ck); if (!r) return;
  const cap = hbsCapacity(wk), people = hbsPeople();
  const sheetTeam = new Map((r.cl?.team || []).map((t) => [t.who, t]));
  const sorted = people.map((p) => ({ who: p.who, c: cap.get(p.who) || { sched: 0, can: 40, free: 40, pto: 0, days: [], by: [] } }))
    .sort((a, b) => (Number(sheetTeam.has(b.who)) - Number(sheetTeam.has(a.who))) || (b.c.free - a.c.free) || a.who.localeCompare(b.who));
  HBS.asg = { ck, who: who || "" };
  let layer = $(".hbs-layer"); const fresh = !layer;
  if (fresh) { layer = document.createElement("div"); layer.className = "sd-layer hbs-layer"; document.body.appendChild(layer); document.addEventListener("keydown", hbsAsgEsc, true); }
  const opt = (p) => `<option value="${esc(p.who)}"${p.who === who ? " selected" : ""}>${esc(p.who)} · ${hbH(Math.max(0, p.c.free))} h free${p.c.pto ? ` · off ${esc(hbsDaysTxt(p.c.days))}` : ""}${plan[ck]?.[p.who] != null ? " · already assigned" : ""}</option>`;
  const onTeam = sorted.filter((p) => sheetTeam.has(p.who)), rest = sorted.filter((p) => !sheetTeam.has(p.who));
  layer.innerHTML = `<div class="hist-card sd-cardpop hbs-asg" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="hbs-asg-t">
    <div class="hcard-top"><div class="hcard-id"><span class="hcard-av">${esc(hbsInit(r.name.replace(/[^A-Za-z0-9\s]/g, " ")))}</span><div><h3 id="hbs-asg-t">Assign hours</h3><p>${esc(r.name)} · week of ${esc(hbDay(wk))}</p></div></div>
      <div class="hcard-nav"><button type="button" class="hcard-btn" data-hbs-asgclose aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button></div></div>
    <div class="hbs-asg-cl">${r.cl ? `<div><span>Hours left</span><b class="${r.before < 0 ? "is-neg" : ""}">${hbH(r.before)}</b></div><div><span>Planned this week</span><b>${hbH(r.planned)}</b></div><div><span>Left after</span><b class="${r.after < 0 ? "is-neg" : ""}">${hbH(r.after)}</b></div>` : `<div><span>New client</span><b>Not in the sheet yet</b></div><div><span>Planned this week</span><b>${hbH(r.planned)}</b></div>`}</div>
    <label class="hbs-asg-f"><span>Team member</span><select id="hbs-asg-who"><option value="">Choose a person…</option>${onTeam.length ? `<optgroup label="Already on this client">${onTeam.map(opt).join("")}</optgroup><optgroup label="Everyone else">${rest.map(opt).join("")}</optgroup>` : rest.map(opt).join("")}</select></label>
    <div id="hbs-asg-info">${hbsAsgInfo()}</div>
  </div>
  <aside class="sd-card hbs-team hbs-team-pop" id="hbs-team-pop" aria-label="Team this week">${hbsTeamHtml(wk, true)}</aside>`;
  if (fresh) requestAnimationFrame(() => layer.classList.add("is-open"));
  (who ? $("#hbs-asg-h") : $("#hbs-asg-who"))?.focus({ preventScroll: true });
}
function hbsAsgInfo() {
  const a = HBS.asg; if (!a?.who) return `<p class="hbs-asg-empty">Pick someone to see their week: hours already planned, PTO and the clients they work on.</p>`;
  const wk = HBS.week, plan = hbsWeekPlan(wk), r = hbsClientRows(wk).find((x) => x.ck === a.ck);
  const c = hbsCapacity(wk).get(a.who) || { sched: 0, can: 40, free: 40, pto: 0, days: [], by: [] };
  const cur = Number(plan[a.ck]?.[a.who]) || 0, has = plan[a.ck]?.[a.who] != null;
  const team = (r?.cl?.team || []).find((t) => t.who === a.who);
  const others = c.by.filter((b) => b.ck !== a.ck && b.h > 0);
  const freeEx = Math.round((c.can - (c.sched - cur)) * 10) / 10;   // free for this client, not counting what's already here
  const sugg = has ? cur : Math.max(0, Math.min(freeEx, r?.cl ? Math.max(0, r.before - r.planned) : freeEx));
  const w = (h) => `${Math.max(0, Math.min(100, (h / 40) * 100))}%`;
  return `<div class="hbs-asg-p">
    <div class="hbs-asg-week"><div class="hbs-asg-wt"><b>${hbH(c.sched)} of ${hbH(c.can)} h</b><span>planned this week${c.pto ? ` · ${hbH(c.pto)} h PTO` : ""}</span></div>
      <div class="hbs-bar40">${c.by.filter((b) => b.h > 0).map((b, i) => `<i style="width:${w(b.h)};background:${b.ck === a.ck ? "#F26A26" : HBS_SHADES[i % HBS_SHADES.length]}" title="${esc(hbsClientName(b.ck))}: ${hbH(b.h)} h"></i>`).join("")}${c.pto ? `<i class="is-pto" style="width:${w(c.pto)}"></i>` : ""}</div>
      <div class="hbs-days hbs-asg-days">${HBS_DAYS.map((d, i) => { const off = c.days.some((x) => x.i === i); return `<span class="${off ? "is-off" : ""}" title="${d}${off ? ": off" : ""}">${d[0]}</span>`; }).join("")}<small>${c.pto ? `Off ${esc(hbsDaysTxt(c.days))} · ${esc(c.days[0].type)}` : "No PTO this week"}</small></div></div>
    <ul class="hbs-asg-facts">
      <li>${has ? `<b>Already assigned</b> here this week: ${hbH(cur)} h` : team ? `<b>Works on this client</b> in the Schedule Maker (${esc(team.role)}${team.h ? `, ${hbH(team.h)} h this week` : ""})` : `<b>New to this client</b>`}</li>
      <li>${others.length ? `Other clients this week: ${others.map((b) => `${esc(hbsClientName(b.ck))} ${hbH(b.h)} h`).join(" · ")}` : "No other clients this week"}</li>
    </ul>
    <div class="hbs-asg-row"><label class="hbs-asg-f hbs-asg-hf"><span>Hours for ${esc(r?.name || "this client")}</span><input type="number" id="hbs-asg-h" min="0" max="60" step="0.5" value="${esc(String(sugg))}" /></label>
      <p class="hbs-asg-warn" id="hbs-asg-warn">${hbsAsgWarn(sugg)}</p></div>
    <div class="hbs-asg-act">${has ? `<button type="button" class="btn btn-ghost hbs-asg-rm" data-hbs-asgrm>Remove from client</button>` : ""}<button type="button" class="btn btn-primary" data-hbs-asgok>${has ? "Update hours" : "Assign"}</button></div>
  </div>`;
}
function hbsAsgWarn(h) {
  const a = HBS.asg; if (!a?.who) return "";
  const wk = HBS.week, plan = hbsWeekPlan(wk), r = hbsClientRows(wk).find((x) => x.ck === a.ck);
  const c = hbsCapacity(wk).get(a.who) || { sched: 0, can: 40 }; const cur = Number(plan[a.ck]?.[a.who]) || 0;
  const free = Math.round((c.can - (c.sched - cur)) * 10) / 10, h2 = Number(h) || 0;
  const msgs = [];
  if (h2 > free) msgs.push(`<span class="is-bad">${hbsFirst(a.who)} would be ${hbH(h2 - free)} h over their week</span>`);
  if (r?.cl) { const after = Math.round((r.before - (r.planned - cur) - h2) * 10) / 10; msgs.push(after < 0 ? `<span class="is-bad">Client goes ${hbH(-after)} h over</span>` : `<span>Client keeps ${hbH(after)} h</span>`); }
  if (h2 <= free) msgs.unshift(`<span class="is-ok">Fits: ${hbH(free - h2)} h still free</span>`);
  return msgs.join("");
}
function hbsAsgClose() { const l = $(".hbs-layer"); if (!l) return; document.removeEventListener("keydown", hbsAsgEsc, true); l.classList.remove("is-open"); HBS.asg = null; setTimeout(() => l.remove(), reduceMotion ? 0 : 220); }
function hbsAsgEsc(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); hbsAsgClose(); } }
document.addEventListener("change", (e) => { if (e.target.id === "hbs-asg-who" && HBS.asg) { HBS.asg.who = e.target.value; $("#hbs-asg-info").innerHTML = hbsAsgInfo(); const tp = $("#hbs-team-pop"); if (tp) tp.innerHTML = hbsTeamHtml(HBS.week, true); if (HBS.asg.who) { const i = $("#hbs-asg-h"); i?.focus(); i?.select(); } } });
document.addEventListener("input", (e) => { if (e.target.id === "hbs-asg-h") { const w = $("#hbs-asg-warn"); if (w) w.innerHTML = hbsAsgWarn(e.target.value); } });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "hbs-asg-h") { e.preventDefault(); $("[data-hbs-asgok]")?.click(); } });
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  if (t.classList.contains("hbs-layer") || t.closest("[data-hbs-asgclose]")) { hbsAsgClose(); return; }
  const pw = t.closest("[data-hbs-pickwho]"); if (pw && HBS.asg) { const sel = $("#hbs-asg-who"); if (sel && [...sel.options].some((o) => o.value === pw.dataset.hbsPickwho)) { sel.value = pw.dataset.hbsPickwho; sel.dispatchEvent(new Event("change", { bubbles: true })); } return; }
  if (!t.closest(".hbs-layer") || !HBS.asg?.who) return;
  const { ck, who } = HBS.asg, plan = hbsWeekPlan(HBS.week);
  if (t.closest("[data-hbs-asgok]")) { plan[ck] = plan[ck] || {}; plan[ck][who] = Math.max(0, Math.min(60, Number($("#hbs-asg-h")?.value) || 0)); HBS.openC.add(ck); hbsSave(); hbsAsgClose(); hbsRerender(); toast(`${who}: ${hbH(plan[ck][who])} h on ${hbsClientName(ck)}`, "var(--s-done)"); return; }
  if (t.closest("[data-hbs-asgrm]")) { if (plan[ck]) delete plan[ck][who]; hbsSave(); hbsAsgClose(); hbsRerender(); toast(`${who} removed from ${hbsClientName(ck)}`, "var(--s-done)"); }
});
function hbsLive() {
  const rows = hbsClientRows(HBS.week);
  for (const r of rows) {
    const row = $(`.hbs-cr[data-hbs-client="${CSS.escape(r.ck)}"]`); if (!row) continue;
    const t = row.querySelector("[data-hbs-ctot]"); if (t) t.textContent = r.cl ? hbH(r.after) : hbH(r.planned);
    const sm = row.querySelector("[data-hbs-csm]"); if (sm) sm.textContent = r.cl ? `left · ${hbH(r.planned)} planned` : "h planned";
    const s = row.querySelector("[data-hbs-cst]"); if (s) s.innerHTML = hbsCStatusHtml(r);
    const bar = row.querySelector("[data-hbs-cbar]"); if (bar) bar.outerHTML = hbsClientBar(r);
    row.className = `hbs-cr is-${r.st}${HBS.openC.has(r.ck) ? " is-exp" : ""}${HBS.hl && r.ppl.some((p) => p.who === HBS.hl && p.h > 0) ? " is-hl" : ""}`; const cr = row.querySelector(".hbs-chipsrow"); if (cr) cr.innerHTML = hbsChipsHtml(r);
    for (const p of r.ppl) { const tg = row.querySelector(`[data-hbs-ptag="${CSS.escape(r.ck + "|" + p.who)}"]`); if (tg) tg.innerHTML = hbsPersonTag(p); }
  }
  const bn = $("#hbs-banner"); if (bn) bn.innerHTML = hbsBannerHtml(rows);
  const ov = $("#hbs-over"); if (ov) ov.innerHTML = hbsPeopleHtml(HBS.week);
  const tm = $("#hbs-team"); if (tm) tm.innerHTML = hbsTeamHtml(HBS.week);
  const tp = $("#hbs-team-pop"); if (tp) tp.innerHTML = hbsTeamHtml(HBS.week, true);
  if (HBS.view === "people") for (const c of hbsCapacity(HBS.week).values()) {   // recruiters view: totals, status and bar
    const bad = c.sched > c.can, tot = $(`[data-hbs-ptot="${CSS.escape(c.who)}"]`); if (tot) tot.textContent = hbH(c.sched);
    const st = $(`[data-hbs-pst="${CSS.escape(c.who)}"]`); if (st) { st.className = `hbs-st ${bad ? "is-bad" : c.free <= 2 ? "is-low" : "is-ok"}`; st.textContent = bad ? `Over by ${hbH(c.sched - c.can)} h` : `${hbH(Math.max(0, c.free))} h free`; }
    const bar = $(`[data-hbs-pbar="${CSS.escape(c.who)}"]`); if (bar) bar.innerHTML = c.by.filter((x) => x.h > 0).sort((a, b) => b.h - a.h).map((x, i) => `<i style="width:${Math.min(100, (x.h / 40) * 100)}%;background:${HBS_SHADES[i % HBS_SHADES.length]}" title="${esc(hbsClientName(x.ck))}: ${hbH(x.h)} h"></i>`).join("") + (c.pto ? `<b class="is-pto" style="width:${(c.pto / 40) * 100}%"></b>` : "");
    const pr = $(`[data-hbs-person="${CSS.escape(c.who)}"]`); if (pr) { pr.classList.toggle("is-bad", bad); pr.classList.toggle("is-ok", !bad && !c.pto); }
  }
  const need = rows.filter((r) => r.st === "bad" || r.st === "warn").length; const sm = $("#hb-sched .hb-sec-h small em"); if (sm) { sm.className = need ? "is-bad" : "is-ok"; sm.textContent = need ? `${need} need attention` : "all fit"; }
}
document.addEventListener("input", (e) => {
  const el = e.target; if (!(el instanceof Element) || !el.matches("#hb-sched [data-hbs-h]")) return;
  const [ck, who] = el.dataset.hbsH.split("|"); const plan = hbsWeekPlan(HBS.week); plan[ck] = plan[ck] || {};
  plan[ck][who] = Math.max(0, Math.min(60, Number(el.value) || 0)); hbsSave(); hbsLive();
});
function hbsAddHours(ck, who) {
  const plan = hbsWeekPlan(HBS.week); plan[ck] = plan[ck] || {}; if (!(who in plan[ck])) plan[ck][who] = 0;
  HBS.addFor = ""; HBS.addClient = false; HBS.newClient = false; hbsSave(); hbsRerender();
  setTimeout(() => { const i = $(`[data-hbs-h="${CSS.escape(ck + "|" + who)}"]`); i?.focus(); i?.select(); }, 30);
}
function hbsAddNewClient(name) {
  const ck = "new:" + name.slice(0, 60); const plan = hbsWeekPlan(HBS.week); plan[ck] = plan[ck] || {};
  HBS.addClient = false; HBS.newClient = false; HBS.openC.add(ck); hbsSave(); hbsRerender(); hbsAssignOpen(ck);
}
document.addEventListener("change", (e) => {
  const el = e.target; if (!(el instanceof Element)) return;
  if (el.matches("#hb-sched [data-hbs-addwho]") && el.value) { hbsAddHours(el.dataset.hbsAddwho, el.value); return; }
  if (el.matches("#hb-sched [data-hbs-padd]") && el.value) { hbsAddHours(el.value, el.dataset.hbsPadd); return; }
  if (el.matches("#hb-sched [data-hbs-addclient]") && el.value === "__new") { HBS.addClient = false; HBS.newClient = true; hbsRerender(); setTimeout(() => $("[data-hbs-newname]")?.focus(), 30); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.("#hb-sched [data-hbs-newname]")) { e.preventDefault(); $("[data-hbs-newok]")?.click(); } });
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#hb-sched")) return;
  const vw = t.closest("[data-hbs-view]"); if (vw) { HBS.view = vw.dataset.hbsView; HBS.hl = ""; try { localStorage.setItem("hra_hb_view", HBS.view); } catch {} hbsRerender(); return; }
  const hl = t.closest("[data-hbs-hl]"); if (hl) { const w = hl.dataset.hbsHl; HBS.hl = HBS.hl === w ? "" : w; hbsRerender(); return; }
  const ptg = t.closest("[data-hbs-ptog]"); if (ptg) { const w = ptg.dataset.hbsPtog; HBS.openP.has(w) ? HBS.openP.delete(w) : HBS.openP.add(w); hbsRerender(); return; }
  const tg = t.closest("[data-hbs-tog]"); if (tg) { const ck = tg.dataset.hbsTog; HBS.openC.has(ck) ? HBS.openC.delete(ck) : HBS.openC.add(ck); hbsRerender(); return; }
  const as = t.closest("[data-hbs-asg]"); if (as) { const [ck, who] = as.dataset.hbsAsg.split("|"); hbsAssignOpen(ck, who || ""); return; }
  const af = t.closest("[data-hbs-addfor]"); if (af) { HBS.addFor = af.dataset.hbsAddfor; hbsRerender(); setTimeout(() => $(`[data-hbs-addwho="${CSS.escape(HBS.addFor)}"]`)?.focus(), 30); return; }
  if (t.closest("[data-hbs-addc]")) { HBS.addClient = false; HBS.newClient = true; hbsRerender(); setTimeout(() => $("[data-hbs-newname]")?.focus(), 30); return; }
  if (t.closest("[data-hbs-newok]")) { const name = ($("[data-hbs-newname]")?.value || "").trim(); if (!name) { toast("Type the new client's name", "#E2632B"); return; } hbsAddNewClient(name); return; }
  const rm = t.closest("[data-hbs-rm]"); if (rm) { e.preventDefault(); const [ck, who] = rm.dataset.hbsRm.split("|"); const plan = hbsWeekPlan(HBS.week); if (plan[ck]) { delete plan[ck][who]; if (!Object.keys(plan[ck]).length && ck.startsWith("new:")) delete plan[ck]; } hbsSave(); hbsRerender(); return; }
  const wk = t.closest("[data-hbs-wk]"); if (wk) { HBS.week = hbsAdd(HBS.week, Number(wk.dataset.hbsWk)); hbsRerender(); return; }
  const go = t.closest("[data-hbs-goto]"); if (go) { HBS.week = go.dataset.hbsGoto; hbsRerender(); return; }
});

/* =====================================================================================================
   PRO FORMA (Super J admin only, unless shown to super admins with the Super J switch "proforma")
   Same math as "Template_Proforma_Pricing_Models.xlsx" → tab "Original Make Copy From" + "Labor Data".
   Rates (labor data, tech rates, overhead) are NEVER in this file (public repo): they are imported from the
   template into Firestore proforma_settings/main. Each pro forma is a Firestore doc in proformas/{id}.
   ===================================================================================================== */
const PF = { list: [], set: null, loaded: false, loading: false, view: "list", id: "", f: "open", q: "", as: "full", dirty: false, timer: 0, imp: null, open: {} };
const pfCanSee = () => Boolean(state.user) && state.isSuper && !state.staffOnly && !sjHidden("proforma");
// Dropdown tab of the template
const PF_DD = {
  sales: ["Drew Epperson", "Aaron Wynn"],
  director: ["Holly Sorge", "Jeff Beadles", "Aaron Wynn"],
  ceo: ["Aaron Wynn"],
  business: ["Home Services", "Manufacturing", "Professional Services", "Commercial Trades", "Other"],
  service: ["Retainer", "Project", "Fractional", "Contingency"],
  offerings: ["JazzHR", "Sourcing Only", "Initial Screening", "Recruiting Only (Full-Cycle Recruitment)", "Pipeline Management", "Jeanie AI", "Assessments", "Career Page Update: Recruitment Marketing", "Geofencing Campaigns: Recruitment Marketing", "Social Media Targeting: Recruitment Marketing", "Sponsored Job Ads: Recruitment Marketing", "Career Fairs: Recruitment Marketing", "Phone Lists"],
  rebate: [0.1, 0.095, 0.09, 0.085, 0.08, 0.075, 0.07, 0.065, 0.06, 0.055, 0.05, 0.045, 0.04, 0.035, 0.03, 0.025, 0.02],
  returnType: ["Email Notification", "Addendum", "Contract"]
};
// Labor rows of the pro forma (C26:C36) → which Labor Data row (J10:J18) they use. coord has the template's ×2.4.
const PF_LAB = [
  ["dir", "Director", "director"], ["am", "SRC / RC (Account Mgr.)", "acctmgr"], ["r1", "Recruiter 1", "recruiter"], ["r2", "Recruiter 2", "recruiter"],
  ["r3", "Recruiter 3 (Project Lead)", "lead"], ["src", "Sourcer (24/7)", "sourcer"], ["us", "US Contractors", "us"],
  ["php1", "PHP Recruiter 1", "php"], ["php2", "PHP Recruiter 2", "php"], ["php3", "PHP Recruiter 3", "php"], ["coord", "Coordinator", "coord", 2.4]
];
// Labor Data tab rows (D10:D18)
const PF_LD = [["acctmgr", "Accounting Manager"], ["director", "Director"], ["lead", "Project Lead"], ["recruiter", "Recruiter"], ["coord", "Coordinators"], ["mktg", "Recruitment Mktg."], ["us", "US Contractors"], ["sourcer", "Sourcer (24/7)"], ["php", "Comrise +Indeed Acct."]];
const PF_STEPS = [
  ["submitted", "Submitted", "Sales finished the pro forma"],
  ["director", "Director / Ops approved", "Holly, Jeff or Aaron"],
  ["ceo", "CEO / Controller approved", "Aaron"],
  ["contract", "Contract sent", "Contract request emailed · DocuSign out"],
  ["signed", "Signed by client", "DocuSign back"],
  ["active", "Invoiced & scheduled", "Payment set up · hours added to the scheduler"]
];
const PF_ST = { draft: ["Draft", "gray"], submitted: ["Waiting on approval", "amber"], director: ["Waiting on approval", "amber"], ceo: ["Approved · send contract", "blue"], contract: ["Contract out", "blue"], signed: ["Signed · invoice & schedule", "blue"], active: ["Active", "green"], ended: ["Ended", "gray"] };
const PF_APPROVERS = (CFG.proformaApprovers || ["aaronwynn@hunterrecruitment.net"]).map((e) => String(e).toLowerCase());
const pfIsApprover = () => state.isOwner || PF_APPROVERS.includes(String(state.user?.email || "").toLowerCase());   // Super J admin can approve while we test
const pfNeedsApproval = (p) => ["submitted", "director"].includes(pfStatus(p));
function pfApprove(p) { const by = state.user?.name || ""; const at = new Date().toISOString(); p.flow = p.flow || {}; if (!p.flow.director) { p.flow.director = { by, at }; p.f.director = by; } p.flow.ceo = { by, at }; p.f.ceo = by; delete p.back; }
function pfSendBack(p, note) { p.back = { by: state.user?.name || "", at: new Date().toISOString(), note }; p.flow = {}; }
const PF_CLOSED = ["months", "links"];   // start folded for a clean page
// Profit targets live in the Rates page (super admins only); these are the defaults.
const PF_TARGET = { get gp() { return pfN(PF.set?.rates?.gpTarget) || 0.5; }, get ni() { return pfN(PF.set?.rates?.niTarget) || 0.155; }, php: 0.55 };
const PF_CREQ_OK = ["ceo", "contract", "signed", "active"];   // Contract Request opens once the proposal is approved
const PF_MAXHRS = 65;      // the most hours a month the whole team can be assigned (Kristin)
const PF_MINMONTHS = 3;    // minimum months can't go below 3
const pfHrs = (x) => { const n = Number(pfN(x).toFixed(4)); return n.toLocaleString("en-US", { maximumFractionDigits: 4 }); };   // hours, not rounded
const pfMonIn = (n) => (n === "" || n === null || n === undefined ? "" : "$" + pfN(n).toLocaleString("en-US", { maximumFractionDigits: 2 }));

/* --- math (cell names from the template in comments) --- */
const pfN = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const pfR = (x, d = 2) => { const f = 10 ** d; return Math.sign(x) * Math.round(Math.abs(x) * f * (1 + Number.EPSILON)) / f; };   // Excel ROUND
function pfLaborMonth(row) { if (!row) return 0; return pfR(pfN(row.salary) * (1 + pfN(row.bonus)) * (1 + pfN(row.burden)) / 12, 2); }   // Labor Data J = ROUND(I/12,2)
function pfCalc(p, S) {
  S = S || PF.set || {}; const R = S.rates || {}, LD = S.labor || {};
  const v = p.rev || {}, t = p.tech || {}, L = p.labor || {};
  const months = pfN(v.months) || pfN(p.f?.minMonths);         // F12 (Qty) · same as the minimum months unless changed
  const hpw = pfN(p.hpw), hpm = 4.33 * hpw;                     // D23, D24
  const feeMonth = pfN(v.rate) * hpm;                           // G12 = D12*D24
  const fee = pfR(months * feeMonth);                           // H12
  const place = pfR(pfN(v.placeQty) * pfN(v.placeRate));        // H13
  const hourly = pfR(pfN(v.hourQty) * pfN(v.hourRate));         // H15
  const once = pfR(pfN(v.onceQty) * pfN(v.onceRate));           // H16
  const revenue = fee + place + hourly + once;                  // H17
  const posSal = pfPos(p).filter((x) => x.title || pfN(x.salary)).reduce((a, x) => a + (pfN(x.count) || 1) * pfN(x.salary), 0);
  const salaryTotal = posSal || pfN(v.salary) * pfRoles(p);    // K13 = each position's salary × how many (older pro formas: average salary × roles)
  const pctCost = salaryTotal ? revenue / salaryTotal : null;   // K14
  const lab = PF_LAB.map(([k, label, ld, mult]) => { const hrs = pfN(L[k]); const fte = hrs / 173.2; const rate = pfLaborMonth(LD[ld]); return { k, label: (S.labels || {})[k] || label, hrs, fte, rate, total: pfR(fte * months * rate) * (mult || 1) }; });   // E = D/173.2 · H = ROUND(E*F*rate,2)
  const labHrs = lab.reduce((a, r) => a + r.hrs, 0);
  const unassigned = hpm - labHrs;                              // D38 = D24 - SUM(D26:D36)
  const hoursSold = hpm * months;                               // F38 = D24*F12
  const labor = lab.reduce((a, r) => a + r.total, 0);           // H38
  const mo = (x) => (x === null || x === undefined || x === "" ? months : pfN(x));   // months that default to $F$12
  const tech = [
    { k: "jeanie", label: "Jeanie (#calls)", use: pfN(t.jeanieCalls), m: mo(t.jeanieMonths), rate: pfN(R.jeanie) },
    { k: "geo", label: "Geofencing", use: "Monthly", m: pfN(t.geoMonths), rate: pfN(R.geo) },
    { k: "jazz", label: "JazzHR (Yearly Hero Pkg cost)", use: "Yearly", m: pfN(t.jazzMonths), rate: pfN(R.jazz) },
    { k: "assess", label: "Assessments", use: pfN(t.assessUsage), m: mo(t.assessMonths), rate: pfN(R.assess) },
    { k: "phone", label: "Phone Lists (Alesco)", use: pfN(t.phoneUsage), m: mo(t.phoneMonths), rate: pfN(R.phone) }
  ].map((x) => ({ ...x, total: typeof x.use === "number" ? pfR(x.use * x.m * x.rate) : pfR(x.m * x.rate) }));   // H41, H44, H45 = ROUND(E*F*G,2) · H42, H43 = ROUND(F*G,2)
  const techTotal = tech.reduce((a, x) => a + x.total, 0);      // H46
  const indM = mo(t.indeedMonths);
  const sourcing = pfN(t.indeedDays) * indM * pfN(R.indeed);    // H49 = E49*F49*G49 (no rounding in the template)
  const cos = labor + techTotal + sourcing;                     // H53
  const gp = revenue - cos;                                     // H55
  const gpPct = revenue ? pfR(gp / revenue, 3) : null;          // H18 / H56
  const ohPct = p.oh === undefined || p.oh === null || p.oh === "" ? pfN(R.overhead) : pfN(p.oh);
  const oh = revenue * ohPct;                                   // H58 = H17*G58
  const rbPct = p.rebate === undefined || p.rebate === null || p.rebate === "" ? pfN(R.rebate) : pfN(p.rebate);
  const rebate = fee * rbPct;                                   // H59 = H12*G59
  const expenses = cos + oh + rebate;                           // H61
  const ni = revenue - expenses;                                // H19
  const niPct = revenue ? pfR(ni / revenue, 3) : null;          // H20
  const phpHrs = pfN(L.php1) + pfN(L.php2) + pfN(L.php3);
  const phpShare = labHrs ? phpHrs / labHrs : 0;
  return { months, hpw, hpm, feeMonth, fee, place, hourly, once, revenue, salaryTotal, pctCost, lab, labHrs, unassigned, hoursSold, labor, tech, techTotal, indM, sourcing, cos, gp, gpPct, ohPct, oh, rbPct, rebate, expenses, ni, niPct, phpShare, overMax: hpm > PF_MAXHRS + 0.0001 };
}
function pfChecks(p, c) {
  const f = p.f || {};
  const miss = [["client", "Client name"], ["business", "Type of business"], ["service", "Type of service"], ["start", "Start date"], ["minMonths", "Minimum months"], ["sales", "Sales person"]].filter(([k]) => !String(f[k] ?? "").trim()).map((x) => x[1]);
  if (String(f.minMonths ?? "").trim() && pfN(f.minMonths) < PF_MINMONTHS) miss.push(`Minimum months (${PF_MINMONTHS} or more)`);
  if (!pfN(p.rev?.rate)) miss.push("Rate per hour");
  if (!c.months) miss.push("Months");
  if (!c.hpw) miss.push("Hours per week");
  if (!(p.services || []).some((s) => s.name)) miss.push("At least one service");
  const out = [
    { k: "req", ok: !miss.length, t: miss.length ? `Missing: ${miss.join(", ")}` : "All required (green) fields are filled", hard: true },
    { k: "hours", ok: Math.abs(c.unassigned) < 0.005, t: Math.abs(c.unassigned) < 0.005 ? "Every hour is assigned to a role" : `${pfHrs(Math.abs(c.unassigned))} hours a month ${c.unassigned > 0 ? "not assigned to a role yet" : "assigned over what was sold"}` },
    { k: "max", ok: !c.overMax, t: `${pfHrs(c.hpm)} hours a month is over the ${PF_MAXHRS}-hour team maximum` },
    { k: "gp", ok: c.gpPct !== null && c.gpPct >= PF_TARGET.gp, t: `Gross profit ${pfPct(c.gpPct)} · Aaron: needs 50–55%` },
    { k: "ni", ok: c.niPct !== null && c.niPct >= PF_TARGET.ni, t: `Net income ${pfPct(c.niPct)} · Aaron: 15.5% minimum to approve` },
    { k: "php", ok: c.phpShare <= PF_TARGET.php, t: `PHP recruiters do ${pfPct(c.phpShare, 0)} of the hours · Aaron: no more than 50–55%` }
  ];
  return { list: out, miss, ok: out.every((x) => x.ok), canSubmit: !miss.length };
}
const pfMoney = (n, d = 2) => (n < 0 ? "−" : "") + "$" + Math.abs(pfN(n)).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const pfPct = (x, d = 1) => (x === null || x === undefined || !Number.isFinite(x) ? "—" : `${(x * 100).toFixed(d)}%`);
const pfDate = (iso, long) => { if (!iso) return ""; const d = new Date(iso.slice(0, 10) + "T12:00"); return isNaN(d) ? "" : d.toLocaleDateString("en-US", long ? { month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" }); };
const pfAddMonths = (iso, n) => { const d = new Date(iso + "T12:00"); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return hbIso(d); };
const pfToday = () => hbIso(new Date());
function pfStatus(p) { if (p.flow?.ended) return "ended"; for (let i = PF_STEPS.length - 1; i >= 0; i--) if (p.flow?.[PF_STEPS[i][0]]) return PF_STEPS[i][0]; return "draft"; }
function pfInvoices(p) {
  const c = pfCalc(p); const start = p.f?.start; if (!start || !c.months) return [];
  return Array.from({ length: Math.ceil(c.months) }, (_, i) => { const d = pfAddMonths(start, i); const due = hbIso(new Date(new Date(d + "T12:00").getTime() + 14 * 864e5)); const st = p.inv?.[d] || {}; return { i, d, due, amt: c.feeMonth, sent: st.sent || "", paid: st.paid || "" }; });
}
const pfEnd = (p) => (p.f?.start && pfN(p.f?.minMonths) ? pfAddMonths(p.f.start, pfN(p.f.minMonths)) : "");
function pfNew() {
  const R = PF.set?.rates || {};
  return { id: "pf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), f: { client: "", business: "", service: "", start: "", minMonths: "", sales: "", director: "", ceo: "" },
    rev: { rate: "", months: "", placeQty: 0, placeRate: 0, hourQty: 0, hourRate: 0, onceQty: 0, onceRate: 0, salary: "", roles: "" }, positions: [{ title: "", count: "" }], hpw: "",
    labor: { ...Object.fromEntries(PF_LAB.map(([k]) => [k, 0])), am: "" }, tech: { jeanieCalls: 100, jeanieMonths: null, geoMonths: 0, jazzMonths: 0, assessUsage: 0, assessMonths: null, phoneUsage: 0, phoneMonths: null, indeedDays: 0, indeedMonths: null },
    oh: null, rebate: R.rebate ?? 0.06, services: [{ name: "", amount: "", status: "todo" }], specialNotes: "", ret: { on: false, type: "", last: "", extra: "", text: "" }, flow: {}, inv: {}, links: { client: "", pipedrive: "" }, notes: "",
    createdAt: new Date().toISOString(), createdBy: state.user?.name || "" };
}
const pfNewV = () => { const p = pfNew(); p.group = p.id; return p; };
/* Versions are separate pro formas that share a group: "Client – 3 months", "Client – 6 months". Each one is approved on its own. */
const pfGroup = (p) => p.group || p.id;
const pfSiblings = (p) => PF.list.filter((x) => pfGroup(x) === pfGroup(p)).sort((a, b) => pfN(a.f?.minMonths) - pfN(b.f?.minMonths) || String(a.createdAt).localeCompare(String(b.createdAt)));
const pfMonthsLabel = (p) => (pfN(p.f?.minMonths) ? `${pfN(p.f.minMonths)} months` : "");
const pfFileName = (p) => pfName(p).replace(/[–—]/g, "-").replace(/[^\x20-\x7E]/g, "").replace(/[\\/:*?"<>|]/g, "").trim();   // plain characters so every browser keeps the name
/* Client contact: a card like Pipedrive's (name, email, phone, company). The first name is used in the emails. */
function pfContactHtml(p) {
  const f = p.f || {}, name = f.contactName || f.contact || "", has = name || f.contactEmail || f.contactPhone;
  if (!has || PF.editContact) return `<div class="pf-ct is-edit"><div class="pf-ct-h"><span class="pf-lbl">Client contact</span>${has ? `<button type="button" class="pf-link" data-pf-ctdone>Done</button>` : ""}</div>
    <div class="pf-grid pf-grid-3">${pfIn("f.contactName", name, { type: "text", ph: "Full name", label: "Contact name" })}${pfIn("f.contactEmail", f.contactEmail, { type: "text", ph: "Email", label: "Contact email" })}${pfIn("f.contactPhone", f.contactPhone, { type: "text", ph: "Phone", label: "Contact phone" })}</div></div>`;
  const ini = String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
  const tel = String(f.contactPhone || "").replace(/[^0-9+]/g, "");
  return `<div class="pf-ct"><span class="pf-lbl">Client contact</span><div class="pf-ct-card"><span class="pf-ct-av">${esc(ini)}</span>
    <div class="pf-ct-b"><b>${esc(name || "—")}</b>
      ${f.contactEmail ? `<a href="mailto:${esc(f.contactEmail)}">${svgI('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', 14)}${esc(f.contactEmail)}</a>` : ""}
      ${f.contactPhone ? `<a href="tel:${esc(tel)}">${svgI('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', 14)}${esc(f.contactPhone)}</a>` : ""}
      ${f.contactOrg ? `<span>${svgI('<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M3 21h18"/>', 14)}${esc(f.contactOrg)}</span>` : ""}</div>
    <button type="button" class="hcard-btn pf-ct-ed" data-pf-ctedit title="Edit contact" aria-label="Edit contact">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 14)}</button></div></div>`;
}
const pfFirst = (p) => String(p.f?.contactName || p.f?.contact || "").trim().split(/\s+/)[0] || "";
const pfName = (p) => [String(p.f?.client || "").trim() || "Untitled", pfMonthsLabel(p)].filter(Boolean).join(" – ");
const pfCur = () => PF.list.find((x) => x.id === PF.id);
// Positions: [{ title, count }]. Older/imported text like "4 - Plumbing techs" becomes { count: 4, title: "Plumbing techs" }.
function pfPosParse(x) { if (x && typeof x === "object") return { title: x.title || "", count: x.count ?? "", salary: x.salary ?? "" }; const m = String(x || "").match(/^\s*(\d+)\s*[-–x×]\s*(.+)$/i); return m ? { title: m[2].trim(), count: Number(m[1]) } : { title: String(x || ""), count: "" }; }
const pfPos = (p) => (p.positions || []).map(pfPosParse);
const pfPosList = (p) => pfPos(p).filter((x) => x.title).map((x) => `${pfN(x.count) || 1} × ${x.title}`);
const pfRoles = (p) => { const ps = pfPos(p).filter((x) => x.title); return ps.length ? ps.reduce((a, x) => a + (pfN(x.count) || 1), 0) : pfN(p.rev?.roles); };
/* --- versions: one client, several pricing options (3 / 6 / 12 months …). Only the pricing changes between versions. --- */
const PF_VKEYS = ["rev", "hpw", "labor", "tech", "oh", "rebate", "services", "positions"];   // a version can also change the roles (e.g. 1 role for 3 months, 5 roles for 12)
const pfClientKey = (name) => String(name || "").toLowerCase().replace(/\(example\)/, "").replace(/[^a-z0-9]/g, "");
const pfVLabelOf = (tab, p) => ((String(tab || "").match(/\(([^)]+)\)/) || [])[1] || "").trim() || `${p.f?.minMonths || "?"} months${p.f?.service ? " · " + p.f.service : ""}`;
function pfVSnap(p) { const d = JSON.parse(JSON.stringify(Object.fromEntries(PF_VKEYS.map((k) => [k, p[k] ?? null])))); d.service = p.f?.service || ""; d.minMonths = p.f?.minMonths ?? ""; return d; }
function pfVApply(p, d) { PF_VKEYS.forEach((k) => { p[k] = JSON.parse(JSON.stringify(d[k] ?? null)); }); p.f = { ...(p.f || {}), service: d.service || "", minMonths: d.minMonths ?? "" }; }
function pfVEnsure(p) { if (!Array.isArray(p.versions) || !p.versions.length) { p.versions = [{ id: "v1", label: pfVLabelOf(p.src, p), data: pfVSnap(p) }]; p.vi = 0; } if (!(p.vi >= 0 && p.vi < p.versions.length)) p.vi = 0; return p; }
function pfVSync(p) { pfVEnsure(p); p.versions[p.vi].data = pfVSnap(p); }
function pfVView(p, i) { if (i === p.vi) return p; const v = { ...p, f: { ...p.f } }; pfVApply(v, p.versions[i].data); return v; }   // a version as a pro forma, without switching
function pfVSwitch(p, i) { pfVSync(p); p.vi = i; pfVApply(p, p.versions[i].data); }
function pfNorm(p) { p.positions = pfPos(p); if (!p.positions.length) p.positions = [{ title: "", count: "", salary: "" }]; if (p.links) delete p.links.exec; return p; }

/* --- loading & saving --- */
async function pfOpenPage() {
  if (!pfCanSee()) return;
  if (!PF.loaded && !PF.loading) {
    PF.loading = true; renderPf();
    try { const [list, set] = await Promise.all([state.store.listProformas(), state.store.getPfSettings()]); PF.list = (list || []).map(pfNorm); PF.set = set || null; PF.loaded = true; await pfCleanup(); }
    catch (e) { console.error(e); toast(e?.code === "permission-denied" ? "Blocked by the database rules. Publish the latest firestore.rules." : "Couldn't load the pro formas.", "#E2632B"); }
    PF.loading = false;
  }
  renderPf();
}
const pfIsEmpty = (p) => !String(p.f?.client || "").trim() && !pfN(p.rev?.rate) && !pfN(p.hpw) && !(p.flow && Object.keys(p.flow).length);
const pfSrcOf = (p) => p.src || (String(p.notes || "").match(/Imported from the Excel tab “(.+?)”/) || [])[1] || "";
async function pfCleanup() {
  const keep = new Map(), drop = [];
  for (const p of [...PF.list].sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))) {
    if (pfIsEmpty(p)) { drop.push(p); continue; }
    const src = pfSrcOf(p); if (!src) continue;
    if (keep.has(src) && !(p.flow && Object.keys(p.flow).length)) drop.push(p); else keep.set(src, p);
  }
  for (const p of drop) { try { await state.store.deleteProforma(p.id); } catch (e) { console.warn("Couldn't remove a duplicate pro forma", e); } }
  if (drop.length) PF.list = PF.list.filter((p) => !drop.includes(p));
  // one-per-tab imports of the same client → one group (each tab stays its own pro forma)
  for (const p of PF.list) { const src = pfSrcOf(p); if (p.group || !src || src.startsWith("client:")) continue; const k = pfClientKey(p.f?.client); p.group = "client:" + k; try { await state.store.saveProforma(p.id, JSON.parse(JSON.stringify(p))); } catch (e) { console.warn(e); } }
  // older pro formas that kept several versions inside one record → one pro forma per version, same group
  for (const p of [...PF.list]) {
    if (!Array.isArray(p.versions) || p.versions.length < 2) { if (!p.group) p.group = p.id; continue; }
    const g = p.group || p.id, vi = p.vi >= 0 && p.vi < p.versions.length ? p.vi : 0;
    pfVSync(p);
    try {
      for (let i = 0; i < p.versions.length; i++) {
        if (i === vi) continue;
        const q = JSON.parse(JSON.stringify(p)); pfVApply(q, p.versions[i].data);
        q.id = "pf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + i; q.group = g; q.versions = null; q.vi = 0; delete q.chosen; delete q.creq; q.inv = {};
        if (p.chosen && p.chosen !== p.versions[i].id) { q.flow = {}; delete q.back; }   // the contract went out for another version
        await state.store.saveProforma(q.id, JSON.parse(JSON.stringify(q))); PF.list.push(q);
      }
      p.group = g; p.versions = null; p.vi = 0; delete p.chosen;
      await state.store.saveProforma(p.id, JSON.parse(JSON.stringify(p)));
    } catch (e) { console.warn("Couldn't split the versions", e); }
  }
}
function pfQueueSave() { PF.dirty = true; pfSaveTag(); clearTimeout(PF.timer); PF.timer = setTimeout(pfSaveNow, 1200); }
async function pfSaveNow() {
  clearTimeout(PF.timer); const p = pfCur(); if (!p || !PF.dirty) return;
  p.versions = null; p.group = pfGroup(p); const c = pfCalc(p);
  p.updatedAt = new Date().toISOString(); p.updatedBy = state.user?.name || "";
  p.sum = { revenue: c.revenue, feeMonth: c.feeMonth, gpPct: c.gpPct, niPct: c.niPct, hpw: c.hpw, hpm: c.hpm, months: c.months, status: pfStatus(p) };   // snapshot for people without the rates
  try { await state.store.saveProforma(p.id, JSON.parse(JSON.stringify(p))); PF.dirty = false; pfSaveTag(); }
  catch (e) { console.error(e); pfSaveTag(true); toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}
function pfSaveTag(err) { const el = $("#pf-saved"); if (el) { el.textContent = err ? "Not saved" : PF.dirty ? "Saving…" : "Saved"; el.className = "pf-saved" + (err ? " is-err" : PF.dirty ? " is-busy" : ""); } }
addEventListener("beforeunload", () => { if (PF.dirty) pfSaveNow(); });

/* --- page --- */
function renderPf() {
  const root = $("#pf-root"); if (!root) return;
  if (PF.loading) { root.innerHTML = `<div class="sd pf"><p class="sd-empty">Loading…</p></div>`; return; }
  if (PF.view === "rates" || !PF.set?.labor) { root.innerHTML = `<div class="sd pf">${pfRatesHtml()}</div>`; return; }
  if (PF.view === "edit" && pfCur()) { root.innerHTML = `<div class="sd pf pf-ed" data-as="${PF.as}">${pfEditHtml(pfCur())}</div>`; pfLive(); return; }
  PF.view = "list"; root.innerHTML = `<div class="sd pf">${pfListHtml()}</div>`;
}
function pfListHtml() {
  const rows = PF.list.map((p) => ({ p, c: pfCalc(p), st: pfStatus(p) }));
  const today = pfToday(), in30 = hbIso(new Date(Date.now() + 30 * 864e5)), in7 = hbIso(new Date(Date.now() + 7 * 864e5));
  const ending = rows.filter((r) => r.st === "active" && pfEnd(r.p) && pfEnd(r.p) >= today && pfEnd(r.p) <= in30);
  const invDue = rows.flatMap((r) => (["signed", "active"].includes(r.st) ? pfInvoices(r.p) : []).filter((i) => !i.sent && i.d <= in7));
  const F = { open: ["In progress", (r) => !["active", "ended"].includes(r.st)], approve: ["Needs approval", (r) => ["submitted", "director"].includes(r.st)], active: ["Active", (r) => r.st === "active"], all: ["All", () => true] };
  const q = PF.q.trim().toLowerCase();
  const list = rows.filter(F[PF.f][1]).filter((r) => !q || `${pfName(r.p)} ${r.p.f?.sales} ${r.p.f?.service}`.toLowerCase().includes(q)).sort((a, b) => String(b.p.updatedAt || b.p.createdAt).localeCompare(String(a.p.updatedAt || a.p.createdAt)));
  const kpi = (n, l) => `<div class="sd-kpi hb-kpi"><b>${n}</b><span>${l}</span></div>`;
  // agreements per client (Kristin: two agreements for one client must stay visible separately)
  const byClient = {}; rows.filter((r) => ["signed", "active"].includes(r.st)).forEach((r) => { const k = (r.p.f?.client || "").trim(); if (k) (byClient[k] = byClient[k] || []).push(r); });
  const multi = Object.entries(byClient).filter(([, a]) => a.length > 1);
  const waiting = rows.filter((r) => pfNeedsApproval(r.p));
  const tabs = `<div class="pf-vtabs"><button type="button" class="${PF.lv !== "approve" ? "is-on" : ""}" data-pf-lv="all">All proposals</button><button type="button" class="${PF.lv === "approve" ? "is-on" : ""}" data-pf-lv="approve">Approvals${waiting.length ? ` <em>${waiting.length}</em>` : ""}</button></div>`;
  if (PF.lv === "approve") return pfApprovalsHtml(waiting, tabs);
  return `${tabs}<header class="sd-head"><div><h1 class="hero-title">Proposal Pro Forma</h1><p class="hero-sub">Price a client, get it approved, send the contract and keep everyone on the same page.</p></div>
      <div class="hb-headr">${PF.list.some((p) => !p.sample && !p.pd?.id) ? `<button type="button" class="btn btn-ghost" data-pf-linkopen>${svgI('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>', 16)}Link to Pipedrive</button>` : ""}${state.isSuper ? `<button type="button" class="btn btn-ghost" data-pf-rates>${svgI('<path d="M4 6h16M4 12h10M4 18h6"/>', 16)}Rates</button>` : ""}<button type="button" class="btn btn-primary" data-pf-new>${svgI('<path d="M12 5v14M5 12h14"/>', 16)}New proposal</button></div></header>
    ${PF.link ? pfLinkHtml() : ""}
    <section class="sd-kpis">${kpi(rows.filter((r) => ["submitted", "director"].includes(r.st)).length, "Waiting for approval")}${kpi(rows.filter((r) => ["ceo", "contract"].includes(r.st)).length, "Contracts to send or out")}${kpi(rows.filter((r) => r.st === "active").length, "Active agreements")}${kpi(ending.length, "Ending in 30 days")}${kpi(invDue.length, "Invoices due this week")}</section>
    <div class="sd-tools"><div class="sd-sf">${Object.entries(F).map(([k, [l, fn]]) => `<button type="button" class="sd-pbtn${PF.f === k ? " is-on" : ""}" data-pf-f="${k}">${l}<span>${rows.filter(fn).length}</span></button>`).join("")}</div>
      <label class="sd-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 16)}<input id="pf-q" type="search" placeholder="Search clients…" value="${esc(PF.q)}" autocomplete="off" /></label></div>
    <section class="sd-card sd-wide">${list.length ? `<div class="sd-tablewrap"><table class="sd-table pf-table"><thead><tr><th>Client</th><th>Service</th><th>Start</th><th class="hb-r">Hrs / week</th><th class="hb-r">Months</th><th class="hb-r">Per month</th><th class="hb-r">GP %</th><th class="hb-r">Net %</th><th>Status</th></tr></thead><tbody>
      ${list.map(({ p, c, st }) => { const ck = pfChecks(p, c); const sib = pfSiblings(p).length; return `<tr data-pf-open="${esc(p.id)}" tabindex="0"><td><b>${esc(pfName(p))}</b><small class="hb-sub">${esc([p.f?.business, p.ret?.on ? "Returning client" : "", p.f?.sales, sib > 1 ? `${sib} versions` : ""].filter(Boolean).join(" · "))}${p.pd?.id ? ` · <span class="pf-pdtag">Pipedrive</span>` : ""}</small></td>
        <td>${esc(p.f?.service || "—")}</td><td class="sd-nowrap">${esc(pfDate(p.f?.start)) || "—"}</td><td class="hb-r">${c.hpw ? hbH(c.hpw) : "—"}</td><td class="hb-r">${c.months || "—"}</td><td class="hb-r">${c.feeMonth ? pfMoney(c.feeMonth, 0) : "—"}</td>
        <td class="hb-r ${c.gpPct !== null && c.gpPct < PF_TARGET.gp ? "is-neg" : ""}">${pfPct(c.gpPct)}</td><td class="hb-r ${c.niPct !== null && c.niPct < PF_TARGET.ni ? "is-neg" : ""}">${pfPct(c.niPct)}</td>
        <td>${sdChip(PF_ST[st][0], PF_ST[st][1])}${p.creq ? ` <button type="button" class="pf-flag is-btn" data-pf-creqid="${esc(p.id)}" title="Contract requested by ${esc(p.creq.by || "")} · ${esc(pfDate(p.creq.at))}. Click to undo.">${svgI('<path d="M5 21V4h11l-1.5 4L16 12H5"/>', 12)}${pfMoney(c.feeMonth, 0)}/mo</button>` : PF_CREQ_OK.includes(st) ? ` <button type="button" class="pf-creq" data-pf-creqid="${esc(p.id)}">${svgI('<path d="M5 21V4h11l-1.5 4L16 12H5"/>', 12)}Contract Request</button>` : ""}${st === "draft" && !ck.canSubmit ? `<small class="hb-sub">${ck.miss.length} required missing</small>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<div class="pf-empty"><p>${PF.list.length ? "Nothing here." : "No proposals yet."}</p><button type="button" class="btn btn-primary" data-pf-new>Start the first one</button>${state.isOwner ? `<button type="button" class="btn btn-ghost" data-pf-rates>Import from the Excel template</button>` : ""}</div>`}</section>
    ${multi.length ? `<section class="sd-card pf-agr"><h3>Clients with more than one agreement</h3><p class="sd-cap">Each agreement keeps its own hours and months, so nobody has to dig through email to know what was sold.</p>${multi.map(([cl, a]) => `<div class="pf-agr-r"><b>${esc(cl)}</b><span>${a.map((r) => `<button type="button" data-pf-open="${esc(r.p.id)}">${hbH(r.c.hpw)} h/wk × ${r.c.months} mo · from ${esc(pfDate(r.p.f?.start))}</button>`).join("")}</span></div>`).join("")}</section>` : ""}`;
}

// Example pro forma waiting for approval (to test Aaron's view). Clearly marked; delete it like any other.
function pfSample() {
  const p = pfNew(); const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));   // next Monday
  Object.assign(p, { sample: true, group: "sample-" + p.id,
    f: { client: "Sunrise Heating & Air (EXAMPLE)", contact: "Mike", business: "Home Services", service: "Fractional", start: hbIso(d), minMonths: "3", sales: "Drew Epperson", director: "", ceo: "" },
    rev: { rate: 125, months: "", placeQty: 0, placeRate: 0, hourQty: 0, hourRate: 0, onceQty: 0, onceRate: 0, salary: "", roles: "" },
    positions: [{ title: "HVAC Service Technician", count: 2, salary: 65000 }, { title: "Customer Service Rep", count: 1, salary: 42000 }], hpw: 15,
    labor: { ...Object.fromEntries(PF_LAB.map(([k]) => [k, 0])), am: 30, php1: 34.95 },
    tech: { jeanieCalls: 100, jeanieMonths: null, geoMonths: 0, jazzMonths: 0, assessUsage: 0, assessMonths: null, phoneUsage: 0, phoneMonths: null, indeedDays: 5, indeedMonths: null },
    oh: null, rebate: 0.07,
    services: [{ name: "Recruiting Only (Full-Cycle Recruitment)", amount: "3 months", status: "todo" }, { name: "Jeanie AI", amount: "3 months", status: "todo" }, { name: "Sponsored Job Ads: Recruitment Marketing", amount: "3 months", status: "todo" }],
    specialNotes: "Client wants weekly check-ins on Mondays.",
    notes: "Example to test the approval view. Delete it when you're done.",
    flow: { submitted: { by: "Drew Epperson", at: new Date().toISOString() } } });
  const six = JSON.parse(JSON.stringify(p)); six.id = p.id + "b"; six.f.minMonths = "6"; six.hpw = 12; six.labor = { ...p.labor, am: 24, php1: 27.96 }; six.services = p.services.map((x) => ({ ...x, amount: "6 months" }));
  return [p, six];
}
async function pfAddSample() { const arr = pfSample(); for (const p of arr) { PF.list.unshift(p); PF.id = p.id; PF.dirty = true; await pfSaveNow(); } PF.lv = "approve"; PF.view = "list"; renderPf(); toast("Example added: Sunrise Heating & Air (3 and 6 months)", "var(--s-done)"); }

/* --- Aaron's approval view: everything he needs to say yes or no, on one card --- */
function pfApprovalsHtml(waiting, tabs) {
  const me = pfIsApprover();
  const card = ({ p, c }) => { const ck = pfChecks(p, c); const bad = ck.list.filter((x) => !x.ok); const sub = p.flow?.submitted;
    return `<article class="pf-ap" data-pf-card="${esc(p.id)}">
      <div class="pf-ap-h"><div><h3>${esc(pfName(p))}${p.sample ? ` <span class="pf-ex">Example</span>` : ""}</h3><small>${esc([p.f?.service, p.f?.business, p.ret?.on ? "Returning client" : ""].filter(Boolean).join(" · "))}</small></div><small>Sent by ${esc(sub?.by || p.f?.sales || "—")} · ${esc(pfDate(sub?.at))}</small></div>
      <div class="pf-ap-n"><div><span>Per month</span><b>${pfMoney(c.feeMonth, 0)}</b><small>${pfMoney(pfN(p.rev?.rate), 0)}/hr × ${hbH(c.hpw)} h/wk</small></div><div><span>Months</span><b>${c.months}</b><small>starts ${esc(pfDate(p.f?.start))}</small></div><div><span>Total revenue</span><b>${pfMoney(c.revenue, 0)}</b></div>
        <div class="${c.gpPct >= PF_TARGET.gp ? "is-ok" : "is-bad"}"><span>Gross profit</span><b>${pfPct(c.gpPct)}</b><small>needs 50%+</small></div><div class="${c.niPct >= PF_TARGET.ni ? "is-ok" : "is-bad"}"><span>Net income</span><b>${pfPct(c.niPct)}</b><small>${pfMoney(c.ni, 0)} · needs 15.5%+</small></div></div>
      ${pfSiblings(p).length > 1 ? `<p class="pf-ap-note">Other versions: ${pfSiblings(p).filter((x) => x !== p).map((x) => `${esc(pfMonthsLabel(x) || "—")} (${esc(PF_ST[pfStatus(x)][0].toLowerCase())})`).join(", ")}. Each version is approved on its own.</p>` : ""}
      ${p.specialNotes ? `<p class="pf-note-y is-ro">${esc(p.specialNotes)}</p>` : ""}
      <p class="pf-ap-d">${esc([pfPosList(p).join(", "), (p.services || []).filter((s) => s.name).map((s) => s.name.replace(/: Recruitment Marketing$/, "")).join(", ")].filter(Boolean).join(" · ") || "—")}</p>
      ${bad.length ? `<ul class="pf-checks">${bad.map((x) => `<li class="is-warn">${svgI('<path d="M12 7v6M12 16.5v.01"/>', 14)}<span>${esc(x.t)}</span></li>`).join("")}</ul>` : `<p class="pf-ap-ok">${svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14)}Meets every rule</p>`}
      <div class="pf-ap-a"><button type="button" class="pf-link" data-pf-open="${esc(p.id)}">See everything</button>${me ? `<span class="pf-ap-back" hidden><input class="pf-in" type="text" placeholder="What should change?" data-pf-backnote /><button type="button" class="btn btn-ghost" data-pf-backok="${esc(p.id)}">Send back</button></span><button type="button" class="btn btn-ghost" data-pf-backopen>Send back</button><button type="button" class="btn btn-primary" data-pf-approveid="${esc(p.id)}">Approve</button>` : `<span class="pf-wait">Only Aaron can approve</span>`}</div>
    </article>`; };
  return `${tabs}<header class="sd-head"><div><h1 class="hero-title">Approvals</h1><p class="hero-sub">${me ? "Proposals waiting for your OK. Everything you need is on each card." : "Proposals waiting for Aaron."}</p></div>${state.isOwner ? `<div class="hb-headr"><button type="button" class="btn btn-ghost" data-pf-sample>${svgI('<path d="M12 5v14M5 12h14"/>', 16)}Add an example</button></div>` : ""}</header>
    ${waiting.length ? `<div class="pf-aps">${waiting.map(card).join("")}</div>` : `<div class="sd-card pf-empty"><p>Nothing is waiting for approval.</p></div>`}`;
}

/* --- editor --- */
const pfIn = (path, val, o = {}) => `<input class="pf-in${o.cls ? " " + o.cls : ""}" ${o.type === "text" || o.type === "date" ? `type="${o.type}"` : `type="number" step="any" inputmode="decimal" min="${o.min ?? 0}"`} data-pf="${path}" value="${esc(val ?? "")}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${o.req ? " data-req" : ""} aria-label="${esc(o.label || path)}" />`;
const pfSel = (path, val, opts, o = {}) => { if (val !== "" && val !== null && val !== undefined && !opts.some((x) => String(Array.isArray(x) ? x[0] : x) === String(val))) opts = [...opts, val]; return `<select class="pf-in" data-pf="${path}"${o.req ? " data-req" : ""} aria-label="${esc(o.label || path)}"><option value="">${esc(o.ph || "Choose…")}</option>${opts.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(v) === String(val ?? "") ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`; };
const pfOut = (k, txt = "") => `<span data-pfo="${k}">${txt}</span>`;
function pfSec(id, title, sub, body, views) {
  const open = PF.open[id] !== undefined ? PF.open[id] !== false : !PF_CLOSED.includes(id);
  return `<section class="pf-sec${open ? " is-open" : ""}" data-pfv="${views}" data-sec="${id}"><button type="button" class="pf-sec-h" data-pf-sec="${id}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span>${svgI('<path d="M6 9l6 6 6-6"/>', 18)}</button><div class="pf-sec-b"><div class="pf-sec-in">${body}</div></div></section>`;
}
function pfEditHtml(p) {
  const f = p.f || {}, v = p.rev || {}, t = p.tech || {}, c = pfCalc(p), st = pfStatus(p), R = PF.set?.rates || {};
  const field = (label, html, o = {}) => `<label class="pf-f${o.req ? " is-req" : ""}${o.wide ? " is-wide" : ""}"><span>${label}${o.req ? ` <i title="Required">●</i>` : ""}${o.tip ? ` <i class="pf-tip" title="${esc(o.tip)}">i</i>` : ""}</span>${html}${o.hint ? `<small>${o.hint}</small>` : ""}</label>`;
  const x = (attr) => `<button type="button" class="hbs-cx" ${attr} aria-label="Remove" title="Remove">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 12)}</button>`;
  const shown = (val) => val !== 0 && val !== undefined && val !== null;   // "" = just added, still empty
  // 1 · Client
  const pdLink = p.pd?.id ? `<div class="pf-pdl">${svgI('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>', 14)}<span>From Pipedrive: <b>${esc(p.pd.title || "")}</b>${p.pd.stage ? ` · ${esc(p.pd.stage)}` : ""}</span>${p.links?.pipedrive ? `<a href="${esc(p.links.pipedrive)}" target="_blank" rel="noopener">Open deal</a>` : ""}<button type="button" class="pf-link" data-pf-pdclear>Change</button></div>`
    : `<div class="pf-pd"><label class="sd-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 16)}<input id="pf-pdq" type="search" placeholder="Fill from Pipedrive: search a deal or company…" autocomplete="off" /></label><div class="pf-pdr" id="pf-pdr" hidden></div></div>`;
  const posRows = pfPos(p);
  const client = `${pdLink}<div class="pf-grid pf-grid-3">
      ${field("Client name", pfIn("f.client", f.client, { type: "text", req: 1, label: "Client name" }), { req: 1 })}
      ${field("Type of business", pfSel("f.business", f.business, PF_DD.business, { req: 1 }), { req: 1 })}
      ${field("Type of service", pfSel("f.service", f.service, PF_DD.service, { req: 1 }), { req: 1 })}
      ${field("Start date", pfIn("f.start", f.start, { type: "date", req: 1 }), { req: 1 })}
      ${field("Minimum months", pfIn("f.minMonths", f.minMonths, { req: 1, ph: "3", min: PF_MINMONTHS, label: "Minimum months" }), { req: 1, hint: "3 or more" })}
      ${field("Sales person", pfSel("f.sales", f.sales, PF_DD.sales, { req: 1 }), { req: 1 })}
    </div>
    ${pfContactHtml(p)}
    <div class="pf-pos"><div class="pf-posh"><span class="pf-lbl">Position</span><span class="pf-lbl">How many</span><span class="pf-lbl">Salary (each)</span><span class="pf-lbl hb-r">Total</span></div>${posRows.map((ps, i) => `<div class="pf-posr">${pfIn(`positions.${i}.title`, ps.title, { type: "text", ph: i ? "" : "e.g. Plumbing tech", label: "Position" })}${pfIn(`positions.${i}.count`, ps.count, { cls: "is-sm", ph: "1", label: "How many" })}<input class="pf-in is-money" type="text" inputmode="numeric" data-pf-money="positions.${i}.salary" value="${esc(pfMonIn(ps.salary))}" placeholder="$65,000" aria-label="Salary" /><b class="hb-r pf-post">${pfOut("pos_" + i)}</b>${x(`data-pf-posrm="${i}"`)}</div>`).join("")}<button type="button" class="hbs-addl" data-pf-posadd>+ Add position</button>
      <div class="pf-posf"><span>Roles <b class="pf-roles-n">${pfRoles(p) || "—"}</b></span><span>Total salary cost <b>${pfOut("salaryTotal")}</b></span><span>% of total cost <b>${pfOut("pctCost")}</b></span></div></div>
    <label class="pf-tog"><input type="checkbox" data-pf="ret.on"${p.ret?.on ? " checked" : ""} /><span>Returning / continuing client</span></label>`;
  // 2 · Services (months default to the minimum months; can be changed per service)
  const svcPh = `${pfN(f.minMonths) || PF_MINMONTHS} months`;
  const svc = `<div class="pf-svc">${(p.services || []).map((s, i) => `<div class="pf-svcr">${pfSel(`services.${i}.name`, s.name, PF_DD.offerings.filter((o) => o !== "Special Notes"), { ph: "Choose a service…" })}${pfIn(`services.${i}.amount`, s.amount, { type: "text", ph: svcPh, label: "Months or $" })}
      <span class="pf-seg" data-pfv="full am dir">${[["todo", "To do"], ["done", "Done"]].map(([k, l]) => `<button type="button" class="${((s.status === "done" ? "done" : "todo")) === k ? "is-on is-" + k : ""}" data-pf-svcst="${i}:${k}">${l}</button>`).join("")}</span>${x(`data-pf-svcrm="${i}"`)}</div>`).join("")}
    <button type="button" class="hbs-addl" data-pf-svcadd>+ Add service</button>
    <label class="pf-note-y"><span>Special notes</span><textarea class="pf-in pf-ta" rows="3" data-pf="specialNotes" placeholder="Anything special the team must see (shows in yellow everywhere)">${esc(p.specialNotes || "")}</textarea></label></div>`;
  // 3 · Hours & team (only the roles that are used)
  const labRows = c.lab.filter((r) => shown(p.labor?.[r.k]));
  const labFree = c.lab.filter((r) => !shown(p.labor?.[r.k]));
  const hours = `<div class="pf-hrs">${field("Hours per week", pfIn("hpw", p.hpw, { ph: "Type hours", req: 1 }), { req: 1 })}<div class="pf-hrs-o"><span>Per month</span><b data-pfo-cls="hpm">${pfOut("hpm")}</b><small>× 4.33 · max ${PF_MAXHRS}</small></div><div class="pf-hrs-o"><span>Left to assign</span><b data-pfo-cls="unassigned">${pfOut("unassigned")}</b><small data-pfo="unhint">must be 0</small></div><div class="pf-hrs-o"><span>Team total</span><b data-pfo-cls="labHrs">${pfOut("labHrs")}</b><small>of ${PF_MAXHRS} max a month</small></div></div>
    <table class="pf-t pf-lab"><thead><tr><th>Who works it</th><th class="hb-r">Hours / month</th><th class="hb-r pf-cost">Cost</th><th></th></tr></thead><tbody>
      ${labRows.map((r) => `<tr><td>${esc(r.label)}${/^php/.test(r.k) ? ` <i class="pf-tip" title="Aaron: cannot exceed 50–55% of all work being done by PHP">i</i>` : ""}</td><td class="hb-r">${pfIn(`labor.${r.k}`, p.labor?.[r.k], { cls: "is-sm", ph: "0", label: r.label })}</td><td class="hb-r pf-cost">${pfOut("lab_" + r.k)}</td><td>${x(`data-pf-labrm="${r.k}"`)}</td></tr>`).join("") || `<tr><td colspan="4" class="pf-muted">Add who will work the hours.</td></tr>`}
    </tbody></table>
    ${labFree.length ? `<select class="pf-add" data-pf-addlab><option value="">+ Add a role…</option>${labFree.map((r) => `<option value="${r.k}">${esc(r.label)}</option>`).join("")}</select>` : ""}`;
  // 4 · Price & profit
  const showMonths = PF.moreMonths || (v.months !== "" && v.months !== null && v.months !== undefined && pfN(v.months) !== pfN(f.minMonths));
  const other = [["place", "Placement fees", "placeQty", "placeRate"], ["hour", "Other · hourly", "hourQty", "hourRate"], ["once", "Other · one time charge", "onceQty", "onceRate"]];
  const otherOn = other.filter(([, , q, r]) => shown(v[q]) || shown(v[r]));
  const techDef = [["jeanie", "Jeanie (# calls)", "jeanieCalls", "jeanieMonths", "Calls a month"], ["geo", "Geofencing", null, "geoMonths", "Months"], ["jazz", "JazzHR", null, "jazzMonths", "Months", "Kristin: the $1,000 is subtracted by Accounting on the 1st invoice to remove the JazzHR cost. JazzHR is paid for directly by the client."], ["assess", "Assessments", "assessUsage", "assessMonths", "How many"], ["phone", "Phone lists (Alesco)", "phoneUsage", "phoneMonths", "How many"], ["indeed", "Indeed paid posting", "indeedDays", "indeedMonths", "Days"]];
  const techOn = techDef.filter(([, , u, m]) => (u ? shown(t[u]) : shown(t[m])));
  const techOff = techDef.filter((d) => !techOn.includes(d));
  const mIn = (path, val) => `<input class="pf-in is-xs" type="number" step="any" data-pf="${path}" value="${esc(val ?? "")}" placeholder="${esc(String(c.months || ""))}" aria-label="Months" title="Empty = contract months" />`;
  const techTotal = (k) => (k === "indeed" ? "sourcing" : "t_" + k);
  const price = `<div class="pf-price">
      <div class="pf-price-in">${field("Rate per hour", `<span class="pf-money-in"><em>$</em>${pfIn("rev.rate", v.rate, { ph: "125" })}</span>`, { req: 1, hint: "Usually $125 or $98" })}
        <div class="pf-hrs-o"><span>Per month</span><b>${pfOut("feeMonth")}</b><small>rate × hours per month</small></div>
        <div class="pf-hrs-o"><span>Billed for</span>${showMonths ? `<span class="pf-moin">${pfIn("rev.months", v.months ?? "", { cls: "is-sm", ph: String(f.minMonths || ""), label: "Months billed" })} months</span>` : `<b>${c.months || "—"} months</b><button type="button" class="pf-link" data-pf-moremonths>different?</button>`}</div>
        <div class="pf-hrs-o"><span>Management fee</span><b>${pfOut("fee")}</b></div></div>
      ${otherOn.length ? `<table class="pf-t"><thead><tr><th>Other revenue</th><th class="hb-r">Qty</th><th class="hb-r">Rate</th><th class="hb-r">Total</th><th></th></tr></thead><tbody>${otherOn.map(([k, l, q, r]) => `<tr><td>${l}</td><td class="hb-r">${pfIn("rev." + q, v[q], { cls: "is-sm", ph: "0" })}</td><td class="hb-r">${pfIn("rev." + r, v[r], { cls: "is-sm", ph: "0" })}</td><td class="hb-r">${pfOut(k === "place" ? "place" : k === "hour" ? "hourly" : "once")}</td><td>${x(`data-pf-othrm="${q}|${r}"`)}</td></tr>`).join("")}</tbody></table>` : ""}
      <table class="pf-t pf-cost"><thead><tr><th>Technology & sourcing</th><th class="hb-r">Usage</th><th class="hb-r">Months</th><th class="hb-r">Total</th><th></th></tr></thead><tbody>
        ${techOn.map(([k, l, u, m, ul, tip]) => `<tr><td>${l}${tip ? ` <i class="pf-tip" title="${esc(tip)}">i</i>` : ""}</td><td class="hb-r">${u ? pfIn("tech." + u, t[u], { cls: "is-xs", ph: "0", label: ul }) : `<span class="pf-muted">${k === "jazz" ? "Yearly" : "Monthly"}</span>`}</td><td class="hb-r">${u ? mIn("tech." + m, t[m]) : pfIn("tech." + m, t[m], { cls: "is-xs", ph: "0", label: "Months" })}</td><td class="hb-r">${pfOut(techTotal(k))}</td><td>${x(`data-pf-techrm="${u || ""}|${m}"`)}</td></tr>`).join("") || `<tr><td colspan="5" class="pf-muted">None</td></tr>`}
      </tbody></table>
      <div class="pf-adds">${techOff.length ? `<select class="pf-add pf-cost" data-pf-addtech><option value="">+ Technology or sourcing…</option>${techOff.map(([k, l, u, m]) => `<option value="${u || ""}|${m}">${l}</option>`).join("")}</select>` : ""}</div>
      <table class="pf-t pf-pl pf-cost"><tbody>
        <tr><td>Total revenue</td><td class="hb-r">${pfOut("revenue")}</td></tr>
        <tr><td>Cost of sales <small>team + technology + sourcing</small></td><td class="hb-r">− ${pfOut("cos")}</td></tr>
        <tr class="pf-tot"><td>Gross profit</td><td class="hb-r">${pfOut("gp")} · <b data-pfo-cls="gpPct">${pfOut("gpPct")}</b></td></tr>
        <tr><td>Overhead <small>${pfPct(c.ohPct, 0)} of revenue · set in Rates</small></td><td class="hb-r">− ${pfOut("oh")}</td></tr>
        <tr><td>Rebates & commission <span class="pf-pctin"><input class="pf-in is-xs" type="number" step="0.1" min="0" inputmode="decimal" data-pf-pct="rebate" value="${esc(p.rebate === null || p.rebate === undefined || p.rebate === "" ? "" : Number((pfN(p.rebate) * 100).toFixed(2)))}" placeholder="${esc(String(Number((pfN(R.rebate) * 100).toFixed(2)) || 6))}" aria-label="Rebates and commission %" /><em>%</em></span> <small>of the fee</small> <i class="pf-tip" title="Drew's commission, plus CertainPath / Nexstar rebates for leads they send">i</i></td><td class="hb-r">− ${pfOut("rebate")}</td></tr>
        <tr class="pf-tot is-big"><td>Net income</td><td class="hb-r">${pfOut("ni")} · <b data-pfo-cls="niPct">${pfOut("niPct")}</b></td></tr>
      </tbody></table></div>`;
  // Returning / continuing client: its own section (where "Emails to send" was), only when the box is checked
  const ret = `<div class="pf-grid pf-grid-3">${field("Returning client · select type", pfSel("ret.type", p.ret?.type, PF_DD.returnType), { hint: "Email notification, addendum or contract" })}${field("Date of last contract", pfIn("ret.last", p.ret?.last, { type: "date" }))}${field("Additional services", pfIn("ret.extra", p.ret?.extra, { type: "text", ph: "Optional" }))}</div>
      <div class="pf-lang"><div class="pf-lang-h"><span>Language for returning clients <small>To be completed by VP Operations · months and dollars spelled out so the client can't say they didn't agree</small></span><span><button type="button" class="btn btn-ghost" data-pf-langgen>Write it for me</button><button type="button" class="btn btn-ghost" data-pf-copy>Copy</button></span></div>
      <textarea class="pf-in pf-ta" rows="8" data-pf="ret.text" placeholder="Choose the type, then “Write it for me”. Edit anything before sending.">${esc(p.ret?.text || "")}</textarea></div>`;
  // Months: hours to schedule + invoices in one table
  const inv = pfInvoices(p), today = pfToday();
  const months = inv.length ? `<p class="sd-cap">Put one month at a time in the scheduler. Invoices go out on the start date and the same day each month, due in 14 days. Minimum term ends ${esc(pfDate(pfEnd(p)) || "—")}.</p>
    <table class="pf-t pf-mo"><thead><tr><th>Month</th><th class="hb-r">Hours</th><th>Invoice</th><th class="hb-r pf-money">Amount</th><th>Sent</th><th>Paid</th></tr></thead><tbody>${inv.map((m) => `<tr class="${m.d <= today && pfAddMonths(m.d, 1) > today ? "is-cur" : ""}${!m.sent && m.d <= today ? " is-late" : ""}"><td><b>${m.i + 1}</b> <small>${esc(pfDate(m.d))}</small></td><td class="hb-r">${hbH(c.hpm)} <small>${hbH(c.hpw)}/wk</small></td><td><small>due ${esc(pfDate(m.due))}</small></td><td class="hb-r pf-money">${pfMoney(m.amt)}</td>
      <td><button type="button" class="pf-chk${m.sent ? " is-on" : ""}" data-pf-inv="${m.d}:sent">${m.sent ? `✓ ${esc(pfDate(m.sent).replace(/, \d{4}$/, ""))}` : "Sent?"}</button></td><td><button type="button" class="pf-chk${m.paid ? " is-on" : ""}" data-pf-inv="${m.d}:paid">${m.paid ? `✓ ${esc(pfDate(m.paid).replace(/, \d{4}$/, ""))}` : "Paid?"}</button></td></tr>`).join("")}</tbody></table>`
    : `<p class="sd-cap">Add the start date, months and hours per week to see each month.</p>`;
  // Emails as tabs
  const tab = PF.mail || "team";
  const mail = `<div class="pf-mtabs"><button type="button" class="${tab === "team" ? "is-on" : ""}" data-pf-mtab="team">For everyone</button><button type="button" class="${tab === "dir" ? "is-on" : ""}" data-pf-mtab="dir" data-pfv="full dir">Pricing · directors only</button><button type="button" class="btn btn-ghost" data-pf-copymail="${tab}">Copy</button></div>
    <p class="sd-cap">${tab === "team" ? "Holly, Jeff, account managers, recruiters and Jacqueline." : "Directors and the contract request group. Aaron doesn't want this shared with account managers."}</p><pre class="pf-pre" id="pf-mail-${tab}">${esc(tab === "team" ? pfMailTeam(p, c) : pfMailDir(p, c))}</pre>`;
  const retSec = `${ret}<h4 class="pf-subh">Emails to send</h4>${mail}`;
  const openA = (u) => (/^https?:\/\//.test(u || "") ? ` <a class="pf-open" href="${esc(u)}" target="_blank" rel="noopener">Open</a>` : "");
  const links = `<div class="pf-grid pf-grid-2">${field(`Client folder${openA(p.links?.client)}`, pfIn("links.client", p.links?.client, { type: "text", ph: "Filled from Pipedrive" }))}${field(`Pipedrive deal${openA(p.links?.pipedrive)}`, pfIn("links.pipedrive", p.links?.pipedrive, { type: "text", ph: "Filled from Pipedrive" }))}</div>
    ${field("Notes", `<textarea class="pf-in pf-ta" rows="3" data-pf="notes" placeholder="Anything the team should know">${esc(p.notes || "")}</textarea>`, { wide: 1 })}`;
  // header: one next-step button + progress strip
  const fl = p.flow || {}, nextI = PF_STEPS.findIndex(([k]) => !fl[k]), next = PF_STEPS[nextI];
  const NEXT = { submitted: "Submit for approval", director: "Approve as director", ceo: "Approve as CEO", contract: "Contract sent", signed: "Client signed", active: "Invoiced & scheduled" };
  const lastDone = [...PF_STEPS].reverse().find(([k]) => fl[k]);
  const strip = `<div class="pf-strip">${PF_STEPS.map(([k, l], i) => `<span class="${fl[k] ? "is-done" : i === nextI ? "is-next" : ""}" title="${esc(fl[k] ? `${l}: ${fl[k].by || ""} · ${pfDate(fl[k].at)}` : l)}"><i>${fl[k] ? svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 11) : i + 1}</i><b>${l.replace(" / Ops", "").replace(" / Controller", "")}</b>${fl[k] ? `<small>${esc((fl[k].by || "").split(" ")[0])} · ${esc(pfDate(fl[k].at).replace(/, \d{4}$/, ""))}</small>` : ""}</span>`).join("")}
    ${lastDone ? `<button type="button" class="pf-link" data-pf-undo="${lastDone[0]}">Undo last step</button>` : ""}${fl.active ? `<button type="button" class="pf-link" data-pf-end>${fl.ended ? "Reopen agreement" : "Mark ended"}</button>` : ""}</div>`;
  const chk = pfChecks(p, c), bad = chk.list.filter((k) => !k.ok);
  const AS = [["full", "Everything"], ["sales", "Sales"], ["dir", "Directors"], ["am", "Account managers"], ["acct", "Accounting"]];
  return `<header class="pf-top"><button type="button" class="hcard-btn" data-pf-back aria-label="Back to the list">${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}</button>
      <div class="pf-top-t"><h1>${esc(f.client ? pfName(p) : "New Proposal Pro Forma")}</h1><span>${sdChip(PF_ST[st][0], PF_ST[st][1])}${p.creq ? `<button type="button" class="pf-flag is-btn" data-pf-creq title="Contract requested by ${esc(p.creq.by || "")} · ${esc(pfDate(p.creq.at))}. Click to undo.">${svgI('<path d="M5 21V4h11l-1.5 4L16 12H5"/>', 12)}Contract requested · ${pfMoney(c.feeMonth, 0)}/mo</button>` : `<button type="button" class="pf-creq${PF_CREQ_OK.includes(st) ? " is-ready" : ""}" data-pf-creq${PF_CREQ_OK.includes(st) ? "" : ` disabled title="Opens once Aaron approves"`}>${svgI(PF_CREQ_OK.includes(st) ? '<path d="M5 21V4h11l-1.5 4L16 12H5"/>' : '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 12)}Contract Request${PF_CREQ_OK.includes(st) ? "" : " · after approval"}</button>`}<em id="pf-saved" class="pf-saved">Saved</em></span></div>
      <div class="pf-top-r">${next && !fl.ended ? (["director", "ceo"].includes(next[0]) ? (pfIsApprover() ? `<button type="button" class="btn btn-ghost" data-pf-sendback>Send back</button><button type="button" class="btn btn-primary" data-pf-approve>Approve</button>` : `<span class="pf-wait">Waiting for Aaron's approval</span>`) : `<button type="button" class="btn btn-primary" data-pf-step="${next[0]}">${NEXT[next[0]]}</button>`) : ""}
        <label class="pf-assel"><span>View as</span><select data-pf-assel>${AS.map(([k, l]) => `<option value="${k}"${PF.as === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <button type="button" class="hcard-btn pf-csvb" data-pf-csv title="Download CSV (the numbers)" aria-label="Download CSV">CSV</button>
        <button type="button" class="hcard-btn" data-pf-xlsx title="Download Excel (same layout and formulas)" aria-label="Download Excel">${svgI('<path d="M12 4v12M7.5 11.5L12 16l4.5-4.5"/><path d="M4 18v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1"/>', 16)}</button>
        <button type="button" class="hcard-btn pf-del" data-pf-del title="Delete" aria-label="Delete">${svgI('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 16)}</button></div></header>
    ${strip}
    ${pfVTabsHtml(p)}
    ${PF.backOpen && pfNeedsApproval(p) ? `<div class="pf-backbar"><input class="pf-in" id="pf-backnote" type="text" placeholder="What should change? (optional)" /><button type="button" class="btn btn-ghost" data-pf-backcancel>Cancel</button><button type="button" class="btn btn-primary" data-pf-backsend>Send back</button></div>` : ""}
    ${p.back ? `<p class="pf-back">${svgI('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-1"/>', 15)}<span><b>Sent back by ${esc(p.back.by)} · ${esc(pfDate(p.back.at))}</b>${p.back.note ? ` “${esc(p.back.note)}”` : ""} Fix it and submit again.</span></p>` : ""}
    ${st !== "draft" && st !== "active" && st !== "ended" ? `<p class="pf-lock">${svgI('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 15)}Submitted. If you change the numbers, the approvals should be done again.</p>` : ""}
    <div class="pf-cols"><div class="pf-main">
      ${pfSec("client", "1 · Client", "", client, "full sales dir am acct")}
      ${pfSec("svc", "2 · Services sold", "", svc, "full sales dir am")}
      ${pfSec("lab", "3 · Hours & team", "", hours, "full sales dir am")}
      ${pfSec("price", "4 · Price & profit", "", price, "full sales dir acct")}
      ${pfSec("months", "Months & invoices", "Hours to schedule · invoice sent · paid", months, "full dir am acct")}
      ${p.ret?.on ? pfSec("ret", "Returning / continuing client", "Language and emails to send", retSec, "full sales dir") : ""}
      ${pfSec("links", "Links & notes", "", links, "full sales dir am acct")}
    </div>
    <aside class="pf-side" data-pfv="full sales dir"><div class="pf-sum">
      <div class="pf-sum-big"><div><span>Gross profit</span><b data-pfo-cls="gpPct">${pfOut("gpPct")}</b><small>needs 50%+</small></div><div><span>Net income</span><b data-pfo-cls="niPct">${pfOut("niPct")}</b><small>needs 15.5%+</small></div></div>
      <div class="pf-sum-r"><span>Per month</span><b>${pfOut("feeMonth")}</b></div><div class="pf-sum-r"><span>Total revenue</span><b>${pfOut("revenue")}</b></div><div class="pf-sum-r"><span>Net income</span><b>${pfOut("ni")}</b></div>
      <ul class="pf-checks" id="pf-checks">${pfChecksHtml(chk)}</ul>
    </div></aside></div>`;
}
function pfVTabsHtml(p) {
  const sib = pfSiblings(p);
  return `<div class="pf-vers"><span class="pf-vers-l">${sib.length > 1 ? "Versions" : "Version"}</span>
    ${sib.map((q) => { const c = pfCalc(q); const on = q.id === p.id; const st = pfStatus(q); return `<div class="pf-ver${on ? " is-on" : ""}">${on ? `<b class="pf-ver-b">${esc(pfMonthsLabel(q) || "Set the months")}</b>` : `<button type="button" class="pf-ver-b" data-pf-open="${esc(q.id)}">${esc(pfMonthsLabel(q) || "—")}</button>`}
      <small>${c.feeMonth ? pfMoney(c.feeMonth, 0) + "/mo · " : ""}<b class="${c.niPct !== null && c.niPct >= PF_TARGET.ni ? "is-pos" : c.niPct === null ? "" : "is-neg"}">${pfPct(c.niPct)}</b> net · ${esc(PF_ST[st][0])}</small></div>`; }).join("")}
    <button type="button" class="pf-ver-add" data-pf-vadd title="Make a copy to price different months or hours. It's approved on its own.">+ Add version</button></div>`;
}
const pfChecksHtml = (chk) => { const allOk = chk.ok; chk = { ...chk, list: chk.list.filter((x) => (x.k === "req" ? PF.tried || x.ok : x.k === "gp" || x.k === "ni" ? !x.t.includes("—") : true)) }; const bad = chk.list.filter((x) => !x.ok); return bad.length ? bad.map((x) => `<li class="${x.hard ? "is-bad" : "is-warn"}">${svgI('<path d="M12 7v6M12 16.5v.01"/>', 14)}<span>${esc(x.t)}</span></li>`).join("") : !allOk ? "" : `<li class="is-ok is-all">${svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14)}<span>Ready for approval</span></li>`; };
function pfLive() {
  const p = pfCur(); if (!p) return; const c = pfCalc(p);
  const set = (k, txt) => $$(`[data-pfo="${k}"]`).forEach((el) => { el.textContent = txt; });
  set("feeMonth", pfMoney(c.feeMonth)); set("fee", pfMoney(c.fee)); set("place", pfMoney(c.place)); set("hourly", pfMoney(c.hourly)); set("once", pfMoney(c.once)); set("revenue", pfMoney(c.revenue));
  set("salaryTotal", c.salaryTotal ? pfMoney(c.salaryTotal, 0) : "—"); set("pctCost", c.pctCost === null ? "—" : pfPct(c.pctCost, 2));
  const noHpw = !pfN(p.hpw);   // nothing to assign until hours per week is set
  set("hpm", noHpw ? "—" : pfHrs(c.hpm)); set("unassigned", noHpw ? "—" : (c.unassigned < -0.00005 ? "−" : "") + pfHrs(Math.abs(c.unassigned))); set("labHrs", pfHrs(c.labHrs));
  set("unhint", noHpw ? "Add hours per week first" : c.unassigned < -0.00005 ? "Over what was sold" : Math.abs(c.unassigned) < 0.005 ? "All assigned" : "must be 0");
  pfPos(p).forEach((x, i) => set("pos_" + i, pfN(x.salary) ? pfMoney((pfN(x.count) || 1) * pfN(x.salary), 0) : "—")); set("hoursSold", hbH(c.hoursSold)); set("labor", pfMoney(c.labor));
  c.lab.forEach((r) => { set("fte_" + r.k, r.fte ? r.fte.toFixed(3) : "—"); set("mo_" + r.k, c.months || "—"); set("lab_" + r.k, pfMoney(r.total)); });
  c.tech.forEach((x) => set("t_" + x.k, pfMoney(x.total))); set("techTotal", pfMoney(c.techTotal)); set("sourcing", pfMoney(c.sourcing));
  set("cos", pfMoney(c.cos)); set("gp", pfMoney(c.gp)); set("gpPct", pfPct(c.gpPct)); set("oh", pfMoney(c.oh)); set("rebate", pfMoney(c.rebate)); set("expenses", pfMoney(c.expenses)); set("ni", pfMoney(c.ni)); set("niPct", pfPct(c.niPct));
  const tone = (k, ok) => $$(`[data-pfo-cls="${k}"]`).forEach((el) => { el.classList.toggle("is-neg", !ok); el.classList.toggle("is-pos", ok); });
  tone("gpPct", c.gpPct !== null && c.gpPct >= PF_TARGET.gp); tone("niPct", c.niPct !== null && c.niPct >= PF_TARGET.ni);
  $$('[data-pfo-cls="unassigned"]').forEach((el) => { el.classList.toggle("is-neg", !noHpw && c.unassigned < -0.00005); el.classList.toggle("is-pos", Math.abs(c.unassigned) < 0.005 && c.hpm > 0); });   // red only when over-assigned
  $$('[data-pfo-cls="hpm"]').forEach((el) => el.classList.toggle("is-neg", c.overMax));
  $$('[data-pfo-cls="labHrs"]').forEach((el) => el.classList.toggle("is-neg", c.labHrs > PF_MAXHRS + 0.00005));
  const rn = $(".pf-roles-n"); if (rn) rn.textContent = pfRoles(p) || "—";
  const ck = $("#pf-checks"); if (ck) ck.innerHTML = pfChecksHtml(pfChecks(p, c));
  const vs = $(".pf-ver.is-on small"); if (vs) vs.innerHTML = `${c.feeMonth ? pfMoney(c.feeMonth, 0) + "/mo · " : ""}<b class="${c.niPct !== null && c.niPct >= PF_TARGET.ni ? "is-pos" : c.niPct === null ? "" : "is-neg"}">${pfPct(c.niPct)}</b> net · ${esc(PF_ST[pfStatus(p)][0])}`;
  const mt = $("#pf-mail-team"); if (mt) mt.textContent = pfMailTeam(p, c);
  const md = $("#pf-mail-dir"); if (md) md.textContent = pfMailDir(p, c);
  $$(".pf-ed [data-req]").forEach((el) => el.classList.toggle("is-empty", !String(el.value || "").trim()));
}

/* --- generated text (Language Examples tab + Kristin's contract request email) --- */
const pfSvcAmt = (p, s) => s.amount || (pfN(p.f?.minMonths) ? `${pfN(p.f.minMonths)} months` : "");
function pfServicesTxt(p) { return (p.services || []).filter((s) => s.name && s.name !== "Special Notes").map((s) => s.name.replace(/: Recruitment Marketing$/, "") + (pfSvcAmt(p, s) ? ` (${pfSvcAmt(p, s)})` : "")); }
function pfLang(p) {
  const c = pfCalc(p), f = p.f || {}, r = p.ret || {}, svc = pfServicesTxt(p);
  const fee = pfMoney(c.feeMonth, 2), mm = pfN(f.minMonths), mWord = mm === 1 ? "one-month" : mm === 2 ? "two-month" : mm === 3 ? "three-month" : `${mm}-month`;
  const first = pfFirst(p) || "[Client first name]";
  if (r.type === "Email Notification") return `Hi ${first},\nThank you for your patience while I reviewed the details of the roles.\nBased on the scope${pfPosList(p).length ? ` for ${pfPosList(p).join(", ")}` : ""}, the monthly fee would be ${fee}, with a ${mWord} minimum engagement (${mm} × ${fee} = ${pfMoney(c.feeMonth * mm)}), starting ${pfDate(f.start, true) || "[start date]"}. To provide recruiting services including ${svc.length ? svc.join(", ") : "sourcing, screening, candidate management and engagement"}. After the ${mm} month${mm === 1 ? "" : "s"}, the terms would be month to month.\nOnce I receive your email approval to proceed, I will have Accounting issue the invoice so we can begin sourcing and outreach efforts on your behalf.\nI look forward to partnering with you again. Please don't hesitate to reach out if you have any questions.\nThank you,`;
  if (r.type === "Addendum") return `ADDENDUM\nContinuation and Expansion of Services\nThis Addendum ("Addendum") is made part of and incorporated into the existing Agreement between Wynn Solutions LLC dba Hunter Recruitment Advisors and ${f.client || "[Client Name]"} dated ${pfDate(r.last, true) || "[Date of LAST CONTRACT]"}.\nBoth Parties agree to extend the scope of the existing Agreement to include ongoing and additional services as described below.\nContinued delivery of ${svc.length ? svc.join(", ") : "[Services]"} outlined in the original Agreement.\nAdditional services: ${r.extra || "None"}.\nCustomer will be charged ${fee}/mo. for all time dedicated to the services as described above, for a minimum of ${mm} month${mm === 1 ? "" : "s"} starting ${pfDate(f.start, true) || "[start date]"}.\nThe Parties agree that pricing may be adjusted if the Customer adds, removes, or modifies services. Any changes to cost will be confirmed in writing before the revised services begin.\nAll other terms of the original Agreement remain unchanged and in full effect.\n\nMonthly Invoicing\nInvoicing: Invoices will be issued on the contract start date which is due upon receipt and each month following on the same respective date with 14 calendar day terms for payment.`;
  if (r.type === "Contract") return `New contract: ${f.client || "[Client]"} · ${f.service || ""} · ${fee} per month · minimum ${mm} months · starts ${pfDate(f.start, true) || "[start date]"}.\nServices: ${svc.join(", ") || "[Services]"}.\nSend through DocuSign.`;
  return "";
}
function pfMailTeam(p, c) {
  const f = p.f || {};
  return [`Contract request: ${pfName(p)}`, ``, `Client: ${f.client || "—"}`, `Type of business: ${f.business || "—"}`, `Type of recruiting service: ${f.service || "—"}${p.ret?.on ? " (returning client)" : ""}`, `Contract start date: ${pfDate(f.start, true) || "—"}`, `Minimum months: ${f.minMonths || "—"}`, `Hours: ${hbH(c.hpw)} per week (${hbH(Math.round(c.hpm * 100) / 100)} per month)`, `Sales person: ${f.sales || "—"}`, ``, `Positions (${pfRoles(p) || 0} roles):`, ...pfPosList(p).map((x) => `  • ${x}`), ...(!pfPosList(p).length ? ["  —"] : []), ``, `Services:`, ...((p.services || []).filter((s) => s.name).map((s) => `  • ${s.name}${pfSvcAmt(p, s) ? ` (${pfSvcAmt(p, s)})` : ""}`)), ...(p.specialNotes ? ["", `SPECIAL NOTES: ${p.specialNotes}`] : []), ...(p.notes ? ["", `Notes: ${p.notes}`] : [])].join("\n");
}
function pfMailDir(p, c) {
  return [`Pricing: ${pfName(p)}`, ``, `Monthly management fee: ${pfMoney(c.feeMonth)} (${pfMoney(pfN(p.rev?.rate))}/hr × ${hbH(Math.round(c.hpm * 100) / 100)} hrs) × ${c.months} months = ${pfMoney(c.fee)}`, ...(c.place ? [`Placement fees: ${pfMoney(c.place)}`] : []), ...(c.hourly + c.once ? [`Other: ${pfMoney(c.hourly + c.once)}`] : []), `Total revenue: ${pfMoney(c.revenue)}`, `Gross profit: ${pfMoney(c.gp)} (${pfPct(c.gpPct)})`, `Net income: ${pfMoney(c.ni)} (${pfPct(c.niPct)})`, ``, `Hours per month by role:`, ...c.lab.filter((r) => r.hrs).map((r) => `  • ${r.label}: ${hbH(r.hrs)}`)].join("\n");
}

/* --- rates (Labor Data tab + technology rates) and importing from the Excel template --- */
function pfRatesHtml() {
  const S = PF.set || {}, R = S.rates || {}, LD = S.labor || {};
  const im = PF.imp || {};
  const hasRates = Boolean(S.labor);
  const rateIn = (k, label, step) => `<label class="pf-f"><span>${label}</span><input class="pf-in" type="number" step="${step || "any"}" data-pfr="rates.${k}" value="${esc(R[k] ?? "")}" /></label>`;
  return `<header class="sd-head"><div><h1 class="hero-title">Proposal Pro Forma rates</h1><p class="hero-sub">Labor data, technology rates, overhead and profit targets. Super admins only. Saved in the database, never on GitHub.</p></div>
      ${hasRates ? `<div class="hb-headr"><button type="button" class="btn btn-ghost" data-pf-ratesback>${svgI('<path d="M15 6l-6 6 6 6"/>', 16)}Back to proposals</button></div>` : ""}</header>
    <section class="sd-card hb-import"><h3>${hasRates ? "Update from the Excel template" : "Start by importing the Excel template"}</h3>
      <p class="sd-cap">Pick “Template_Proforma_Pricing_Models.xlsx”. This reads the Labor Data tab and the rates from “Original Make Copy From”. You can also bring in the filled-in tabs (like the George Plumb examples) as pro formas.</p>
      <div class="hb-drops"><label class="hb-drop${im.ok ? " is-ok" : ""}${im.error ? " is-err" : ""}"><input type="file" accept=".xlsx,.xlsm" data-pf-file hidden /><span class="hb-drop-ico">${im.reading ? `<span class="spinner" style="display:inline-block"></span>` : svgI(im.ok ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', 20)}</span><span class="hb-drop-t"><b>Pro forma template</b><small>${esc(im.reading ? "Reading…" : im.error || im.name || "The .xlsx with the Labor Data tab")}</small></span><span class="hb-drop-btn">${im.ok ? "Change" : "Choose file"}</span></label></div>
      ${im.ok ? `<div class="pf-impl"><p><b>${Object.keys(im.parsed.labor).length}</b> labor rows · <b>${Object.keys(im.parsed.rates).length}</b> rates found.</p>${im.parsed.sheets.length ? `<p class="sd-cap">Filled-in tabs found. Tick the ones to bring in as pro formas:</p>${im.parsed.sheets.map((s, i) => `<label class="pf-tog"><input type="checkbox" data-pf-impsheet="${i}"${s.pick ? " checked" : ""} /><span>${esc(s.tab)} <small>· ${esc(s.p.f.client)}</small></span></label>`).join("")}` : ""}
        <div class="hb-imp-act"><button type="button" class="btn btn-primary" data-pf-impsave><span class="btn-text">Save</span><span class="spinner" aria-hidden="true"></span></button></div></div>` : ""}
    </section>
    ${hasRates ? `<section class="sd-card pf-rates"><h3>Labor data</h3><p class="sd-cap">Per month = salary × (1 + bonus %) × (1 + burden), ÷ 12. Holly and Jeff can't see this in the spreadsheet either.</p>
      <table class="pf-t"><thead><tr><th>Role</th><th class="hb-r">Salary</th><th class="hb-r">Bonus %</th><th class="hb-r">Burden</th><th class="hb-r">Per month</th></tr></thead><tbody>
      ${PF_LD.map(([k, n]) => { const r = LD[k] || {}; return `<tr><td>${esc(r.name || n)}</td><td class="hb-r"><input class="pf-in is-sm" type="number" step="any" data-pfr="labor.${k}.salary" value="${esc(r.salary ?? "")}" /></td><td class="hb-r"><input class="pf-in is-xs" type="number" step="any" data-pfr="labor.${k}.bonus" value="${esc(r.bonus ?? "")}" /></td><td class="hb-r"><input class="pf-in is-xs" type="number" step="any" data-pfr="labor.${k}.burden" value="${esc(r.burden ?? "")}" /></td><td class="hb-r"><b data-pfr-out="${k}">${pfMoney(pfLaborMonth(r))}</b></td></tr>`; }).join("")}</tbody></table>
      <h3>Technology, sourcing & overhead</h3><div class="pf-grid pf-grid-4">${rateIn("jeanie", "Jeanie · per call")}${rateIn("geo", "Geofencing · per month")}${rateIn("jazz", "JazzHR · per month")}${rateIn("assess", "Assessments · each")}${rateIn("phone", "Phone lists · each")}${rateIn("indeed", "Indeed · per day")}${rateIn("overhead", "Overhead · % of revenue (0.35 = 35%)")}${rateIn("rebate", "Rebates default (0.06 = 6%)")}${rateIn("gpTarget", "Gross profit target (0.50 = 50%)")}${rateIn("niTarget", "Net income target (0.155 = 15.5%)")}</div>
      <h3>Role names</h3><p class="sd-cap">Kristin: the PHP recruiter names should become levels that don't need to change. Rename them here once Holly and Jeff decide.</p>
      <div class="pf-grid pf-grid-3">${PF_LAB.map(([k, l]) => `<label class="pf-f"><span>${esc(l)}</span><input class="pf-in" type="text" data-pfr="labels.${k}" value="${esc((S.labels || {})[k] || "")}" placeholder="${esc(l)}" /></label>`).join("")}</div>
      <div class="hb-imp-act"><button type="button" class="btn btn-primary" data-pf-ratessave><span class="btn-text">Save rates</span><span class="spinner" aria-hidden="true"></span></button></div></section>` : ""}`;
}
function pfCellV(ws, a) { const v = ws.getCell(a).value; if (v && typeof v === "object") { if ("result" in v) return v.result; if (v.richText) return v.richText.map((x) => x.text).join(""); if (v.text) return v.text; if (v instanceof Date) return v; } return v; }
const pfIsF = (ws, a) => { const v = ws.getCell(a).value; return Boolean(v && typeof v === "object" && ("formula" in v || "sharedFormula" in v)); };
function pfParseTemplate(wb) {
  const ld = wb.worksheets.find((w) => /labor\s*data/i.test(w.name));
  if (!ld) return { error: `No “Labor Data” tab. Tabs found: ${wb.worksheets.map((w) => w.name).join(", ")}` };
  const labor = {};
  for (let r = 5; r <= 40; r++) {
    const name = String(pfCellV(ld, "D" + r) ?? "").trim(); if (!name) continue;
    const key = PF_LD.find(([, n]) => n.toLowerCase().replace(/\W/g, "") === name.toLowerCase().replace(/\W/g, ""))?.[0]; if (!key) continue;
    labor[key] = { name, salary: pfN(pfCellV(ld, "E" + r)), bonus: pfN(pfCellV(ld, "F" + r)), burden: pfN(pfCellV(ld, "H" + r)) };
  }
  if (!labor.recruiter) return { error: "The Labor Data tab doesn't have the usual rows (Director, Recruiter, …)." };
  const tmpl = wb.worksheets.find((w) => /original/i.test(w.name)) || wb.worksheets.find((w) => /name of client/i.test(String(pfCellV(w, "A2") ?? "")));
  const rates = {};
  if (tmpl) { const g = (a) => pfN(pfCellV(tmpl, a)); Object.assign(rates, { jeanie: g("G41"), geo: g("G42"), jazz: g("G43"), assess: g("G44"), phone: g("G45"), indeed: g("G49"), overhead: g("G58"), rebate: g("G59") }); }
  const sheets = wb.worksheets.filter((w) => w !== tmpl && w.state !== "hidden" && /name of client/i.test(String(pfCellV(w, "A2") ?? "")) && /director/i.test(String(pfCellV(w, "C26") ?? "")) && String(pfCellV(w, "D2") ?? "").trim())
    .map((w) => ({ tab: w.name.trim(), p: pfFromSheet(w), pick: true }));
  return { labor, rates, sheets };
}
function pfFromSheet(ws) {
  const g = (a) => pfCellV(ws, a), n = (a) => pfN(g(a)), s = (a) => String(g(a) ?? "").trim();
  const iso = (a) => { const v = g(a); return v instanceof Date ? hbIso(v) : ""; };
  const mo = (a) => (pfIsF(ws, a) ? null : n(a));
  const p = pfNew();
  p.f = { client: s("D2"), business: s("D3"), service: s("D4"), start: iso("D5"), minMonths: s("D6"), sales: s("D7"), director: s("D8"), ceo: s("D9") };
  p.rev = { rate: n("D12"), months: n("F12") === n("D6") ? "" : n("F12"), placeQty: n("F13"), placeRate: n("G13"), hourQty: n("F15"), hourRate: n("G15"), onceQty: n("F16"), onceRate: n("G16"), salary: n("K12") || "", roles: n("K15") || "" };
  p.positions = []; const extra = []; for (let r = 18; r <= 24; r++) { const t = s("J" + r); if (!t) continue; const x = pfPosParse(t); if (x.count !== "") p.positions.push({ ...x, salary: n("K12") || "" }); else extra.push(t); } if (!p.positions.length) p.positions = [{ title: "", count: "", salary: n("K12") || "" }];
  p.hpw = n("D23");
  PF_LAB.forEach(([k], i) => { p.labor[k] = n("D" + (26 + i)); });
  p.tech = { jeanieCalls: n("E41"), jeanieMonths: mo("F41"), geoMonths: n("F42"), jazzMonths: n("F43"), assessUsage: n("E44"), assessMonths: mo("F44"), phoneUsage: n("E45"), phoneMonths: mo("F45"), indeedDays: n("E49"), indeedMonths: mo("F49") };
  p.oh = n("G58"); p.rebate = n("G59");
  p.services = []; for (let r = 27; r <= 41; r++) { const t = s("J" + r); if (t) p.services.push({ name: t, amount: s("K" + r), status: "todo" }); } if (!p.services.length) p.services = [{ name: "", amount: "", status: "todo" }];
  const rt = s("J43"); if (PF_DD.returnType.includes(rt)) p.ret = { on: true, type: rt, last: "", extra: "", text: s("J45") };
  p.src = ws.name.trim(); p.notes = extra.join("\n");
  return p;
}
async function pfPickFile(file) {
  PF.imp = { name: file.name, reading: true }; renderPf();
  try { const ExcelJS = await loadExcel(); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const parsed = pfParseTemplate(wb); PF.imp = parsed.error ? { name: file.name, error: parsed.error } : { name: file.name, ok: true, parsed }; }
  catch (e) { console.error(e); PF.imp = { name: file.name, error: "Couldn't read that file. Is it the pro forma template?" }; }
  renderPf();
}
async function pfImpSave(btn) {
  const P = PF.imp?.parsed; if (!P) return; btn.classList.add("is-loading"); btn.disabled = true;
  const set = { ...(PF.set || {}), labor: P.labor, rates: { ...(PF.set?.rates || {}), ...P.rates }, importedAt: new Date().toISOString(), importedBy: state.user?.name || "" };
  try {
    await state.store.savePfSettings(set); PF.set = set;
    const pick = P.sheets.filter((s) => s.pick);
    pick.sort((a, b) => pfN(a.p.f.minMonths) - pfN(b.p.f.minMonths));
    const groups = new Map(); for (const s of pick) { const k = pfClientKey(s.p.f.client); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
    for (const [k, arr] of groups) {   // each tab is its own pro forma; tabs of the same client share a group (versions)
      const olds = PF.list.filter((x) => arr.some((s) => pfSrcOf(x) === s.tab) || pfSrcOf(x) === "client:" + k);
      if (olds.some((x) => x.flow && Object.keys(x.flow).length)) continue;   // already in progress: don't overwrite
      for (const o of olds) { PF.list = PF.list.filter((x) => x !== o); await state.store.deleteProforma(o.id); }
      for (const s of arr) { const q = s.p; q.group = "client:" + k; q.src = s.tab; await state.store.saveProforma(q.id, JSON.parse(JSON.stringify(q))); PF.list.push(q); }
    }
    PF.imp = null; PF.view = "list"; renderPf(); toast(`Rates saved${pick.length ? ` · ${groups.size} client${groups.size === 1 ? "" : "s"} imported (${pick.length} version${pick.length === 1 ? "" : "s"})` : ""}`, "var(--s-done)");
  } catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}
async function pfRatesSave(btn) {
  btn.classList.add("is-loading"); btn.disabled = true;
  const set = JSON.parse(JSON.stringify(PF.set || {}));
  $$("[data-pfr]").forEach((el) => { const path = el.dataset.pfr.split("."); let o = set; for (let i = 0; i < path.length - 1; i++) o = o[path[i]] = o[path[i]] || {}; o[path[path.length - 1]] = el.type === "number" ? (el.value === "" ? "" : Number(el.value)) : el.value.trim(); });
  try { await state.store.savePfSettings(set); PF.set = set; btn.classList.remove("is-loading"); btn.disabled = false; toast("Rates saved", "var(--s-done)"); }
  catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast(e?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save. Check your connection.", "#E2632B"); }
}

/* --- Excel export: the same layout and formulas as "Original Make Copy From" --- */
async function pfExport() {
  const p = pfCur(); if (!p) return; const S = PF.set || {}, R = S.rates || {}, LD = S.labor || {};
  const ExcelJS = await loadExcel(); const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Pro Forma"), ld = wb.addWorksheet("Labor Data");
  ld.getCell("E9").value = "Salary"; ld.getCell("F9").value = "Bonus %"; ld.getCell("H9").value = "Burden"; ld.getCell("I9").value = "Annual"; ld.getCell("J9").value = "Per Month";
  PF_LD.forEach(([k, n], i) => { const r = 10 + i, x = LD[k] || {}; ld.getCell("D" + r).value = x.name || n; ld.getCell("E" + r).value = pfN(x.salary); ld.getCell("F" + r).value = pfN(x.bonus); ld.getCell("H" + r).value = pfN(x.burden); ld.getCell("I" + r).value = { formula: `(E${r}*(1+F${r}))*(1+H${r})` }; ld.getCell("J" + r).value = { formula: `ROUND(I${r}/12,2)` }; });
  const f = p.f || {}, v = p.rev || {}, t = p.tech || {}, c = pfCalc(p);
  const set = (a, val) => { ws.getCell(a).value = val; };
  const F = (s) => ({ formula: s });
  set("A1", "Hunter Recruitment");
  [["A2", "Name of Client", f.client], ["A3", "Type of Business", f.business], ["A4", "Type of Recruiting Service", f.service], ["A5", "Contract Start Date", f.start ? new Date(f.start + "T12:00") : ""], ["A6", "Minimum Months for Contract", pfN(f.minMonths) || ""], ["A7", "Sales Person (Completing Proforma)", f.sales], ["A8", "Director / Ops Approved*", f.director], ["A9", "CEO / Controller Approved*", f.ceo]].forEach(([a, l, val]) => { set(a, l); set("D" + a.slice(1), val || ""); });
  set("A11", "Revenue"); set("F11", "Qty"); set("G11", "Rate"); set("H11", "Total");
  set("B12", "Monthly Management Fee"); set("D12", pfN(v.rate)); set("F12", c.months); set("G12", F("D12*D24")); set("H12", F("ROUND(F12*G12,2)"));
  set("B13", "Placement Fees"); set("F13", pfN(v.placeQty)); set("G13", pfN(v.placeRate)); set("H13", F("ROUND(F13*G13,2)"));
  set("B14", "Other"); set("C15", "Hourly"); set("F15", pfN(v.hourQty)); set("G15", pfN(v.hourRate)); set("H15", F("ROUND(F15*G15,2)"));
  set("C16", "One Time Charge"); set("F16", pfN(v.onceQty)); set("G16", pfN(v.onceRate)); set("H16", F("ROUND(F16*G16,2)"));
  set("A17", "Total Revenue"); set("H17", F("SUM(H12:H16)")); set("A18", "Gross Profit %"); set("H18", F("ROUND(H55/H17,3)")); set("A19", "Net Income"); set("H19", F("H17-H61")); set("A20", "Net Income %"); set("H20", F("ROUND(H19/H17,3)"));
  set("J12", "Salary Avg."); set("K12", pfRoles(p) ? Math.round((c.salaryTotal / pfRoles(p)) * 100) / 100 : pfN(v.salary)); set("J13", "Total Salary Recruited"); set("K13", F("K12*K15")); set("J14", "% of Total Cost"); set("K14", F("IFERROR(H17/K13,0)")); set("J15", "Roles"); set("K15", pfRoles(p));
  set("J17", "Positions:"); pfPos(p).filter((x) => x.title).slice(0, 7).forEach((x, i) => set("J" + (18 + i), `${pfN(x.count) || 1} - ${x.title}${pfN(x.salary) ? ` @ ${pfMoney(pfN(x.salary), 0)}` : ""}`));
  set("A22", "Cost of Sales"); set("B23", "Total Hours Per Week Proposed:"); set("D23", pfN(p.hpw)); set("B24", "Total Hours Per Month Expected:"); set("D24", F("4.33*D23"));
  set("B25", "Labor"); set("D25", "Hrs./Mo."); set("E25", "Qty"); set("F25", "Months"); set("H25", "Total");
  const ldRow = { acctmgr: 10, director: 11, lead: 12, recruiter: 13, coord: 14, mktg: 15, us: 16, sourcer: 17, php: 18 };
  PF_LAB.forEach(([k, l, key, mult], i) => { const r = 26 + i; set("C" + r, c.lab[i].label); set("D" + r, pfN(p.labor?.[k])); set("E" + r, F(`D${r}/173.2`)); set("F" + r, F("$F$12")); set("H" + r, F(`ROUND(E${r}*F${r}*'Labor Data'!J${ldRow[key]},2)${mult ? "*" + mult : ""}`)); });
  set("B37", "Total SG&A"); set("B38", "Total Labor - All Roles"); set("D38", F("D24-(SUM(D26:D36))")); set("F38", F("D24*F12")); set("H38", F("SUM(H26:H36)"));
  set("B40", "Technology (Specific to Project Added)"); set("E40", "Usage"); set("F40", "Months"); set("G40", "Rate"); set("H40", "Total");
  const mF = (x) => (x === null || x === undefined || x === "" ? F("$F$12") : pfN(x));
  set("C41", "Jeanie (#calls)"); set("E41", pfN(t.jeanieCalls)); set("F41", mF(t.jeanieMonths)); set("G41", pfN(R.jeanie)); set("H41", F("ROUND(E41*F41*G41,2)"));
  set("C42", "Geofencing"); set("E42", "Monthly"); set("F42", pfN(t.geoMonths)); set("G42", pfN(R.geo)); set("H42", F("ROUND(F42*G42,2)"));
  set("C43", "JazzHR (Yearly Hero Pkg Cost)"); set("E43", "Yearly"); set("F43", pfN(t.jazzMonths)); set("G43", pfN(R.jazz)); set("H43", F("ROUND(F43*G43,2)"));
  set("C44", "Assessments"); set("E44", pfN(t.assessUsage)); set("F44", mF(t.assessMonths)); set("G44", pfN(R.assess)); set("H44", F("ROUND(E44*F44*G44,2)"));
  set("C45", "Phone Lists (Alesco)"); set("E45", pfN(t.phoneUsage)); set("F45", mF(t.phoneMonths)); set("G45", pfN(R.phone)); set("H45", F("ROUND(E45*F45*G45,2)"));
  set("B46", "Total Technology"); set("H46", F("SUM(H41:H45)"));
  set("B48", "Sourcing"); set("E48", "Usage by Day"); set("F48", "Months"); set("G48", "Daily Rate"); set("H48", "Total");
  set("C49", "Indeed Job Posting"); set("E49", pfN(t.indeedDays)); set("F49", t.indeedMonths === null || t.indeedMonths === undefined || t.indeedMonths === "" ? F("F12") : pfN(t.indeedMonths)); set("G49", pfN(R.indeed)); set("H49", F("(E49*F49*G49)"));
  set("B51", "Total Sourcing"); set("H51", F("SUM(H49:H50)"));
  set("A53", "Total Cost of Sales"); set("H53", F("H38+H46+H51")); set("A55", "Gross Profit"); set("H55", F("H17-H53")); set("A56", "Gross Profit %"); set("H56", F("ROUND(H55/H17,3)"));
  set("A58", "Overhead Expenses - Current"); set("G58", c.ohPct); set("H58", F("H17*G58")); set("A59", "Rebates and Comission"); set("G59", c.rbPct); set("H59", F("H12*G59"));
  set("A61", "Total Expenses"); set("H61", F("H53+H58+H59"));
  set("J26", "Service Offering"); set("K26", "Amount if applicable (months or $)"); (p.services || []).filter((s) => s.name).slice(0, 15).forEach((s, i) => { set("J" + (27 + i), s.name); set("K" + (27 + i), s.amount || ""); });
  if (p.ret?.on) { set("K43", "Returning Continuing Clients - Select Type"); set("J43", p.ret.type || ""); set("J44", "Language for Returning Clients (to be completed by VP Operations)"); set("J45", p.ret.text || ""); }
  ["H12", "H13", "H15", "H16", "H17", "H19", "H26", "H27", "H28", "H29", "H30", "H31", "H32", "H33", "H34", "H35", "H36", "H38", "H41", "H42", "H43", "H44", "H45", "H46", "H49", "H51", "H53", "H55", "H58", "H59", "H61", "G12", "K12", "K13"].forEach((a) => { ws.getCell(a).numFmt = '"$"#,##0.00'; });
  ["H18", "H20", "H56", "G58", "G59", "K14"].forEach((a) => { ws.getCell(a).numFmt = "0.0%"; }); ws.getCell("D5").numFmt = "mm/dd/yyyy";
  ws.getColumn("A").width = 4; ws.getColumn("B").width = 4; ws.getColumn("C").width = 34; ws.getColumn("D").width = 22; ws.getColumn("H").width = 16; ws.getColumn("J").width = 44; ws.getColumn("K").width = 18; ld.getColumn("D").width = 24;
  ws.eachRow((row) => row.eachCell((cell) => { cell.font = { name: "Arial", size: 10, bold: /^[A-B]\d+$/.test(cell.address) && typeof cell.value === "string" }; }));
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.download = `Proposal Pro Forma - ${pfFileName(p)}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* --- events --- */
function pfSetPath(obj, path, val) { const k = path.split("."); let o = obj; for (let i = 0; i < k.length - 1; i++) { const nk = /^\d+$/.test(k[i + 1]) ? [] : {}; o = o[k[i]] = o[k[i]] ?? nk; } o[k[k.length - 1]] = val; }
document.addEventListener("input", (e) => {
  const el = e.target; if (!(el instanceof Element)) return;
  if (el.id === "pf-q") { const pos = el.selectionStart; PF.q = el.value; renderPf(); const i = $("#pf-q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} } return; }
  if (el.matches("[data-pfr^='labor.']")) { const k = el.dataset.pfr.split(".")[1]; const row = { salary: $(`[data-pfr="labor.${k}.salary"]`)?.value, bonus: $(`[data-pfr="labor.${k}.bonus"]`)?.value, burden: $(`[data-pfr="labor.${k}.burden"]`)?.value }; const o = $(`[data-pfr-out="${k}"]`); if (o) o.textContent = pfMoney(pfLaborMonth(row)); return; }
  if (el.id === "pf-pdq") { pdSearch(el.value); return; }
  if (el.matches(".pf-ed [data-pf-money]")) {   // salary: $ and commas while typing
    const p = pfCur(); if (!p) return; const digits = el.value.replace(/[^0-9.]/g, ""); const n = digits === "" ? "" : Number(digits);
    pfSetPath(p, el.dataset.pfMoney, n); el.value = digits === "" ? "" : "$" + Number(digits).toLocaleString("en-US", { maximumFractionDigits: 2 }) + (digits.endsWith(".") ? "." : "");
    pfLive(); pfQueueSave(); return;
  }
  if (el.matches(".pf-ed [data-pf-pct]")) {   // rebates & commission: typed as a percent
    const p = pfCur(); if (!p) return; let n = el.value === "" ? null : Number(el.value); if (n !== null && (!Number.isFinite(n) || n < 0)) { n = 0; el.value = "0"; }
    pfSetPath(p, el.dataset.pfPct, n === null ? null : n / 100); pfLive(); pfQueueSave(); return;
  }
  if (!el.matches(".pf-ed [data-pf]") || el.type === "checkbox" || el.tagName === "SELECT") return;
  const p = pfCur(); if (!p) return; const path = el.dataset.pf;
  let val = el.value; if (el.type === "number") val = val === "" ? (/Months$/.test(path) || path === "oh" ? null : "") : Number(val);
  if (el.type === "number" && typeof val === "number" && (val < 0 || !Number.isFinite(val))) { val = 0; el.value = "0"; }   // never negative
  if (/^labor\./.test(path) && typeof val === "number") {   // the whole team can't go over 65 hours a month
    const k = path.split(".")[1]; const others = PF_LAB.reduce((a, [kk]) => a + (kk === k ? 0 : pfN(p.labor?.[kk])), 0); const room = Math.max(0, PF_MAXHRS - others);
    if (val > room + 0.00005) { val = Number(room.toFixed(4)); el.value = String(val); toast(`The team can have ${PF_MAXHRS} hours a month at most`, "#E2632B"); }
  }
  pfSetPath(p, path, val);
  if (path === "f.contactName") p.f.contact = String(val || "").trim().split(/\s+/)[0] || "";
  if (path === "f.client" || path === "f.minMonths") { const h = $(".pf-top-t h1"); if (h) h.textContent = p.f?.client ? pfName(p) : "New Proposal Pro Forma"; const vb = $(".pf-ver.is-on .pf-ver-b"); if (vb) vb.textContent = pfMonthsLabel(p) || "Set the months"; }
  pfLive(); pfQueueSave();
});
document.addEventListener("change", (e) => {
  const el = e.target; if (!(el instanceof Element)) return;
  if (el.matches("[data-pf-file]") && el.files?.[0]) { pfPickFile(el.files[0]); return; }
  if (el.matches("[data-pf-impsheet]")) { const s = PF.imp?.parsed?.sheets?.[Number(el.dataset.pfImpsheet)]; if (s) s.pick = el.checked; return; }
  if (el.matches(".pf-ed [data-pf-ended]")) { const p = pfCur(); p.flow = p.flow || {}; if (el.checked) p.flow.ended = { by: state.user?.name || "", at: new Date().toISOString() }; else delete p.flow.ended; pfQueueSave(); pfRerender(); return; }
  if (el.matches("[data-pf-linkpick]")) { PF.link.picks[el.dataset.pfLinkpick] = el.value ? Number(el.value) : ""; const n = Object.values(PF.link.picks).filter(Boolean).length; const b = $("[data-pf-linkgo]"); if (b) { b.textContent = `Link ${n}`; b.disabled = !n; } const c = $(".pf-link-a .sd-cap"); if (c) c.textContent = `${n} of ${pfLinkGroups().length} will be linked`; return; }
  if (el.matches("[data-pf-assel]")) { PF.as = el.value; const ed = $(".pf-ed"); if (ed) ed.dataset.as = PF.as; return; }
  if (el.matches("[data-pf-addlab], [data-pf-addoth], [data-pf-addtech]") && el.value) {
    const p = pfCur(); if (!p) return;
    if (el.matches("[data-pf-addlab]")) { p.labor[el.value] = ""; pfQueueSave(); pfRerender(); setTimeout(() => $(`[data-pf="labor.${el.value}"]`)?.focus(), 30); return; }
    if (el.matches("[data-pf-addoth]")) { const [q, r] = el.value.split("|"); p.rev[q] = ""; p.rev[r] = ""; pfQueueSave(); pfRerender(); setTimeout(() => $(`[data-pf="rev.${q}"]`)?.focus(), 30); return; }
    const [u, m] = el.value.split("|"); if (u) p.tech[u] = ""; else p.tech[m] = ""; pfQueueSave(); pfRerender(); setTimeout(() => $(`[data-pf="tech.${u || m}"]`)?.focus(), 30); return;
  }
  if (!el.matches(".pf-ed [data-pf]")) return;
  const p = pfCur(); if (!p) return; const path = el.dataset.pf;
  if (path === "f.minMonths" && el.value !== "" && pfN(el.value) < PF_MINMONTHS) { el.value = String(PF_MINMONTHS); p.f.minMonths = PF_MINMONTHS; toast(`Minimum months can't be less than ${PF_MINMONTHS}`, "#E2632B"); pfLive(); pfQueueSave(); pfRerender(); return; }
  if (path === "f.minMonths") { pfRerender(); return; }
  if (/^services\.\d+\.name$/.test(path) && el.value) { const i = Number(path.split(".")[1]); pfSetPath(p, path, el.value); if (!p.services[i].amount && pfN(p.f?.minMonths)) p.services[i].amount = `${pfN(p.f.minMonths)} months`; pfQueueSave(); pfRerender(); return; }
  if (el.type === "checkbox") { pfSetPath(p, path, el.checked); if (path === "ret.on" && el.checked) PF.open.ret = true; pfQueueSave(); pfRerender(); return; }
  if (el.tagName === "SELECT") { const val = path === "rebate" || path === "oh" ? (el.value === "" ? null : Number(el.value)) : el.value; pfSetPath(p, path, val); pfLive(); pfQueueSave(); }
});
function pfRerender() { const y = window.scrollY; renderPf(); window.scrollTo(0, y); }
async function pfCopy(txt) { try { await navigator.clipboard.writeText(txt); toast("Copied", "var(--s-done)"); } catch { toast("Couldn't copy. Select the text and copy it.", "#E2632B"); } }
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#pf-root")) return;
  const cq = t.closest("[data-pf-creqid]"); if (cq) { e.stopPropagation(); const q = PF.list.find((x) => x.id === cq.dataset.pfCreqid); if (!q) return; if (q.creq) delete q.creq; else q.creq = { by: state.user?.name || "", at: new Date().toISOString(), feeMonth: pfCalc(q).feeMonth }; PF.id = q.id; PF.dirty = true; pfSaveNow(); renderPf(); toast(q.creq ? `Contract requested: ${pfName(q)}` : "Contract request removed", "var(--s-done)"); return; }
  const pdp = t.closest("[data-pd-pick]"); if (pdp) { pdApply(pfCur(), Number(pdp.dataset.pdPick)); return; }
  if (t.closest("[data-pf-new]")) { const p = pfNewV(); PF.list.unshift(p); PF.id = p.id; PF.view = "edit"; PF.open = { client: true, svc: false, lab: false, price: false, ret: true }; PF.tried = false; PF.moreMonths = false; renderPf(); window.scrollTo(0, 0); setTimeout(() => $('[data-pf="f.client"]')?.focus(), 50); return; }
  const op = t.closest("[data-pf-open]"); if (op) { PF.editContact = false; PF.id = op.dataset.pfOpen; PF.view = "edit"; PF.open = {}; PF.moreMonths = false; PF.tried = false; PF.backOpen = false; renderPf(); window.scrollTo(0, 0); return; }
  if (t.closest("[data-pf-back]")) { const p = pfCur(); if (p && pfIsEmpty(p)) { clearTimeout(PF.timer); PF.dirty = false; PF.list = PF.list.filter((x) => x !== p); state.store.deleteProforma(p.id).catch(() => {}); } else pfSaveNow(); PF.view = "list"; renderPf(); return; }
  if (t.closest("[data-pf-linkopen]")) { PF.link = { picks: {} }; renderPf(); return; }
  if (t.closest("[data-pf-linkclose]")) { PF.link = null; renderPf(); return; }
  if (t.closest("[data-pf-linkgo]")) { pfLinkGo(t.closest("[data-pf-linkgo]")); return; }
  if (t.closest("[data-pf-rates]")) { PF.view = "rates"; PF.imp = null; renderPf(); return; }
  if (t.closest("[data-pf-ratesback]")) { PF.view = "list"; renderPf(); return; }
  if (t.closest("[data-pf-impsave]")) { pfImpSave(t.closest("[data-pf-impsave]")); return; }
  if (t.closest("[data-pf-ratessave]")) { pfRatesSave(t.closest("[data-pf-ratessave]")); return; }
  if (t.closest("[data-pf-sample]")) { if (state.isOwner) pfAddSample(); return; }
  const lv = t.closest("[data-pf-lv]"); if (lv) { PF.lv = lv.dataset.pfLv; renderPf(); return; }
  const apid = t.closest("[data-pf-approveid]"); if (apid) { const q = PF.list.find((x) => x.id === apid.dataset.pfApproveid); if (q && pfIsApprover()) { PF.id = q.id; pfApprove(q); pfQueueSave(); pfSaveNow(); renderPf(); toast(`${pfName(q)} approved`, "var(--s-done)"); } return; }
  if (t.closest("[data-pf-backopen]")) { const card = t.closest(".pf-ap"); card.querySelector(".pf-ap-back").hidden = false; t.closest("[data-pf-backopen]").hidden = true; card.querySelector("[data-pf-backnote]").focus(); return; }
  const bk = t.closest("[data-pf-backok]"); if (bk) { const q = PF.list.find((x) => x.id === bk.dataset.pfBackok); if (q && pfIsApprover()) { PF.id = q.id; pfSendBack(q, bk.closest(".pf-ap").querySelector("[data-pf-backnote]").value.trim()); pfQueueSave(); pfSaveNow(); renderPf(); toast("Sent back", "var(--s-done)"); } return; }
  const fl = t.closest("[data-pf-f]"); if (fl) { PF.f = fl.dataset.pfF; renderPf(); return; }
  const sec = t.closest("[data-pf-sec]"); if (sec) { const k = sec.dataset.pfSec; const el = sec.closest(".pf-sec"); PF.open[k] = !el.classList.contains("is-open"); el.classList.toggle("is-open", PF.open[k]); return; }
  const as = t.closest("[data-pf-as]"); if (as) { PF.as = as.dataset.pfAs; const ed = $(".pf-ed"); if (ed) ed.dataset.as = PF.as; $$("[data-pf-as]").forEach((b) => b.classList.toggle("is-on", b === as)); return; }
  if (t.closest("[data-pf-csv]")) { const q = pfCur(); if (q) pfCsvDownload(q); return; }
  if (t.closest("[data-pf-xlsx]")) { pfSaveNow(); pfExport().catch((er) => { console.error(er); toast("Couldn't build the Excel file.", "#E2632B"); }); return; }
  const p = pfCur(); if (!p) return;
  if (t.closest("[data-pf-del]")) { if (!confirmDel(t.closest("[data-pf-del]"))) return; state.store.deleteProforma(p.id).then(() => { PF.list = PF.list.filter((x) => x.id !== p.id); PF.view = "list"; PF.dirty = false; renderPf(); toast("Pro forma deleted", "var(--s-done)"); }).catch((er) => { console.error(er); toast("Couldn't delete it.", "#E2632B"); }); return; }
  const lr = t.closest("[data-pf-labrm]"); if (lr) { p.labor[lr.dataset.pfLabrm] = 0; pfQueueSave(); pfRerender(); return; }
  const or = t.closest("[data-pf-othrm]"); if (or) { const [q, r] = or.dataset.pfOthrm.split("|"); p.rev[q] = 0; p.rev[r] = 0; pfQueueSave(); pfRerender(); return; }
  const tr = t.closest("[data-pf-techrm]"); if (tr) { const [u, m] = tr.dataset.pfTechrm.split("|"); if (u) { p.tech[u] = 0; p.tech[m] = null; } else p.tech[m] = 0; pfQueueSave(); pfRerender(); return; }
  if (t.closest("[data-pf-moremonths]")) { PF.moreMonths = true; pfRerender(); setTimeout(() => $('[data-pf="rev.months"]')?.focus(), 30); return; }
  const mt = t.closest("[data-pf-mtab]"); if (mt) { PF.mail = mt.dataset.pfMtab; pfRerender(); return; }
  if (t.closest("[data-pf-end]")) { p.flow = p.flow || {}; if (p.flow.ended) delete p.flow.ended; else p.flow.ended = { by: state.user?.name || "", at: new Date().toISOString() }; pfQueueSave(); pfRerender(); return; }
  if (t.closest("[data-pf-vadd]")) {   // a new version = a copy of this pro forma, approved on its own
    pfSaveNow(); const q = JSON.parse(JSON.stringify(p)); q.id = "pf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); q.group = pfGroup(p);
    q.flow = {}; q.inv = {}; delete q.back; delete q.creq; delete q.sum; delete q.sample; q.createdAt = new Date().toISOString(); q.createdBy = state.user?.name || ""; q.f.minMonths = ""; q.rev.months = ""; q.f.director = ""; q.f.ceo = "";
    PF.list.push(q); PF.id = q.id; PF.dirty = true; pfSaveNow(); PF.open = { client: true }; pfRerender(); setTimeout(() => $('[data-pf="f.minMonths"]')?.focus(), 40); toast("Copied. Set the months for this version.", "var(--s-done)"); return;
  }
  if (t.closest("[data-pf-creq]")) {   // Contract Request: green flag (sending the monthly $ to Pipedrive comes later, read-only for now)
    if (p.creq) delete p.creq; else { if (!["ceo", "contract", "signed", "active"].includes(pfStatus(p))) { toast("Available once it's approved", "#E2632B"); return; } p.creq = { by: state.user?.name || "", at: new Date().toISOString(), feeMonth: pfCalc(p).feeMonth }; }
    pfQueueSave(); pfRerender(); return;
  }
  if (t.closest("[data-pf-ctedit]")) { PF.editContact = true; pfRerender(); setTimeout(() => $('[data-pf="f.contactName"]')?.focus(), 30); return; }
  if (t.closest("[data-pf-ctdone]")) { PF.editContact = false; pfRerender(); return; }
  if (t.closest("[data-pf-pdclear]")) { delete p.pd; pfQueueSave(); pfRerender(); setTimeout(() => $("#pf-pdq")?.focus(), 30); return; }
  if (t.closest("[data-pf-posadd]")) { p.positions = [...pfPos(p), { title: "", count: "", salary: "" }]; pfQueueSave(); pfRerender(); setTimeout(() => $(`[data-pf="positions.${p.positions.length - 1}.title"]`)?.focus(), 30); return; }
  const prm = t.closest("[data-pf-posrm]"); if (prm) { p.positions = pfPos(p); p.positions.splice(Number(prm.dataset.pfPosrm), 1); if (!p.positions.length) p.positions = [{ title: "", count: "", salary: "" }]; pfQueueSave(); pfRerender(); return; }
  if (t.closest("[data-pf-svcadd]")) { p.services = [...(p.services || []), { name: "", amount: pfN(p.f?.minMonths) ? `${pfN(p.f.minMonths)} months` : "", status: "todo" }]; pfQueueSave(); pfRerender(); return; }
  const srm = t.closest("[data-pf-svcrm]"); if (srm) { p.services.splice(Number(srm.dataset.pfSvcrm), 1); if (!p.services.length) p.services = [{ name: "", amount: "", status: "todo" }]; pfQueueSave(); pfRerender(); return; }
  const sst = t.closest("[data-pf-svcst]"); if (sst) { const [i, k] = sst.dataset.pfSvcst.split(":"); p.services[Number(i)].status = k; p.services[Number(i)].statusBy = state.user?.name || ""; p.services[Number(i)].statusAt = new Date().toISOString(); pfQueueSave(); pfRerender(); return; }
  if (t.closest("[data-pf-langgen]")) { if (!p.ret?.type) { toast("Choose the returning client type first", "#E2632B"); return; } p.ret.text = pfLang(p); pfQueueSave(); pfRerender(); return; }
  const cp = t.closest("[data-pf-copy]"); if (cp) { pfCopy(p.ret?.text || ""); return; }
  const cm = t.closest("[data-pf-copymail]"); if (cm) { pfCopy(cm.dataset.pfCopymail === "team" ? pfMailTeam(p, pfCalc(p)) : pfMailDir(p, pfCalc(p))); return; }
  if (t.closest("[data-pf-approve]")) { if (pfIsApprover()) { pfApprove(p); pfQueueSave(); pfRerender(); toast("Approved", "var(--s-done)"); } return; }
  if (t.closest("[data-pf-sendback]")) { if (!pfIsApprover()) return; PF.backOpen = true; pfRerender(); setTimeout(() => $("#pf-backnote")?.focus(), 30); return; }
  if (t.closest("[data-pf-backcancel]")) { PF.backOpen = false; pfRerender(); return; }
  if (t.closest("[data-pf-backsend]")) { if (!pfIsApprover()) return; pfSendBack(p, ($("#pf-backnote")?.value || "").trim()); PF.backOpen = false; pfQueueSave(); pfRerender(); toast("Sent back", "var(--s-done)"); return; }
  const stp = t.closest("[data-pf-step]"); if (stp) {
    const k = stp.dataset.pfStep;
    if (k === "submitted") { const ck = pfChecks(p, pfCalc(p)); if (!ck.canSubmit) { PF.tried = true; toast(`Fill these first: ${ck.miss.slice(0, 3).join(", ")}${ck.miss.length > 3 ? "…" : ""}`, "#E2632B"); PF.open.client = true; pfRerender(); return; } }
    if (k === "director") p.f.director = state.user?.name || "";   // the approver is whoever clicks
    if (k === "ceo") p.f.ceo = state.user?.name || "";
    if (k === "submitted") delete p.back;
    p.flow = p.flow || {}; p.flow[k] = { by: state.user?.name || "", at: new Date().toISOString() }; pfQueueSave(); pfRerender();
    if (k === "submitted") { pfCsvDownload(p); toast("Submitted. A CSV copy was downloaded.", "var(--s-done)"); }
    return;
  }
  const un = t.closest("[data-pf-undo]"); if (un) { const i = PF_STEPS.findIndex((s) => s[0] === un.dataset.pfUndo); PF_STEPS.slice(i).forEach(([k]) => delete p.flow[k]); delete p.flow.ended; pfQueueSave(); pfRerender(); return; }
  const iv = t.closest("[data-pf-inv]"); if (iv) { const [d, k] = iv.dataset.pfInv.split(":"); p.inv = p.inv || {}; p.inv[d] = p.inv[d] || {}; p.inv[d][k] = p.inv[d][k] ? "" : pfToday(); pfQueueSave(); pfRerender(); }
});
/* --- Pipedrive (READ ONLY): a copy of the deals made by the GitHub Action "Pipedrive sync". Nothing is written to Pipedrive. --- */
const PD = { loaded: false, loading: null, deals: [], meta: null };
function pdDemo() {
  const today = new Date().toISOString().slice(0, 10);
  return { meta: { domain: "hunterrecruitment", lastRun: new Date().toISOString(), count: 3 }, deals: [
    { id: 1201, t: "Fisher Plumbing & Heating - Monthly RPO", org: "Fisher Plumbing & Heating", person: "Mike Fisher", email: "mike@example.com", phone: "555-201-4410", owner: "Aaron Wynn", stage: "Contract Sent", pipe: "Sales", status: "open", upd: today, f: { svc: "Recruiting Services", ctype: "Monthly RPO", biz: "Home Services", folder: "https://hunterrecruitmentnet.sharepoint.com/sites/clients/Fisher", company: "Fisher Plumbing & Heating LLC", start: "2026-12-14", minM: "3", sales: "Aaron Wynn", code: "Fis589883" } },
    { id: 1188, t: "NorCal Builders", org: "NorCal Builders", person: "Mike Barnes", owner: "Drew Epperson", stage: "Intro Meeting Scheduled", pipe: "Sales", status: "open", upd: today, f: { svc: "", ctype: "", biz: "Commercial Trades", folder: "", company: "", start: "", minM: "", sales: "Drew Epperson" } },
    { id: 1150, t: "Apollo Plumbing - renewal", org: "Apollo Plumbing", person: "Sarah Lee", owner: "Drew Epperson", stage: "Won", pipe: "Sales", status: "won", upd: today, f: { svc: "Recruiting Services", ctype: "Monthly RPO", biz: "Home Services", folder: "https://hunterrecruitmentnet.sharepoint.com/sites/clients/Apollo", company: "Apollo Plumbing Inc.", start: "2027-01-05", minM: "6", sales: "Drew Epperson" } }
  ] };
}
async function pdLoad() {
  if (PD.loaded) return; if (!PD.loading) PD.loading = state.store.listPipedrive().then((r) => { PD.deals = r?.deals || []; PD.meta = r?.meta || null; PD.loaded = true; }).catch((e) => { console.warn(e); PD.err = e?.code === "permission-denied" ? "Blocked by the database rules. Publish the latest firestore.rules." : "Couldn't load Pipedrive deals."; PD.loaded = true; });
  await PD.loading;
}
async function pdSearch(q) {
  const box = $("#pf-pdr"); if (!box) return; q = String(q || "").trim().toLowerCase();
  if (!q) { box.hidden = true; return; }
  box.hidden = false; if (!PD.loaded) { box.innerHTML = `<p class="pf-pdm">Loading Pipedrive deals…</p>`; await pdLoad(); if (($("#pf-pdq")?.value || "").trim().toLowerCase() !== q) return; }
  if (PD.err) { box.innerHTML = `<p class="pf-pdm">${esc(PD.err)}</p>`; return; }
  if (!PD.meta) { box.innerHTML = `<p class="pf-pdm">No Pipedrive data yet. In GitHub, open Actions → Pipedrive sync → Run workflow.</p>`; return; }
  const hits = PD.deals.filter((d) => `${d.t} ${d.org} ${d.f?.company || ""} ${d.person}`.toLowerCase().includes(q)).slice(0, 8);
  box.innerHTML = (hits.length ? hits.map((d) => `<button type="button" class="pf-pdh" data-pd-pick="${d.id}"><b>${esc(d.f?.company || d.org || d.t)}</b><small>${esc([d.t !== (d.f?.company || d.org) ? d.t : "", d.stage, d.f?.sales || d.owner, d.status === "won" ? "Won" : ""].filter(Boolean).join(" · "))}</small></button>`).join("") : `<p class="pf-pdm">No deal matches “${esc(q)}”.</p>`)
    + `<p class="pf-pdm is-foot">Pipedrive copy from ${esc(PD.meta.lastRun ? new Date(PD.meta.lastRun).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—")} · read only</p>`;
}
function pdApply(p, id) {
  const d = PD.deals.find((x) => x.id === id); if (!p || !d) return;
  pdFill(p, d); pfQueueSave(); pfRerender(); toast(`Filled from Pipedrive: ${p.f.client}`, "var(--s-done)");
}
// Fills a proposal from a deal. keep = true (linking an existing proposal): the client name, months and pricing stay as they are.
function pdFill(p, d, keep) {
  const F = d.f || {};
  p.f = p.f || {}; p.links = p.links || {};
  const put = (k, v) => { if (v !== undefined && v !== null && String(v).trim() !== "") p.f[k] = String(v).trim(); };
  if (!keep || !String(p.f.client || "").trim()) put("client", F.company || d.org || d.t);
  put("business", F.biz); put("sales", F.sales || d.owner);
  if (d.person) { put("contactName", d.person); put("contact", String(d.person).trim().split(/\s+/)[0]); }
  put("contactEmail", d.email); put("contactPhone", d.phone); put("contactOrg", d.org || F.company);
  if (/^\d{4}-\d{2}-\d{2}/.test(F.start || "")) p.f.start = F.start.slice(0, 10);
  if (!keep && pfN(F.minM) >= PF_MINMONTHS) p.f.minMonths = pfN(F.minM);
  if (F.folder) p.links.client = F.folder;
  if (PD.meta?.domain) p.links.pipedrive = `https://${PD.meta.domain}.pipedrive.com/deal/${d.id}`;
  p.pd = { id: d.id, title: d.t, stage: d.stage, org: d.org, svc: F.svc || "", ctype: F.ctype || "", at: new Date().toISOString() };
}
/* Link existing proposals to their Pipedrive deal: best match by name, confirmed in one list. Versions of a client are linked together. */
const pdWords = (x) => String(x || "").toLowerCase().replace(/&/g, " and ").replace(/\(example\)/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !["llc", "inc", "co", "company", "corp", "corporation", "the", "and", "of", "ltd", "lp", "services", "service"].includes(w));
function pdScore(name, d) {
  const a = new Set(pdWords(name)); if (!a.size) return 0;
  let best = 0;
  for (const cand of [d.f?.company, d.org, d.t]) { const b = new Set(pdWords(cand)); if (!b.size) continue; const both = [...a].filter((w) => b.has(w)).length; best = Math.max(best, both / Math.max(a.size, b.size)); }
  return best;
}
function pdMatches(name) { return PD.deals.map((d) => ({ d, sc: pdScore(name, d) })).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc || (a.d.status === "won" ? -1 : 1)).slice(0, 6); }
function pfLinkGroups() {
  const g = new Map(); for (const p of PF.list) { if (p.sample || p.pd?.id) continue; const k = pfGroup(p); if (!g.has(k)) g.set(k, []); g.get(k).push(p); }
  return [...g.values()].map((arr) => ({ key: pfGroup(arr[0]), list: arr, name: String(arr[0].f?.client || "").trim() || "Untitled" })).sort((a, b) => a.name.localeCompare(b.name));
}
function pfLinkHtml() {
  if (!PD.loaded) { pdLoad().then(() => { if (PF.link) pfRerender(); }); return `<section class="sd-card pf-link-p"><p class="sd-cap">Loading Pipedrive deals…</p></section>`; }
  if (PD.err || !PD.meta) return `<section class="sd-card pf-link-p"><p class="sd-cap">${esc(PD.err || "No Pipedrive data yet. Run Actions → Pipedrive sync in GitHub first.")}</p><button type="button" class="btn btn-ghost" data-pf-linkclose>Close</button></section>`;
  const groups = pfLinkGroups(); PF.link.picks = PF.link.picks || {};
  const rows = groups.map((g) => { const m = pdMatches(g.name); if (!(g.key in PF.link.picks)) PF.link.picks[g.key] = m[0] && m[0].sc >= 0.5 ? m[0].d.id : ""; const pick = PF.link.picks[g.key];
    return `<tr><td><b>${esc(g.name)}</b><small class="hb-sub">${g.list.map((p) => esc(pfMonthsLabel(p) || "—")).join(" · ")}</small></td>
      <td><select class="pf-in" data-pf-linkpick="${esc(g.key)}"><option value="">Not in Pipedrive / skip</option>${m.map(({ d, sc }) => `<option value="${d.id}"${pick === d.id ? " selected" : ""}>${esc(d.f?.company || d.org || d.t)} · ${esc(d.stage || d.status)}${sc < 1 ? ` (${Math.round(sc * 100)}% match)` : ""}</option>`).join("")}</select></td></tr>`; }).join("");
  const n = Object.values(PF.link.picks).filter(Boolean).length;
  return `<section class="sd-card pf-link-p"><div class="pf-link-h"><div><h3>Link to Pipedrive</h3><p class="sd-cap">Each proposal is matched to its deal by name. Check the matches, then link. The contact, business type, sales person, start date, client folder and deal link come from Pipedrive. The client name, months and prices stay as they are.</p></div><button type="button" class="hcard-btn" data-pf-linkclose aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 14)}</button></div>
    ${groups.length ? `<table class="sd-table pf-link-t"><thead><tr><th>Proposal</th><th>Pipedrive deal</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="pf-link-a"><span class="sd-cap">${n} of ${groups.length} will be linked</span><button type="button" class="btn btn-primary" data-pf-linkgo${n ? "" : " disabled"}>Link ${n}</button></div>` : `<p class="sd-cap">Every proposal is already linked.</p>`}</section>`;
}
async function pfLinkGo(btn) {
  btn.disabled = true; let done = 0;
  for (const g of pfLinkGroups()) { const id = Number(PF.link.picks?.[g.key]); const d = id && PD.deals.find((x) => x.id === id); if (!d) continue;
    for (const p of g.list) { pdFill(p, d, true); p.updatedAt = new Date().toISOString(); p.updatedBy = state.user?.name || ""; try { await state.store.saveProforma(p.id, JSON.parse(JSON.stringify(p))); done++; } catch (e) { console.error(e); } } }
  PF.link = null; pfRerender(); toast(`${done} proposal${done === 1 ? "" : "s"} linked to Pipedrive`, "var(--s-done)");
}
document.addEventListener("click", (e) => { const box = $("#pf-pdr"); if (box && !box.hidden && !(e.target instanceof Element && e.target.closest(".pf-pd"))) box.hidden = true; });

/* --- CSV of the numbers (downloaded when a proposal is submitted; a SharePoint folder can come later) --- */
function pfCsv(p) {
  const c = pfCalc(p), f = p.f || {}, rows = [["Section", "Item", "Value"]];
  const add = (sec, item, val) => rows.push([sec, item, val === null || val === undefined ? "" : val]);
  const r2 = (n) => Math.round(pfN(n) * 100) / 100, pc = (x) => (x === null || x === undefined ? "" : Math.round(x * 10000) / 100 + "%");
  add("Proposal", "Name", pfName(p)); add("Proposal", "Status", PF_ST[pfStatus(p)][0]); add("Proposal", "Submitted by", p.flow?.submitted?.by || ""); add("Proposal", "Submitted at", p.flow?.submitted?.at || ""); add("Proposal", "Downloaded at", new Date().toISOString());
  add("Client", "Client name", f.client); add("Client", "Type of business", f.business); add("Client", "Type of service", f.service); add("Client", "Start date", f.start); add("Client", "Minimum months", f.minMonths); add("Client", "Sales person", f.sales); add("Client", "Client contact", f.contactName || f.contact); add("Client", "Contact email", f.contactEmail); add("Client", "Contact phone", f.contactPhone); add("Client", "Returning / continuing", p.ret?.on ? "Yes" : "No");
  pfPos(p).filter((x) => x.title).forEach((x) => add("Positions", `${x.title} (${pfN(x.count) || 1} × ${r2(x.salary)})`, r2((pfN(x.count) || 1) * pfN(x.salary))));
  add("Positions", "Roles", pfRoles(p)); add("Positions", "Total salary cost", r2(c.salaryTotal)); add("Positions", "% of total cost", pc(c.pctCost));
  (p.services || []).filter((x) => x.name).forEach((x) => add("Services", x.name, pfSvcAmt(p, x)));
  if (p.specialNotes) add("Services", "Special notes", p.specialNotes);
  add("Hours", "Hours per week", pfN(p.hpw)); add("Hours", "Hours per month", Number(c.hpm.toFixed(4))); add("Hours", "Left to assign", Number(c.unassigned.toFixed(4)));
  c.lab.filter((r) => r.hrs).forEach((r) => add("Hours", `${r.label} (hours / month)`, r.hrs));
  add("Price", "Rate per hour", r2(p.rev?.rate)); add("Price", "Per month", r2(c.feeMonth)); add("Price", "Months billed", c.months); add("Price", "Management fee", r2(c.fee));
  if (c.place || c.hourly || c.once) add("Price", "Other revenue", r2(c.place + c.hourly + c.once));
  add("Price", "Total revenue", r2(c.revenue));
  c.lab.filter((r) => r.hrs).forEach((r) => add("Costs", r.label, r2(r.total))); add("Costs", "Team cost", r2(c.labor));
  c.tech.filter((x) => x.total).forEach((x) => add("Costs", x.label, r2(x.total))); if (c.sourcing) add("Costs", "Indeed paid posting", r2(c.sourcing)); add("Costs", "Cost of sales", r2(c.cos));
  add("Profit", "Gross profit", r2(c.gp)); add("Profit", "Gross profit %", pc(c.gpPct)); add("Profit", `Overhead (${pc(c.ohPct)})`, r2(c.oh)); add("Profit", `Rebates & commission (${pc(c.rbPct)})`, r2(c.rebate)); add("Profit", "Net income", r2(c.ni)); add("Profit", "Net income %", pc(c.niPct));
  add("Links", "Pipedrive deal", p.links?.pipedrive); add("Links", "Client folder", p.links?.client);
  return rows.map((r) => r.map((v) => { const t = String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(",")).join("\r\n");
}
function pfCsvDownload(p) {
  const blob = new Blob(["﻿" + pfCsv(p)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Proposal Pro Forma - ${pfFileName(p)} - ${pfToday()}.csv`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function confirmDel(btn) { if (btn.dataset.armed) return true; btn.dataset.armed = "1"; btn.classList.add("is-armed"); btn.innerHTML = `${svgI('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 15)}<span>Delete?</span>`; btn.title = "Click again to delete"; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.classList.remove("is-armed"); btn.title = "Delete"; btn.innerHTML = svgI('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 16); } }, 3000); return false; }
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("#pf-root tr[data-pf-open]")) { e.preventDefault(); e.target.click(); } });
if (location.hostname === "localhost") window.__pf = { PF, pfCalc, pfCur, pfChecks, pfCsv, PD };

/* =====================================================================================================
   ACCOUNTS (password requests without passwords)
   A list of every system we use. NO password is ever stored here, not even in Firebase.
   "Request access" sends a request to the admin queue; Juan shares the password his own way (a secure
   expiring link) and marks it Shared or Declined. Every request and answer is kept as history.
   ===================================================================================================== */
CFG.requestTypes.access_request = {
  hideInPicker: true, label: "Account access", short: "Account access", blurb: "Ask for the password to one of our accounts.", icon: "user",
  fields: [
    { name: "account", label: "Account", type: "text", required: true },
    { name: "reason", label: "What do you need it for?", type: "textarea", required: true },
    { name: "duration", label: "How long", type: "text", required: false }
  ],
  standardInfo: [{ label: "How to answer", lines: [["Share", "Send the password with a secure expiring link (Bitwarden Send), never by email or chat"], ["Then", "Mark it Shared on the Accounts page so the history is kept"]] }],
  title: (d) => `Access to ${d.account || "an account"}`
};
const acIni = (n) => initials(String(n || "").replace(/[^A-Za-z0-9 ]/g, " ").replace(/\s+/g, " ").trim());
const AC = { list: [], loaded: false, loading: false, q: "", cat: "all", form: null, open: "" };
const AC_CATS = ["Recruiting", "Sales & CRM", "Marketing", "Phone & video", "Finance & payroll", "Microsoft & IT", "Social media", "Other"];
const AC_HOW = [["link", "Secure expiring link"], ["person", "In person / on a call"], ["other", "Other"]];
const AC_ROTATE = [["", "No reminder"], ["30", "Every 30 days"], ["90", "Every 90 days"], ["180", "Every 6 months"], ["365", "Every year"]];
const acCanSee = () => Boolean(state.user) && !state.staffOnly && (state.isOwner || !sjHidden("accounts"));
const acIsMgr = () => state.isOwner;   // only the Super J admin manages accounts and shares passwords (Kristin can be added as backup later)
const acReqs = () => (state.tickets || []).filter((t) => t.type === "access_request");
const acReqsFor = (id) => acReqs().filter((t) => t.fields?.accountId === id).sort((a, b) => acTs(b) - acTs(a));
const acTs = (t) => { const h = (t.history || [])[0]; return new Date(h?.at || 0).getTime(); };
const acDay = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const acAgoDays = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : null);
function acRotateDue(a) { if (!a.rotate) return null; const last = a.rotatedAt || a.createdAt; const due = new Date(new Date(last).getTime() + Number(a.rotate) * 864e5); return due; }
const acNeedsChange = (a) => a.needsChange || (acRotateDue(a) && acRotateDue(a) < new Date());
// a password typed by mistake into a text field is blocked before saving
const acLooksSecret = (s) => /pass(word)?\s*[:=]|pwd\s*[:=]|\bpw\s*[:=]/i.test(String(s || ""));

async function acOpenPage() {
  if (!acCanSee()) return;
  if (!AC.loaded && !AC.loading) {
    AC.loading = true; renderAccounts();
    try { AC.list = (await state.store.listAccounts()) || []; AC.loaded = true; }
    catch (e) { console.error(e); toast(e?.code === "permission-denied" ? "Blocked by the database rules. Publish the latest firestore.rules." : "Couldn't load the accounts.", "#E2632B"); }
    AC.loading = false;
  }
  renderAccounts();
}
function renderAccounts() {
  const root = $("#ac-root"); if (!root) return;
  if (AC.loading) { root.innerHTML = `<div class="sd ac"><p class="sd-empty">Loading…</p></div>`; return; }
  const mgr = acIsMgr(), me = state.user?.uid;
  const reqs = acReqs(), pend = reqs.filter((t) => t.status !== "completed").sort((a, b) => acTs(a) - acTs(b));
  const q = AC.q.trim().toLowerCase();
  const list = AC.list.filter((a) => !q || `${a.name} ${a.purpose}`.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  const mine = (a) => { const r = reqs.filter((t) => t.fields?.accountId === a.id && t.createdBy?.uid === me).sort((x, y) => acTs(y) - acTs(x))[0]; if (!r) return null; return r.status !== "completed" ? ["wait", "Requested"] : r.access?.result === "declined" ? ["no", "Declined"] : ["ok", "Shared"]; };
  const card = (a) => { const m = mine(a); const n = (a.holders || []).length; return `<article class="ac-card"${mgr ? ` data-ac-open="${esc(a.id)}" tabindex="0"` : ""}>
      <div class="ac-card-h"><span class="ac-av">${esc(acIni(a.name))}${mgr && acNeedsChange(a) ? `<i class="ac-dot" title="Change this password"></i>` : ""}</span><div><h3>${esc(a.name)}</h3>${a.purpose ? `<p>${esc(a.purpose)}</p>` : ""}</div></div>
      <div class="ac-card-a">${mgr ? `<small class="ac-n">${n ? `${n} with access` : ""}</small>` : ""}<span class="ac-sp"></span>${m && m[0] !== "no" ? `<span class="ac-mine is-${m[0]}">${m[1]}</span>` : `<button type="button" class="ac-req" data-ac-req="${esc(a.id)}">Request</button>`}</div>
    </article>`; };
  root.innerHTML = `<div class="sd ac">
    <header class="ac-head"><h1 class="hero-title">Accounts</h1><div class="ac-head-r"><label class="sd-search">${svgI('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>', 16)}<input id="ac-q" type="search" placeholder="Search" value="${esc(AC.q)}" autocomplete="off" /></label>${mgr ? `<button type="button" class="btn btn-primary" data-ac-add>${svgI('<path d="M12 5v14M5 12h14"/>', 16)}Add</button>` : ""}</div></header>
    ${mgr && pend.length ? `<section class="ac-pend">${pend.map((t) => `<div class="ac-pr"><span><b>${esc(t.createdBy?.name || "")}</b> · ${esc(t.fields?.account || "")}${t.fields?.reason ? `<small>${esc(t.fields.reason)}</small>` : ""}</span><button type="button" class="btn btn-ghost" data-ac-decline="${esc(t.id)}">Decline</button><button type="button" class="btn btn-primary" data-ac-share="${esc(t.id)}">Shared</button></div>`).join("")}</section>` : ""}
    ${list.length ? `<section class="ac-grid">${list.map(card).join("")}</section>` : `<div class="ac-empty"><p>${AC.list.length ? "Nothing found." : "No accounts yet."}</p>${mgr && !AC.list.length ? `<button type="button" class="btn btn-ghost" data-ac-examples>Add examples</button>` : ""}</div>`}
    ${mgr && AC.list.length ? `<p class="ac-foot"><button type="button" class="pf-link" data-ac-leaver>Someone left</button></p>` : ""}
  </div>`;
}

/* --- pop-ups (request, add/edit, history, someone left) --- */
function acLayer(html) {
  let layer = $(".ac-layer"); const fresh = !layer;
  if (fresh) { layer = document.createElement("div"); layer.className = "sd-layer ac-layer"; document.body.appendChild(layer); document.addEventListener("keydown", acEsc, true); }
  layer.innerHTML = `<div class="hist-card sd-cardpop ac-pop" tabindex="-1" role="dialog" aria-modal="true">${html}</div>`;
  if (fresh) requestAnimationFrame(() => layer.classList.add("is-open"));
  setTimeout(() => (layer.querySelector("[data-ac-focus]") || layer.firstElementChild).focus({ preventScroll: true }), 30);
}
function acClose() { const l = $(".ac-layer"); if (!l) return; document.removeEventListener("keydown", acEsc, true); l.classList.remove("is-open"); setTimeout(() => l.remove(), reduceMotion ? 0 : 220); }
function acEsc(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); acClose(); } }
const acTop = (title, sub, av) => `<div class="hcard-top"><div class="hcard-id"><span class="hcard-av">${esc(av || "")}</span><div><h3>${esc(title)}</h3><p>${sub}</p></div></div><div class="hcard-nav"><button type="button" class="hcard-btn" data-ac-close aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button></div></div>`;
function acRequestForm(a) {
  acLayer(`${acTop(a.name, "Request access", acIni(a.name))}
    <div class="ac-form"><input class="pf-in" id="ac-reason" data-ac-focus placeholder="What do you need it for?" autocomplete="off" />
    <div class="ac-act"><button type="button" class="btn btn-primary" data-ac-send="${esc(a.id)}"><span class="btn-text">Send</span><span class="spinner" aria-hidden="true"></span></button></div></div>`);
}
function acEditForm(a) {
  a = a || { name: "", url: "", purpose: "", rotate: "" };
  acLayer(`${acTop(a.id ? a.name : "Add account", "", a.id ? acIni(a.name) : "+")}
    <div class="ac-form">
      <input class="pf-in" id="acf-name" data-ac-focus value="${esc(a.name)}" placeholder="Name" />
      <input class="pf-in" id="acf-url" value="${esc(a.url || "")}" placeholder="Website" />
      <input class="pf-in" id="acf-purpose" value="${esc(a.purpose || "")}" placeholder="What it's for" />
      <select class="pf-in" id="acf-rot">${AC_ROTATE.map(([k, l]) => `<option value="${k}"${String(a.rotate || "") === k ? " selected" : ""}>${k ? "Change password " + l.toLowerCase() : "No password reminder"}</option>`).join("")}</select>
      <div class="ac-act">${a.id ? `<button type="button" class="btn btn-ghost pf-del" data-ac-del="${esc(a.id)}">Delete</button><span class="ac-sp"></span>` : ""}<button type="button" class="btn btn-primary" data-ac-save="${esc(a.id || "")}"><span class="btn-text">Save</span><span class="spinner" aria-hidden="true"></span></button></div></div>`);
}
function acHistory(a) {
  const rs = acReqsFor(a.id);
  acLayer(`<div class="hcard-top"><div class="hcard-id"><span class="hcard-av">${esc(acIni(a.name))}</span><div><h3>${esc(a.name)}</h3><p>${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">Open website</a>` : ""}</p></div></div><div class="hcard-nav"><button type="button" class="hcard-btn" data-ac-edit="${esc(a.id)}" aria-label="Edit" title="Edit">${svgI('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 15)}</button><button type="button" class="hcard-btn" data-ac-close aria-label="Close">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 16)}</button></div></div>
    <div class="ac-hist">
      ${acNeedsChange(a) ? `<div class="ac-rot"><b>Change this password</b><button type="button" class="btn btn-primary" data-ac-rotated="${esc(a.id)}">Done</button></div>` : ""}
      <h4>Has access</h4>
      ${(a.holders || []).length ? `<ul class="ac-hl">${a.holders.map((h, i) => `<li><b>${esc(h.name)}</b><small>${esc(acDay(h.since))}</small><button type="button" class="hbs-cx" data-ac-unhold="${esc(a.id)}:${i}" aria-label="Remove" title="Remove">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 12)}</button></li>`).join("")}</ul>` : `<p class="ac-none">Nobody</p>`}
      <h4>History</h4>
      ${rs.length ? `<ul class="ac-tl">${rs.map((t) => `<li><span>${esc(acDay(new Date(acTs(t)).toISOString()))}</span><b>${esc(t.createdBy?.name || "")}</b><em class="is-${t.status !== "completed" ? "wait" : t.access?.result === "declined" ? "no" : "ok"}">${t.status !== "completed" ? "Waiting" : t.access?.result === "declined" ? "Declined" : "Shared"}</em></li>`).join("")}</ul>` : `<p class="ac-none">No requests yet</p>`}
      ${!acNeedsChange(a) ? `<p class="ac-foot"><button type="button" class="pf-link" data-ac-rotated="${esc(a.id)}">I changed the password</button></p>` : ""}
    </div>`);
}
function acLeaverForm() {
  const people = [...new Map(AC.list.flatMap((a) => (a.holders || []).map((h) => [h.email || h.name, h]))).values()].sort((a, b) => a.name.localeCompare(b.name));
  acLayer(`${acTop("Someone left", "", "−")}
    <div class="ac-form">${people.length ? `<select class="pf-in" id="ac-leaver" data-ac-focus><option value="">Who?</option>${people.map((h) => `<option value="${esc(h.email || h.name)}">${esc(h.name)}</option>`).join("")}</select>
      <div id="ac-leaver-list"></div>
      <div class="ac-act"><button type="button" class="btn btn-primary" data-ac-leaverok><span class="btn-text">Remove access</span><span class="spinner" aria-hidden="true"></span></button></div>` : `<p class="ac-none">Nobody has access yet.</p>`}</div>`);
}
/* --- saving --- */
async function acSave(a) { a.updatedAt = new Date().toISOString(); await state.store.saveAccount(a.id, JSON.parse(JSON.stringify(a))); const i = AC.list.findIndex((x) => x.id === a.id); if (i >= 0) AC.list[i] = a; else AC.list.push(a); }
function acHold(a, t, how) {
  const who = { name: t.createdBy?.name || "", email: t.createdBy?.email || "", since: new Date().toISOString(), how };
  a.holders = (a.holders || []).filter((h) => (h.email || h.name) !== (who.email || who.name)); a.holders.push(who);
}
async function acAnswer(id, result, btn) {
  const t = acReqs().find((x) => x.id === id); if (!t) return; const a = AC.list.find((x) => x.id === t.fields?.accountId);
  const how = $(`[data-ac-how="${CSS.escape(id)}"]`)?.value || "link";
  btn.classList.add("is-loading"); btn.disabled = true;
  const at = new Date().toISOString(), by = state.user?.name || "";
  try {
    await state.store.update(id, { status: "completed", assignee: { name: by, email: state.user?.email || "" }, access: { result, how: result === "shared" ? how : "", by, at } }, { status: "completed", at, by, note: result === "shared" ? "Password shared" : "Declined" });
    if (result === "shared" && a) { acHold(a, t, how); await acSave(a); }
    toast(result === "shared" ? "Shared" : "Declined", "var(--s-done)");
    renderAll?.(); renderAccounts();
  } catch (e) { console.error(e); btn.classList.remove("is-loading"); btn.disabled = false; toast("That didn't save. Check your connection.", "#E2632B"); }
}
function acExamples() {
  const now = new Date().toISOString();
  return [
    ["Indeed employer account", "https://employers.indeed.com", "Recruiting", "Posting jobs, sponsored ads and reviewing applicants", "Aaron", "90"],
    ["Workable (admin)", "https://www.workable.com", "Recruiting", "Admin settings, integrations and API tokens", "Juan", "180"],
    ["LinkedIn Recruiter", "https://www.linkedin.com/talent", "Recruiting", "Sourcing and InMail for hard-to-fill roles", "Aaron", ""],
    ["Pipedrive", "https://app.pipedrive.com", "Sales & CRM", "Deals, companies and the sales pipeline", "Drew", "180"],
    ["Zoom admin", "https://zoom.us", "Phone & video", "Phone queues, numbers and user licenses", "Juan", "90"],
    ["Company Facebook page", "https://business.facebook.com", "Social media", "Posting jobs and company news", "Marketing", "180"]
  ].map(([name, url, category, purpose, owner, rotate], i) => ({ id: "ac" + Date.now().toString(36) + i, name, url, category, purpose, owner, rotate, vault: "Juan's password vault", notes: "", holders: [], createdAt: now, createdBy: state.user?.name || "", sample: true }));
}

/* --- events --- */
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("#ac-root .ac-card[data-ac-open]")) { e.preventDefault(); e.target.click(); } if (e.key === "Enter" && e.target.id === "ac-reason") { e.preventDefault(); $("[data-ac-send]")?.click(); } });
document.addEventListener("input", (e) => {
  if (e.target.id === "ac-q") { const pos = e.target.selectionStart; AC.q = e.target.value; renderAccounts(); const i = $("#ac-q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} } }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "ac-leaver") { const key = e.target.value; const box = $("#ac-leaver-list"); if (!box) return; const list = AC.list.filter((a) => (a.holders || []).some((h) => (h.email || h.name) === key)); box.innerHTML = key ? `<p class="ac-none">${list.map((a) => esc(a.name)).join(", ")}. You'll be reminded to change ${list.length === 1 ? "that password" : "those passwords"}.</p>` : ""; }
});
document.addEventListener("click", async (e) => {
  const t = e.target; if (!(t instanceof Element)) return;
  if (t.classList.contains("ac-layer") || t.closest("[data-ac-close]")) { acClose(); return; }
  if (!t.closest("#ac-root, .ac-layer")) return;
  const byId = (id) => AC.list.find((a) => a.id === id);
  const cat = t.closest("[data-ac-cat]"); if (cat) { AC.cat = cat.dataset.acCat; renderAccounts(); return; }
  const rq = t.closest("[data-ac-req]"); if (rq) { const a = byId(rq.dataset.acReq); if (a) acRequestForm(a); return; }
  const snd = t.closest("[data-ac-send]"); if (snd) {
    const a = byId(snd.dataset.acSend), reason = ($("#ac-reason")?.value || "").trim(), duration = "";
    if (!a) return; if (!reason) { toast("Say what you need it for", "#E2632B"); $("#ac-reason")?.focus(); return; }
    if (acLooksSecret(reason)) { toast("Please don't type passwords here", "#E2632B"); return; }
    snd.classList.add("is-loading"); snd.disabled = true; const at = new Date().toISOString();
    try { await state.store.create({ type: "access_request", title: `Access to ${a.name}`.slice(0, 160), fields: { account: a.name, accountId: a.id, reason, duration }, status: "open", createdBy: { uid: state.user.uid, email: state.user.email, name: state.user.name }, assignee: null, attachments: [], history: [{ status: "open", at, by: state.user.name }] });
      acClose(); toast("Request sent", "var(--s-done)"); renderAll?.(); setTimeout(renderAccounts, 300); }
    catch (er) { console.error(er); snd.classList.remove("is-loading"); snd.disabled = false; toast("That didn't send. Check your connection.", "#E2632B"); }
    return;
  }
  if (!acIsMgr()) return;
  if (t.closest("[data-ac-add]")) { acEditForm(null); return; }
  if (t.closest("[data-ac-examples]")) { const ex = acExamples(); try { for (const a of ex) await acSave(a); renderAccounts(); toast("6 example accounts added", "var(--s-done)"); } catch (er) { console.error(er); toast(er?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save.", "#E2632B"); } return; }
  const ed = t.closest("[data-ac-edit]"); if (ed) { acEditForm(byId(ed.dataset.acEdit)); return; }
  const op = t.closest("[data-ac-open]"); if (op) { acHistory(byId(op.dataset.acOpen)); return; }
  if (t.closest("[data-ac-leaver]")) { acLeaverForm(); return; }
  const sv = t.closest("[data-ac-save]"); if (sv) {
    const v = (id) => ($("#" + id)?.value || "").trim();
    const name = v("acf-name"); if (!name) { toast("Give the account a name", "#E2632B"); return; }
    if (["acf-name", "acf-url", "acf-purpose"].some((id) => acLooksSecret(v(id)))) { toast("That looks like a password. Passwords are never saved here.", "#E2632B"); return; }
    const old = sv.dataset.acSave ? byId(sv.dataset.acSave) : null;
    const a = { ...(old || { id: "ac" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), holders: [], createdAt: new Date().toISOString(), createdBy: state.user?.name || "" }), name, url: v("acf-url"), purpose: v("acf-purpose"), rotate: v("acf-rot") };
    sv.classList.add("is-loading"); sv.disabled = true;
    try { await acSave(a); acClose(); renderAccounts(); toast(old ? "Saved" : `${name} added`, "var(--s-done)"); } catch (er) { console.error(er); sv.classList.remove("is-loading"); sv.disabled = false; toast(er?.code === "permission-denied" ? "Saving is blocked. Publish the latest firestore.rules." : "That didn't save.", "#E2632B"); }
    return;
  }
  const del = t.closest("[data-ac-del]"); if (del) { if (!del.dataset.armed) { del.dataset.armed = "1"; del.classList.add("is-armed"); del.textContent = "Click again to delete"; return; } try { await state.store.deleteAccount(del.dataset.acDel); AC.list = AC.list.filter((a) => a.id !== del.dataset.acDel); acClose(); renderAccounts(); toast("Account removed", "var(--s-done)"); } catch (er) { console.error(er); toast("Couldn't delete it.", "#E2632B"); } return; }
  const sh = t.closest("[data-ac-share]"); if (sh) { acAnswer(sh.dataset.acShare, "shared", sh); return; }
  const dc = t.closest("[data-ac-decline]"); if (dc) { acAnswer(dc.dataset.acDecline, "declined", dc); return; }
  const rot = t.closest("[data-ac-rotated]"); if (rot) { const a = byId(rot.dataset.acRotated); a.rotatedAt = new Date().toISOString(); a.needsChange = false; const had = (a.holders || []).length; a.holders = []; try { await acSave(a); acHistory(a); renderAccounts(); toast("Marked changed", "var(--s-done)"); } catch (er) { console.error(er); toast("That didn't save.", "#E2632B"); } return; }
  const uh = t.closest("[data-ac-unhold]"); if (uh) { const [id, i] = uh.dataset.acUnhold.split(":"); const a = byId(id); a.holders.splice(Number(i), 1); try { await acSave(a); acHistory(a); renderAccounts(); } catch (er) { console.error(er); toast("That didn't save.", "#E2632B"); } return; }
  const lv = t.closest("[data-ac-leaverok]"); if (lv) { const key = $("#ac-leaver")?.value; if (!key) { toast("Choose who left", "#E2632B"); return; } lv.classList.add("is-loading"); lv.disabled = true; const hit = AC.list.filter((a) => (a.holders || []).some((h) => (h.email || h.name) === key));
    try { for (const a of hit) { a.holders = a.holders.filter((h) => (h.email || h.name) !== key); a.needsChange = true; await acSave(a); } acClose(); renderAccounts(); toast("Access removed", "var(--s-done)"); } catch (er) { console.error(er); lv.classList.remove("is-loading"); lv.disabled = false; toast("That didn't save.", "#E2632B"); } return; }
});

/* =====================================================================================================
   HELP CALL (test · Super J switch "videocall"): free 1-on-1 voice + screen sharing, browser to browser (WebRTC).
   No camera. Firebase only carries the short handshake (calls/{code} + calls/{code}/msgs), deleted after.
   ===================================================================================================== */
const VC = { view: "lobby", code: "", me: null, pc: null, local: null, screen: null, remote: null, unRoom: null, unInbox: null, beat: 0, tick: 0, startAt: 0, warned: false, other: null, mic: true, pending: [], initiator: false, status: "", theyShare: false, pick: false, asked: false, prefill: "" };
const VC_ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
const VC_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const vcCanSee = () => Boolean(state.user) && !state.staffOnly && (state.isOwner || !sjHidden("videocall"));
const vcNewCode = () => Array.from({ length: 6 }, () => VC_ALPHA[Math.floor(Math.random() * VC_ALPHA.length)]).join("");
const vcLink = (code) => `${location.origin}${location.pathname}?call=${code}`;
const vcIcon = {
  mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  micOff: '<path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 4l16 16"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  window: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
  tab: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M7 5v4M12 5v4"/>',
  end: '<path d="M4 15c4.5-4 11.5-4 16 0l-2 3-3-1v-3c-2-.6-4-.6-6 0v3l-3 1z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-.5a5.5 5.5 0 0 1-4.6-2.5L4 13.5a1.5 1.5 0 0 1 2.4-1.8L8 13.5"/>'
};
const VC_PICK = [["monitor", "Entire screen", "Everything you see", "screen"], ["window", "One window", "Just one app, like Excel or Outlook", "window"], ["browser", "One browser tab", "Just one website", "tab"]];
const vcFirst = (n) => String(n || "").replace(/["“”]/g, "").trim().split(/\s+/)[0] || "them";

function vcOpenPage() {
  if (!vcCanSee()) return;
  const q = new URLSearchParams(location.search).get("call");
  if (q && VC.view === "lobby") VC.prefill = q.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
  renderVideoCall();
}
function renderVideoCall() {
  const root = $("#vc-root"); if (!root) return;
  if (VC.view === "lobby") {
    root.innerHTML = `<div class="sd vc"><div class="vc-lobby">
      <h1 class="hero-title">Help call</h1>
      <p class="vc-sub">Talk and share your screen · 1-on-1</p>
      <button type="button" class="btn btn-primary vc-big" data-vc-start>${svgI(vcIcon.screen, 18)}Start a help call</button>
      <div class="vc-or"><span>or join</span></div>
      <form class="vc-join" data-vc-joinform><input id="vc-code" maxlength="6" placeholder="CODE" autocomplete="off" value="${esc(VC.prefill || "")}" aria-label="Call code" /><button type="submit" class="btn btn-ghost">Join</button></form>
    </div></div>`;
    if (VC.prefill) setTimeout(() => $("#vc-code")?.focus(), 30);
    return;
  }
  const live = VC.pc?.connectionState === "connected", other = VC.other?.name || "";
  let stage;
  if (VC.theyShare && live) stage = `<video id="vc-remote" autoplay playsinline></video><button type="button" class="vc-fs" data-vc-full title="Full screen">${svgI(vcIcon.full, 16)}</button><span class="vc-tag">${esc(vcFirst(other))}'s screen</span>`;
  else if (VC.screen) stage = `<div class="vc-mine"><video id="vc-mypreview" autoplay playsinline muted></video><div><b>You're sharing your screen</b><span>${live ? `${esc(vcFirst(other))} can see it` : "They'll see it when they join"}</span>
      <div class="vc-mine-a"><button type="button" class="btn btn-ghost" data-vc-pick>Change what I share</button><button type="button" class="btn btn-primary vc-stop" data-vc-stopshare>Stop sharing</button></div></div></div>`;
  else if (!live) stage = `<div class="vc-wait"><b>${esc(VC.status || "Waiting for the other person…")}</b><div class="vc-share"><span class="vc-code">${esc(VC.code)}</span><button type="button" class="btn btn-ghost" data-vc-copy>${svgI(vcIcon.link, 15)}Copy link</button></div></div>`;
  else stage = `<div class="vc-idle"><div class="vc-people"><span class="vc-av">${esc(initials(state.user?.name || "Me"))}</span><span class="vc-av is-other">${esc(initials(other))}</span></div><p>You're talking with <b>${esc(other)}</b></p>
      <div class="vc-idle-a"><button type="button" class="btn btn-primary" data-vc-pick>${svgI(vcIcon.screen, 16)}Share my screen</button><button type="button" class="btn btn-ghost" data-vc-ask${VC.asked ? " disabled" : ""}>${svgI(vcIcon.hand, 16)}${VC.asked ? "Asked" : `Ask ${esc(vcFirst(other))} to share`}</button></div></div>`;
  root.innerHTML = `<div class="sd vc vc-on${live ? " is-live" : ""}">
    <div class="vc-stage${VC.theyShare && live ? " is-screen" : ""}">${stage}
      <div class="vc-top"><span class="vc-name">${live ? esc(other) : ""}</span><span class="vc-time" id="vc-time">0:00</span></div>
      ${VC.pick ? vcPickHtml() : ""}
    </div>
    <audio id="vc-audio" autoplay></audio>
    <div class="vc-bar">
      <button type="button" class="vc-btn${VC.mic ? "" : " is-off"}" data-vc-mic title="${VC.mic ? "Mute" : "Unmute"}">${svgI(VC.mic ? vcIcon.mic : vcIcon.micOff, 20)}</button>
      <button type="button" class="vc-btn${VC.screen ? " is-on" : ""}" data-vc-${VC.screen ? "stopshare" : "pick"} title="${VC.screen ? "Stop sharing" : "Share my screen"}">${svgI(vcIcon.screen, 20)}</button>
      <button type="button" class="vc-btn is-end" data-vc-leave title="Leave">${svgI(vcIcon.end, 22)}</button>
    </div></div>`;
  const rv = $("#vc-remote"); if (rv && VC.remote) rv.srcObject = VC.remote;
  const au = $("#vc-audio"); if (au && VC.remote) au.srcObject = VC.remote;
  const mp = $("#vc-mypreview"); if (mp && VC.screen) mp.srcObject = VC.screen;
  vcTick();
}
function vcPickHtml() {
  return `<div class="vc-pick" role="dialog" aria-label="What do you want to share?"><div class="vc-pick-c"><b>What do you want to share?</b>
    ${VC_PICK.map(([k, l, d, ic]) => `<button type="button" class="vc-pick-o" data-vc-share="${k}">${svgI(vcIcon[ic], 22)}<span><strong>${l}</strong><small>${d}</small></span></button>`).join("")}
    <button type="button" class="pf-link" data-vc-pickx>Cancel</button></div></div>`;
}

async function vcStart(code, isNew) {
  if (VC.view !== "lobby") return;
  code = String(code || "").toUpperCase().replace(/[^A-Z]/g, "");
  if (code.length !== 6) { toast("The code has 6 letters", "#E2632B"); return; }
  try { VC.local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); VC.mic = true; }
  catch { VC.local = new MediaStream(); VC.mic = false; toast("No microphone allowed. You can still share and see screens.", "#E2632B"); }
  VC.me = { id: Math.random().toString(36).slice(2, 10), name: state.user?.name || "Someone", uid: state.user?.uid || "" };
  Object.assign(VC, { code, status: isNew ? "Waiting for the other person…" : "Connecting…", warned: false, startAt: 0, pending: [], other: null, theyShare: false, asked: false, pick: false });
  try { await state.store.callJoin(code, VC.me, isNew); }
  catch (e) { vcStopMedia(); toast(e?.code === "full" ? "This call already has 2 people." : e?.code === "missing" ? "No call with that code. Check the letters." : e?.code === "permission-denied" ? "Blocked by the database rules. Publish the latest firestore.rules." : "Couldn't join. Check your connection.", "#E2632B"); return; }
  VC.view = "call"; renderVideoCall();
  try { history.replaceState(null, "", `?call=${code}`); } catch {}
  VC.unInbox = state.store.callInbox(code, VC.me.id, (m) => vcOnMsg(m).catch((er) => console.error("call", er)));
  VC.unRoom = state.store.callWatch(code, (room) => vcOnRoom(room));
  VC.beat = setInterval(() => state.store.callBeat(VC.code, VC.me.id).catch(() => {}), 30000);
  VC.tick = setInterval(vcTick, 1000);
  addEventListener("pagehide", vcLeaveQuiet);
}
function vcOnRoom(room) {
  if (VC.view !== "call") return;
  const peers = Object.entries(room?.peers || {}).filter(([id, p]) => id !== VC.me.id && Date.now() - new Date(p.at).getTime() < 75000);
  const other = peers[0];
  if (!other) { if (VC.other) { VC.status = `${VC.other.name} left the call`; vcClosePeer(); VC.other = null; VC.theyShare = false; renderVideoCall(); } return; }
  const [id, p] = other;
  if (!VC.other || VC.other.id !== id) {
    VC.other = { id, name: p.name }; vcClosePeer(); VC.initiator = VC.me.id < id; vcMakePeer(); VC.status = "Connecting…"; VC.theyShare = false; VC.asked = false; renderVideoCall();
    if (VC.initiator) vcOffer();
  }
}
function vcMakePeer() {
  const pc = new RTCPeerConnection({ iceServers: VC_ICE }); VC.pc = pc; VC.pending = [];
  const a = VC.local.getAudioTracks()[0];
  if (VC.initiator) {
    if (a) pc.addTransceiver(a, { direction: "sendrecv", streams: [VC.local] }); else pc.addTransceiver("audio", { direction: "recvonly" });
    pc.addTransceiver("video", { direction: "sendrecv", streams: [VC.local] });   // screen goes here, with no renegotiation needed
    if (VC.screen) pc.getTransceivers()[1].sender.replaceTrack(VC.screen.getVideoTracks()[0]).catch(() => {});
  }
  pc.onicecandidate = (e) => { if (e.candidate && VC.other) state.store.callSend(VC.code, { from: VC.me.id, to: VC.other.id, type: "ice", candidate: JSON.stringify(e.candidate.toJSON()) }).catch(() => {}); };
  pc.ontrack = (e) => { if (!VC.remote) VC.remote = new MediaStream(); if (!VC.remote.getTracks().includes(e.track)) VC.remote.addTrack(e.track); const au = $("#vc-audio"); if (au) au.srcObject = VC.remote; const rv = $("#vc-remote"); if (rv) rv.srcObject = VC.remote; };
  pc.onconnectionstatechange = () => {
    if (pc !== VC.pc) return;
    if (pc.connectionState === "connected") { if (!VC.startAt) VC.startAt = Date.now(); VC.status = ""; if (VC.screen) vcSay({ type: "state", sharing: true }); renderVideoCall(); }
    if (pc.connectionState === "failed") { VC.status = "Couldn't connect. One of the networks may be blocking calls."; if (VC.initiator) vcOffer(true); renderVideoCall(); }
    if (pc.connectionState === "disconnected") { VC.status = "Reconnecting…"; }
  };
}
const vcSay = (m) => (VC.other ? state.store.callSend(VC.code, { from: VC.me.id, to: VC.other.id, ...m }).catch(() => {}) : null);
async function vcOffer(restart) {
  if (!VC.pc || !VC.other) return;
  const o = await VC.pc.createOffer({ iceRestart: !!restart }); await VC.pc.setLocalDescription(o);
  await vcSay({ type: "offer", sdp: VC.pc.localDescription.sdp, name: VC.me.name });
}
async function vcOnMsg(m) {
  if (VC.view !== "call" || !VC.me || m.to !== VC.me.id) return;
  if (m.type === "ask") { toast(`${vcFirst(m.name || VC.other?.name)} asks you to share your screen`, "var(--s-progress)"); VC.pick = true; renderVideoCall(); return; }
  if (m.type === "state") { VC.theyShare = Boolean(m.sharing); if (VC.theyShare) VC.asked = false; renderVideoCall(); return; }
  if (!VC.pc || (VC.other && m.from !== VC.other.id)) { if (m.type === "offer") { VC.other = { id: m.from, name: m.name || "…" }; vcClosePeer(); VC.initiator = false; vcMakePeer(); } else return; }
  if (m.type === "offer") {
    await VC.pc.setRemoteDescription({ type: "offer", sdp: m.sdp });
    const a = VC.local.getAudioTracks()[0];
    for (const t of VC.pc.getTransceivers()) {
      const kind = t.receiver.track?.kind;
      if (kind === "audio" && a) { await t.sender.replaceTrack(a); t.direction = "sendrecv"; t.sender.setStreams?.(VC.local); }
      if (kind === "video") { t.direction = "sendrecv"; if (VC.screen) await t.sender.replaceTrack(VC.screen.getVideoTracks()[0]); }
    }
    for (const c of VC.pending.splice(0)) await VC.pc.addIceCandidate(c).catch(() => {});
    const ans = await VC.pc.createAnswer(); await VC.pc.setLocalDescription(ans);
    await vcSay({ type: "answer", sdp: VC.pc.localDescription.sdp, name: VC.me.name });
  } else if (m.type === "answer") {
    if (VC.pc.signalingState === "have-local-offer") { await VC.pc.setRemoteDescription({ type: "answer", sdp: m.sdp }); for (const c of VC.pending.splice(0)) await VC.pc.addIceCandidate(c).catch(() => {}); }
  } else if (m.type === "ice") {
    const c = JSON.parse(m.candidate);
    if (VC.pc.remoteDescription) await VC.pc.addIceCandidate(c).catch(() => {}); else VC.pending.push(c);
  }
}
const vcVideoSender = () => VC.pc?.getTransceivers().find((t) => t.receiver.track?.kind === "video")?.sender;
async function vcShare(kind) {
  VC.pick = false;
  try {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: kind, cursor: "always", frameRate: { ideal: 15, max: 30 } }, audio: false, selfBrowserSurface: "exclude", surfaceSwitching: "include", monitorTypeSurfaces: "include" });
    VC.screen?.getTracks().forEach((t) => t.stop());
    VC.screen = s; const tr = s.getVideoTracks()[0]; tr.contentHint = "detail";
    tr.onended = () => { if (VC.screen === s) vcStopShare(); };
    await vcVideoSender()?.replaceTrack(tr).catch(() => {});
    if (VC.theyShare) VC.theyShare = false;
    vcSay({ type: "state", sharing: true });
  } catch { /* cancelled in the browser's picker */ }
  renderVideoCall();
}
async function vcStopShare() {
  VC.screen?.getTracks().forEach((t) => t.stop()); VC.screen = null;
  await vcVideoSender()?.replaceTrack(null).catch(() => {});
  vcSay({ type: "state", sharing: false }); renderVideoCall();
}
function vcTick() {
  const el = $("#vc-time"); if (!el) return; if (!VC.startAt) { el.textContent = "0:00"; return; }
  const s = Math.floor((Date.now() - VC.startAt) / 1000); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; el.classList.toggle("is-long", s >= 600);
  if (s >= 600 && !VC.warned) { VC.warned = true; toast("10 minutes. Time to wrap up?", "var(--s-progress)"); }
}
function vcClosePeer() { try { VC.pc?.close(); } catch {} VC.pc = null; VC.remote = null; VC.startAt = 0; }
function vcStopMedia() { [VC.local, VC.screen].forEach((s) => s?.getTracks().forEach((t) => t.stop())); VC.local = null; VC.screen = null; }
async function vcLeave() {
  if (VC.view !== "call") return;
  const code = VC.code, me = VC.me;
  clearInterval(VC.beat); clearInterval(VC.tick); VC.unRoom?.(); VC.unInbox?.(); removeEventListener("pagehide", vcLeaveQuiet);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  vcClosePeer(); vcStopMedia(); Object.assign(VC, { view: "lobby", other: null, status: "", prefill: "", theyShare: false, pick: false });
  try { history.replaceState(null, "", location.pathname); } catch {}
  renderVideoCall();
  try { await state.store.callLeave(code, me.id); } catch (e) { console.warn("call cleanup", e); }
}
function vcLeaveQuiet() { if (VC.view === "call") state.store.callLeave(VC.code, VC.me.id).catch(() => {}); }

document.addEventListener("submit", (e) => { if (e.target.matches?.("[data-vc-joinform]")) { e.preventDefault(); vcStart($("#vc-code")?.value, false); } });
document.addEventListener("input", (e) => { if (e.target.id === "vc-code") { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); try { e.target.setSelectionRange(p, p); } catch {} } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && VC.pick && VC.view === "call") { VC.pick = false; renderVideoCall(); } });
document.addEventListener("click", (e) => {
  const t = e.target; if (!(t instanceof Element) || !t.closest("#vc-root")) return;
  if (t.closest("[data-vc-start]")) { vcStart(vcNewCode(), true); return; }
  if (t.closest("[data-vc-copy]")) { navigator.clipboard?.writeText(vcLink(VC.code)).then(() => toast("Link copied. Send it to the person you're helping.", "var(--s-done)"), () => toast(vcLink(VC.code))); return; }
  if (t.closest("[data-vc-leave]")) { vcLeave(); return; }
  if (t.closest("[data-vc-mic]")) { const a = VC.local?.getAudioTracks(); if (!a?.length) { toast("No microphone allowed in this browser.", "#E2632B"); return; } VC.mic = !VC.mic; a.forEach((x) => { x.enabled = VC.mic; }); renderVideoCall(); return; }
  if (t.closest("[data-vc-pick]")) { VC.pick = true; renderVideoCall(); return; }
  if (t.closest("[data-vc-pickx]") || t.classList.contains("vc-pick")) { VC.pick = false; renderVideoCall(); return; }
  const sh = t.closest("[data-vc-share]"); if (sh) { vcShare(sh.dataset.vcShare); return; }
  if (t.closest("[data-vc-stopshare]")) { vcStopShare(); return; }
  if (t.closest("[data-vc-ask]")) { VC.asked = true; vcSay({ type: "ask", name: VC.me.name }); toast(`Asked ${vcFirst(VC.other?.name)} to share`, "var(--s-done)"); renderVideoCall(); return; }
  if (t.closest("[data-vc-full]")) { const v = $("#vc-remote"); (v?.requestFullscreen ? v.requestFullscreen() : Promise.reject()).catch(() => {}); return; }
});
