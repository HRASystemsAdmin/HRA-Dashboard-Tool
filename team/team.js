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
const ini = (n) => String(n || "?").replace(/["“”]/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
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

/* ---------- view ---------- */
function roleKind(role) {
  const r = String(role || "").toLowerCase();
  if (/os |php|offshore/.test(r)) return "os";
  if (/coord/.test(r)) return "co";
  if (/pod|am|account|src|rc\b/.test(r)) return "am";
  if (/recruit/.test(r)) return "rec";
  return "ot";
}
const ago = (iso) => { if (!iso) return ""; const m = (Date.now() - Date.parse(iso)) / 60000; if (m < 1) return "just now"; if (m < 60) return `${Math.round(m)} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`; return dayLabel(iso.slice(0, 10)); };
function render() {
  const D = S.data || { clients: [], pto: [] }, q = S.q.trim().toLowerCase();
  const isPast = S.share?.current && S.wk < S.share.current;
  const app = $("#app"), first = !app.querySelector(".list");
  const fa = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  // which client rows changed since the last update (soft flash)
  const sig = new Map((D.clients || []).map((c) => [c.name, JSON.stringify(c.people)]));
  const changed = new Set(first ? [] : [...sig].filter(([k, v]) => S.prev.has(k) && S.prev.get(k) !== v).map(([k]) => k));
  S.prev = sig;
  const clients = (D.clients || []).filter((c) => !q || c.name.toLowerCase().includes(q) || (c.dir || "").toLowerCase().includes(q) || c.people.some((p) => p.who.toLowerCase().includes(q)));
  const maxT = Math.max(1, ...(D.clients || []).map((c) => c.total || 0));
  const people = new Map();
  for (const c of D.clients || []) for (const p of c.people) { const r = people.get(p.who) || { who: p.who, h: 0, by: [] }; r.h += p.h; r.by.push({ c: c.name, h: p.h, role: p.role }); people.set(p.who, r); }
  const ptoOf = new Map((D.pto || []).map((p) => [p.who, p.h]));
  const plist = [...people.values()].filter((p) => !q || p.who.toLowerCase().includes(q) || p.by.some((b) => b.c.toLowerCase().includes(q))).sort((a, b) => b.h - a.h || a.who.localeCompare(b.who));
  const hit = (who) => q && who.toLowerCase().includes(q);
  app.innerHTML = `<header class="top"><div class="top-in"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><span class="top-sep"></span><span class="top-for"><small>Team</small><b>Weekly Recruiting Schedule</b></span><span class="top-live"><i></i><span>Live</span></span></div></header>
  <main class="wrap">
    <section class="hero"><div><p class="eyebrow">Hours scheduled</p><h1>Week of ${esc(dayLabel(S.wk))}${isPast ? `<span class="past">Past week</span>` : ""}</h1>${D.updatedAt ? `<p class="upd">Updated ${esc(ago(D.updatedAt))}${D.by ? ` by ${esc(D.by)}` : ""}</p>` : ""}</div>
      <div class="legend"><span style="--c:var(--r-am)"><i></i>Pods / AMs</span><span style="--c:var(--r-rec)"><i></i>Recruiters</span><span style="--c:var(--r-os)"><i></i>OS recruiters</span><span style="--c:var(--r-co)"><i></i>Coordinators</span></div></section>
    <section class="stats">
      <div class="stat" style="--i:0"><b>${h(D.total)}</b><span>Hours scheduled</span></div>
      <div class="stat" style="--i:1"><b>${(D.clients || []).length}</b><span>Clients</span></div>
      <div class="stat" style="--i:2"><b>${D.people || people.size}</b><span>Team members</span></div>
      <div class="stat" style="--i:3"><b>${(D.pto || []).length}</b><span>Out of office</span></div>
    </section>
    <div class="tools"><div class="seg" role="tablist"><button type="button" role="tab" class="${S.view === "client" ? "is-on" : ""}" data-view="client">By client</button><button type="button" role="tab" class="${S.view === "person" ? "is-on" : ""}" data-view="person">By person</button></div>
      <label class="search">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')}<input id="q" type="search" placeholder="Find a client or a name…" value="${esc(S.q)}" autocomplete="off" /></label></div>
    <div class="layout">
      <section class="list">${S.view === "client"
        ? (clients.length ? clients.map((c, i) => `<article class="crow${changed.has(c.name) ? " is-flash" : ""}" style="--i:${first ? Math.min(i, 20) : 0};${first ? "" : "animation-duration:0s"}">
            <div class="cname"><b>${esc(c.name)}</b>${c.dir ? `<small>Director · ${esc(c.dir)}</small>` : ""}</div>
            <div class="ppl">${c.people.map((p) => `<span class="pp${hit(p.who) ? " is-hit" : ""}" style="--c:var(--r-${roleKind(p.role)})" title="${esc(p.role || "")}"><i></i>${esc(p.who)}<em>${h(p.h)}</em></span>`).join("")}</div>
            <div class="tot"><b>${h(c.total)}</b><small>hours</small><div class="bar"><i style="--w:${Math.round((c.total / maxT) * 100)}%"></i></div></div>
          </article>`).join("") : `<div class="empty"><b>${(D.clients || []).length ? "No matches" : "No hours scheduled yet"}</b>${(D.clients || []).length ? "Try another name." : "The schedule for this week will appear here."}</div>`)
        : (plist.length ? `<div class="pgrid">${plist.map((p, i) => `<article class="pcard" style="--i:${first ? Math.min(i, 30) : 0}"><header><span class="av">${esc(ini(p.who))}</span><b>${esc(p.who)}</b><em>${h(p.h)}</em></header><div class="bar"><i style="--w:${Math.min(100, Math.round((p.h / 40) * 100))}%"></i></div><ul>${p.by.sort((a, b) => b.h - a.h).map((b) => `<li><span>${esc(b.c)}</span><span>${h(b.h)}</span></li>`).join("")}</ul>${ptoOf.get(p.who) ? `<span class="pto-tag">Out ${h(ptoOf.get(p.who))} h</span>` : ""}</article>`).join("")}</div>` : `<div class="empty"><b>No matches</b>Try another name.</div>`)}
      </section>
      <aside class="side"><h3>Out of office · PTO / holiday</h3><div class="ooo">${(D.pto || []).length ? D.pto.map((p) => `<div><span>${esc(p.who)}</span><em>${h(p.h)} h</em></div>`).join("") : `<p style="margin:0;color:var(--muted);font-size:13px">Nobody is out this week.</p>`}</div></aside>
    </div>
    <p class="foot">Hunter Recruitment Advisors · Internal schedule</p>
  </main>`;
  if (fa === "q") { const i = $("#q"); i.focus(); try { i.setSelectionRange(pos, pos); } catch {} }
}
document.addEventListener("click", (e) => { const v = e.target instanceof Element && e.target.closest("[data-view]"); if (v) { S.view = v.dataset.view; render(); } });
document.addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; render(); } });
start();
