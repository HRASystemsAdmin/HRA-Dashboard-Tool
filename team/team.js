// HRA · Weekly schedule — team page (no sign-in).
// The private link carries a long random code (?c=…). The Firestore rules only let this page read the
// published weeks under that code while the link is on. It never writes anything.
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const FIREBASE = {
  apiKey: "AIzaSyCil1W-ab6RniMUIAN_7Ye_q6jOmRc4mFA",
  authDomain: "hra-dashboard-d8fa9.firebaseapp.com",
  projectId: "hra-dashboard-d8fa9",
  appId: "1:726901435741:web:f255b432ef64ecca9a4cb4"
};
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = (p, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const h = (n) => { const x = Math.round((Number(n) || 0) * 100) / 100; return Number.isInteger(x) ? String(x) : x.toFixed(x * 10 % 1 ? 2 : 1); };
const params = new URLSearchParams(location.search);
const token = (params.get("c") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 64);
const pinned = (params.get("w") || "").replace(/[^0-9-]/g, "").slice(0, 10);
const S = { share: null, wk: "", data: null, view: "client", q: "", prev: new Map(), unsubWeek: null, first: true };
let fs, db;

/* ---------- intro (same as the client page, HRA only) ---------- */
const introStart = performance.now();
function endIntro() {
  const el = $("#intro"); if (!el || el.dataset.ending) return; el.dataset.ending = "1";
  const wait = Math.max(0, 2900 - (performance.now() - introStart));
  setTimeout(() => { el.classList.add("is-leaving"); setTimeout(() => { el.classList.add("is-done"); document.body.classList.remove("is-intro"); setTimeout(() => el.remove(), 1000); }, 380); }, wait);
}
setTimeout(endIntro, 5500);
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.body.classList.remove("is-intro");
function gate(title, text) { $("#app").innerHTML = `<div class="gate"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><h1>${esc(title)}</h1><p>${esc(text)}</p></div>`; endIntro(); }
const inactive = () => gate("This link isn't active", "Please ask Holly or Jeff for the current schedule link.");

/* ---------- data ---------- */
const dayLabel = (iso) => { const d = new Date(iso + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); };
async function start() {
  if (token.length < 16) return gate("This link isn't complete", "Please open the full link you received.");
  try {
    const app = await import(FB + "firebase-app.js"); fs = await import(FB + "firebase-firestore.js");
    db = fs.getFirestore(app.initializeApp(FIREBASE));
    fs.onSnapshot(fs.doc(db, "sched_share", token), (d) => {
      if (!d.exists() || d.data().on !== true) return inactive();
      S.share = d.data();
      const wk = pinned || S.share.current || "";
      if (!wk) return gate("No schedule yet", "The schedule for this week hasn't been published yet.");
      if (wk !== S.wk) watchWeek(wk);
    }, () => inactive());
  } catch (e) { console.error(e); gate("We couldn't load the schedule", "Please check your connection and refresh the page."); }
}
function watchWeek(wk) {
  S.unsubWeek?.(); S.wk = wk; S.data = null; S.prev = new Map();
  const f = $("#intro-for"); if (f) f.textContent = `Weekly schedule · ${dayLabel(wk)}`;
  S.unsubWeek = fs.onSnapshot(fs.doc(db, "sched_share", token, "weeks", wk), (d) => {
    if (!d.exists()) { S.data = { clients: [], pto: [], total: 0, people: 0 }; } else S.data = d.data();
    render(); if (S.first) { S.first = false; endIntro(); }
  }, () => inactive());
}

/* ---------- view: the same table as the Weekly Recruiting Schedule sheet ---------- */
const COLS = [["dir", "Director"], ["am", "Pods / AMs"], ["rec", "Recruiter"], ["os1", "OS Recruiter 1"], ["os2", "OS Recruiter 2"], ["os3", "OS Recruiter 3"], ["co", "Coordinator"]];
function colOf(role) {
  const r = String(role || "").toLowerCase();
  if (/director/.test(r)) return "dir";
  if (/php|os recruit|offshore/.test(r)) { const n = (r.match(/(\d)/) || [])[1]; return n === "2" ? "os2" : n === "3" ? "os3" : "os1"; }
  if (/coord/.test(r)) return "co";
  if (/src|\brc\b|pod|\bam\b|account/.test(r)) return "am";
  return "rec";
}
const ago = (iso) => { if (!iso) return ""; const m = (Date.now() - Date.parse(iso)) / 60000; if (m < 1) return "just now"; if (m < 60) return `${Math.round(m)} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`; return dayLabel(iso.slice(0, 10)); };
function render() {
  const D = S.data || { clients: [], pto: [] }, q = S.q.trim().toLowerCase();
  const isPast = S.share?.current && S.wk < S.share.current;
  const app = $("#app"), first = !app.querySelector("table");
  const fa = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  const sig = new Map((D.clients || []).map((c) => [c.name, JSON.stringify(c.people)]));
  const changed = new Set(first ? [] : [...sig].filter(([k, v]) => S.prev.has(k) && S.prev.get(k) !== v).map(([k]) => k));
  S.prev = sig;
  { const seenP = new Map(); for (const p of D.pto || []) { const k = String(p.who).trim().toLowerCase(); if (!seenP.has(k)) seenP.set(k, { who: String(p.who).trim(), h: p.h }); } D.pto = [...seenP.values()]; }
  const rows = (D.clients || []).map((c) => {
    const cells = Object.fromEntries(COLS.map(([k]) => [k, []]));
    for (const p of c.people) cells[colOf(p.role)].push(p);
    if (c.dir && !cells.dir.some((p) => p.who === c.dir)) cells.dir.unshift({ who: c.dir, h: 0 });
    return { c, cells };
  }).filter(({ c }) => !q || c.name.toLowerCase().includes(q) || (c.dir || "").toLowerCase().includes(q) || c.people.some((p) => p.who.toLowerCase().includes(q)));
  const used = COLS.filter(([k]) => k === "dir" || k === "am" || (D.clients || []).some((c) => c.people.some((p) => colOf(p.role) === k)));
  const cell = (list) => list.length ? list.map((p) => `<div class="who${q && p.who.toLowerCase().includes(q) ? " is-hit" : ""}"><span>${esc(p.who)}</span>${p.h ? `<em>${h(p.h)}</em>` : ""}</div>`).join("") : `<span class="dash">—</span>`;
  app.innerHTML = `<header class="top"><div class="top-in"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><span class="top-sep"></span><span class="top-for"><small>Team</small><b>Weekly Recruiting Schedule</b></span><span class="top-live"><i></i><span>Live</span></span></div></header>
  <main class="wrap">
    <section class="hero"><div><h1>Week of ${esc(dayLabel(S.wk))}${isPast ? `<span class="past">Past week</span>` : ""}</h1>
      <p class="sub"><span><b>${h(D.total)}</b> hours scheduled</span><span><b>${(D.clients || []).length}</b> clients</span>${D.updatedAt ? `<span>Updated ${esc(ago(D.updatedAt))}${D.by ? ` by ${esc(D.by)}` : ""}</span>` : ""}</p></div>
      <label class="search">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')}<input id="q" type="search" placeholder="Find a client or a name…" value="${esc(S.q)}" autocomplete="off" aria-label="Search" /></label></section>
    <div class="layout">
      <section class="card"><div class="scroll">${rows.length ? `<table><thead><tr><th>Client</th>${used.map(([, l]) => `<th>${l}</th>`).join("")}<th class="num">Hours</th></tr></thead>
        <tbody>${rows.map(({ c, cells }, i) => `<tr class="${changed.has(c.name) ? "is-flash" : ""}" style="--i:${first ? Math.min(i, 24) : 0};${first ? "" : "animation-duration:0s"}"><td class="client">${esc(c.name)}</td>${used.map(([k]) => `<td>${cell(cells[k])}</td>`).join("")}<td class="num">${h(c.total)}</td></tr>`).join("")}</tbody>
        ${q ? "" : `<tfoot><tr><td>Total</td>${used.map(() => "<td></td>").join("")}<td class="num">${h(D.total)}</td></tr></tfoot>`}</table>`
        : `<div class="empty"><b>${(D.clients || []).length ? "No matches" : "No hours scheduled yet"}</b>${(D.clients || []).length ? "Try another name." : "This week's schedule will appear here."}</div>`}</div></section>
      <aside class="card side"><table><thead><tr><th>Out of office</th><th class="num">PTO / Holiday</th></tr></thead><tbody>${(D.pto || []).length ? D.pto.map((p, i) => `<tr style="--i:${first ? Math.min(i, 24) : 0};${first ? "" : "animation-duration:0s"}"><td>${esc(p.who)}</td><td>${h(p.h)} hours</td></tr>`).join("") : ""}</tbody></table>${(D.pto || []).length ? "" : `<p class="nobody">Nobody is out this week.</p>`}</aside>
    </div>
    <p class="foot">Hunter Recruitment Advisors · Internal schedule</p>
  </main>`;
  if (fa === "q") { const i = $("#q"); i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
}
document.addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; render(); } });
start();
