// HRA · Candidate Review — public client page (no sign-in).
// The private link carries a long random code (?c=…). The Firestore rules only let this page read the
// candidates under that code while the link is on, and only change the decision and the notes.
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const FIREBASE = {
  apiKey: "AIzaSyCil1W-ab6RniMUIAN_7Ye_q6jOmRc4mFA",
  authDomain: "hra-dashboard-d8fa9.firebaseapp.com",
  projectId: "hra-dashboard-d8fa9",
  appId: "1:726901435741:web:f255b432ef64ecca9a4cb4"
};
const DOCX = ["https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js", "https://cdn.jsdelivr.net/npm/docx-preview@0.3.5/dist/docx-preview.min.js"];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ini = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const svg = (p, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  car: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', dl: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
  yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M7 7l10 10M17 7L7 17"/>', q: '<path d="M9.2 9a3 3 0 0 1 5.6 1.4c0 2-2.8 2.4-2.8 4.1"/><path d="M12 18.2h.01"/>'
};
const ST = {
  waiting: { l: "Awaiting your review", s: "Awaiting review" },
  interested: { l: "Interested", s: "Interested", d: "Move forward with this candidate", i: I.yes },
  info: { l: "Need more information", s: "Need more info", d: "Ask a question before deciding", i: I.q },
  not: { l: "Not interested", s: "Not interested", d: "Pass on this candidate", i: I.no }
};
const token = (new URLSearchParams(location.search).get("c") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 64);
const S = { client: "", cands: [], filter: "all", open: null, tab: 0, openMenu: null, drafts: {}, noteOpen: {}, blobs: new Map(), first: true };
let fs, db;
const seenKey = "hra_rv_seen_" + token;
let seen = {}; try { seen = JSON.parse(localStorage.getItem(seenKey) || "{}") || {}; } catch {}
const firstVisit = !Object.keys(seen).length;

/* ---------- intro ---------- */
const introStart = performance.now();
function endIntro() {
  const el = $("#intro"); if (!el || el.classList.contains("is-done")) return;
  const wait = Math.max(0, 1250 - (performance.now() - introStart));
  setTimeout(() => { el.classList.add("is-leaving"); setTimeout(() => { el.classList.add("is-done"); setTimeout(() => el.remove(), 600); }, 260); }, wait);
}
setTimeout(endIntro, 4000);   // never hold the page longer than this

function toast(msg, c) { const t = $("#toast"); t.innerHTML = `<i style="--c:${c || "#12B886"}"></i>${esc(msg)}`; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2600); }
function gate(title, text) { $("#app").innerHTML = `<div class="gate"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><h1>${esc(title)}</h1><p>${esc(text)}</p></div>`; endIntro(); }

/* ---------- data ---------- */
async function start() {
  if (token.length < 16) return gate("This link isn't complete", "Please open the full link you received from Hunter Recruitment Advisors.");
  try {
    const app = await import(FB + "firebase-app.js"); fs = await import(FB + "firebase-firestore.js");
    db = fs.getFirestore(app.initializeApp(FIREBASE));
    const share = await fs.getDoc(fs.doc(db, "cr_share", token));
    if (!share.exists() || share.data().on !== true) return gate("This link isn't active", "Please contact your Hunter Recruitment Advisors account manager for a new link.");
    S.client = share.data().client || "";
    fs.onSnapshot(fs.collection(db, "cr_share", token, "cands"), (snap) => {
      S.cands = snap.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
      if (S.first && firstVisit) { S.cands.forEach((c) => { seen[c.id] = 1; }); seen._ = 1; try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch {} }   // first visit: everything here now counts as seen; "New" marks what arrives later
      render(); if (S.first) { S.first = false; endIntro(); }
    }, () => gate("This link isn't active", "Please contact your Hunter Recruitment Advisors account manager for a new link."));
  } catch (e) {
    console.error(e);
    gate("We couldn't load the candidates", e?.code === "permission-denied" ? "This link isn't active. Please contact your account manager." : "Please check your connection and refresh the page.");
  }
}

/* ---------- list ---------- */
const stOf = (c) => ST[c.status] ? c.status : "waiting";
const isNew = (c) => !seen[c.id];
function decHtml(c, where) {
  const st = stOf(c), open = S.openMenu === where + c.id;
  return `<div class="dec${open ? " is-open" : ""}" data-dec="${where}${esc(c.id)}">
    <button type="button" class="dec-btn is-${st}" data-dec-btn="${where}${esc(c.id)}" aria-haspopup="listbox" aria-expanded="${open}"><span class="dot"></span>${esc(st === "waiting" ? "Select your decision" : ST[st].l)}<span class="car">${svg(I.car)}</span></button>
    <div class="dec-menu" role="listbox">${["interested", "info", "not"].map((k) => `<button type="button" role="option" aria-selected="${st === k}" class="dec-opt o-${k}${st === k ? " is-cur" : ""}" data-pick="${esc(c.id)}|${k}"><i>${svg(ST[k].i)}</i><span>${ST[k].l}<small>${ST[k].d}</small></span></button>`).join("")}</div>
  </div>`;
}
function notesHtml(c, where) {
  const st = stOf(c), open = st !== "waiting" || S.noteOpen[c.id];
  const v = S.drafts[c.id] ?? c.note ?? "";
  const label = st === "info" ? "What would you like to know?" : st === "not" ? "Reason (optional)" : "Notes or next steps";
  return `<div class="notes${open ? " is-open" : ""}"><div><div class="notes-in">
    <label for="n-${where}${esc(c.id)}">${label}</label>
    <textarea id="n-${where}${esc(c.id)}" data-note="${esc(c.id)}" maxlength="4000" placeholder="${st === "info" ? "Your questions for us…" : "Add a note for the HRA team…"}">${esc(v)}</textarea>
    <div class="notes-row"><small>${c.statusAt && c.note ? `Saved ${esc(when(c.statusAt))}` : ""}</small><button type="button" class="btn btn-p" data-save="${esc(c.id)}"${(S.drafts[c.id] ?? c.note ?? "") === (c.note ?? "") ? " disabled" : ""}>Save note</button></div>
  </div></div></div>`;
}
const KIND = { cv: "CV", cover: "Cover letter", shot: "Screenshot", other: "Document" };
function fileLabels(c) { const files = c.files || [], cnt = {}, n = {}; files.forEach((f) => { cnt[f.kind] = (cnt[f.kind] || 0) + 1; }); return files.map((f) => { n[f.kind] = (n[f.kind] || 0) + 1; return (KIND[f.kind] || "Document") + (cnt[f.kind] > 1 ? " " + n[f.kind] : ""); }); }
function fileChips(c) {
  const ls = fileLabels(c);
  return `${(c.files || []).map((f, i) => `<button type="button" class="chip" data-open="${esc(c.id)}|${i}">${svg(f.kind === "shot" ? I.img : I.doc, 14)}${esc(ls[i])}</button>`).join("")}${c.email ? `<button type="button" class="chip" data-open="${esc(c.id)}|mail">${svg(I.mail, 14)}Email</button>` : ""}`;
}
function contactHtml(c) {
  const parts = [c.cEmail && `<a href="mailto:${esc(c.cEmail)}" data-stop>${esc(c.cEmail)}</a>`, c.phone && `<a href="tel:${esc(String(c.phone).replace(/[^0-9+]/g, ""))}" data-stop>${esc(c.phone)}</a>`, c.loc && `<span>${svg(I.pin, 12)}${esc(c.loc)}</span>`].filter(Boolean);
  return parts.length ? `<small class="contact">${parts.join("")}</small>` : "";
}
function when(iso) { if (!iso) return ""; const d = new Date(iso), m = (Date.now() - d) / 60000; if (m < 1) return "just now"; if (m < 60) return `${Math.round(m)} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`; return d.toLocaleDateString([], { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); }
function render() {
  if (S.open && !S.cands.some((c) => c.id === S.open)) closeDetail();
  const n = (k) => S.cands.filter((c) => stOf(c) === k).length;
  const list = S.cands.filter((c) => S.filter === "all" || stOf(c) === S.filter);
  const waiting = n("waiting");
  const app = $("#app"), firstPaint = !app.firstChild || !app.querySelector(".grid");
  const focusId = document.activeElement?.dataset?.note, selStart = document.activeElement?.selectionStart;
  app.innerHTML = `<header class="top"><div class="top-in"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><span class="top-sep"></span><span class="top-for"><small>Prepared for</small><b>${esc(S.client || "Our client")}</b></span><span class="top-live"><i></i><span>Live</span></span></div></header>
  <main class="wrap">
    <section class="hero"><div><p class="eyebrow">Candidate review</p><h1>${waiting ? `${waiting} candidate${waiting === 1 ? "" : "s"} awaiting your review` : S.cands.length ? "You're all caught up" : "Candidates will appear here"}</h1><p>Open a profile to read the resume, then choose a decision. The HRA team sees your answers right away.</p></div>
      <div class="seg" role="tablist">${[["all", "All", S.cands.length], ["waiting", "Awaiting", waiting], ["interested", "Interested", n("interested")], ["info", "More info", n("info")], ["not", "Not interested", n("not")]].map(([k, l, c]) => `<button type="button" role="tab" aria-selected="${S.filter === k}" class="${S.filter === k ? "is-on" : ""}" data-filter="${k}">${l}<b>${c}</b></button>`).join("")}</div></section>
    <section class="rows">${list.length ? list.map((c, i) => `<article class="row is-${stOf(c)}" style="--i:${firstPaint ? Math.min(i, 12) : 0};${firstPaint ? "--d:120ms" : "animation-duration:0s"}">
      <div class="row-open" role="button" tabindex="0" data-open="${esc(c.id)}|0"><span class="av">${esc(ini(c.name))}</span><span class="row-t"><b>${esc(c.name)}${isNew(c) ? `<span class="new">New</span>` : ""}</b><span class="pos">${esc(c.position || "Candidate")}</span>${contactHtml(c)}</span></div>
      <div class="chips">${fileChips(c)}</div>
      <div class="row-dec">${decHtml(c, "c")}</div>
      <div class="row-notes">${notesHtml(c, "c")}</div>
    </article>`).join("") : `<div class="empty"><b>${S.cands.length ? "Nothing here" : "No candidates yet"}</b>${S.cands.length ? "Try another filter." : "Your HRA team will add candidates here for you to review."}</div>`}</section>
    <p class="foot">Hunter Recruitment Advisors · Confidential candidate information</p>
  </main>`;
  if (focusId) { const t = app.querySelector(`[data-note="${CSS.escape(focusId)}"]`); if (t) { t.focus(); try { t.setSelectionRange(selStart, selStart); } catch {} } }
  if (S.open) renderSide();
}

/* ---------- decisions ---------- */
async function pick(id, st) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  S.openMenu = null; S.noteOpen[id] = true;
  const prev = c.status; c.status = st; c.statusAt = new Date().toISOString(); render();
  try { await fs.updateDoc(fs.doc(db, "cr_share", token, "cands", id), { status: st, statusAt: c.statusAt, note: S.drafts[id] ?? c.note ?? "" }); delete S.drafts[id]; toast(`${c.name} · ${ST[st].l}`, st === "interested" ? "#12B886" : st === "not" ? "#E5484D" : "#E0A800"); setTimeout(() => document.querySelector(`[data-note="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }), 420); }
  catch (e) { console.error(e); c.status = prev; render(); toast("That didn't save. Please try again.", "#E5484D"); }
}
async function saveNote(id) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  const note = (S.drafts[id] ?? c.note ?? "").slice(0, 4000);
  try { await fs.updateDoc(fs.doc(db, "cr_share", token, "cands", id), { note, statusAt: new Date().toISOString(), status: stOf(c) }); delete S.drafts[id]; toast("Note saved"); }
  catch (e) { console.error(e); toast("That didn't save. Please try again.", "#E5484D"); }
}

/* ---------- detail view with the built-in viewer ---------- */
function tabsOf(c) { const ls = fileLabels(c); return [...(c.files || []).map((f, i) => ({ k: i, f, l: ls[i], ico: f.kind === "shot" ? I.img : I.doc })), ...(c.email ? [{ k: "mail", l: "Candidate's email", ico: I.mail }] : [])]; }
function openDetail(id, tab) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  S.open = id; const tabs = tabsOf(c); S.tab = tab === "mail" ? tabs.findIndex((t) => t.k === "mail") : Number(tab) || 0; if (S.tab < 0) S.tab = 0;
  if (!seen[id]) { seen[id] = 1; try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch {} }
  if (!c.viewedAt) fs.updateDoc(fs.doc(db, "cr_share", token, "cands", id), { viewedAt: new Date().toISOString() }).catch(() => {});
  let el = $("#det"); if (!el) { el = document.createElement("div"); el.id = "det"; el.className = "det"; document.body.appendChild(el); requestAnimationFrame(() => el.classList.add("is-open")); }
  el.innerHTML = `<div class="det-p" role="dialog" aria-modal="true" aria-label="${esc(c.name)}">
    <header class="det-h"><span class="av">${esc(ini(c.name))}</span><span class="card-t"><b>${esc(c.name)}</b><span>${esc(c.position || "Candidate")}</span>${contactHtml(c)}</span><span id="det-dl"></span><button type="button" class="x" data-close aria-label="Close">${svg(I.x, 18)}</button></header>
    <section class="view"><nav class="tabs" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" class="tab${i === S.tab ? " is-on" : ""}" data-tab="${i}">${svg(t.ico, 14)}${esc(t.l)}</button>`).join("")}</nav><div class="view-b" id="view-b"></div></section>
    <aside class="side" id="side"></aside></div>`;
  document.body.style.overflow = "hidden";
  renderSide(); showTab();
  setTimeout(() => $("#det .x")?.focus({ preventScroll: true }), 50);
}
function renderSide() {
  const c = S.cands.find((x) => x.id === S.open), side = $("#side"); if (!c || !side) return;
  const f = document.activeElement?.dataset?.note, pos = document.activeElement?.selectionStart;
  side.innerHTML = `<h3>Your decision</h3>${decHtml(c, "d")}${notesHtml(c, "d")}<div class="meta">Submitted <b>${esc(when(c.at))}</b>${c.by ? ` by <b>${esc(c.by)}</b>` : ""}<br/>${c.statusAt && stOf(c) !== "waiting" ? `Your answer: <b>${esc(ST[stOf(c)].l)}</b> · ${esc(when(c.statusAt))}` : ""}</div>`;
  if (f) { const t = side.querySelector(`[data-note="${CSS.escape(f)}"]`); if (t) { t.focus(); try { t.setSelectionRange(pos, pos); } catch {} } }
}
function closeDetail() { const el = $("#det"); S.open = null; if (!el) return; el.classList.remove("is-open"); document.body.style.overflow = ""; setTimeout(() => el.remove(), 300); render(); }
let docxLib = null;
function loadDocx() {
  if (window.docx?.renderAsync) return Promise.resolve(window.docx);
  const add = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.crossOrigin = "anonymous"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return docxLib ||= add(DOCX[0]).then(() => add(DOCX[1])).then(() => window.docx).catch((e) => { docxLib = null; throw e; });
}
async function fileBlob(f) {
  if (S.blobs.has(f.fid)) return S.blobs.get(f.fid);
  const parts = await Promise.all(Array.from({ length: f.n || 1 }, (_, i) => fs.getDoc(fs.doc(db, "cr_share", token, "files", `${f.fid}_${i}`)).then((d) => (d.exists() ? d.data().d || "" : ""))));
  const bin = atob(parts.join("")), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const blob = new Blob([u8], { type: f.type }), out = { blob, url: URL.createObjectURL(blob) };
  S.blobs.set(f.fid, out); return out;
}
async function showTab() {
  const c = S.cands.find((x) => x.id === S.open), body = $("#view-b"), dl = $("#det-dl"); if (!c || !body) return;
  const t = tabsOf(c)[S.tab], myTab = S.tab, my = S.open;
  document.querySelectorAll("#det .tab").forEach((b, i) => b.classList.toggle("is-on", i === S.tab));
  if (dl) dl.innerHTML = "";
  if (!t) { body.innerHTML = `<p class="msg">No files were attached for this candidate.</p>`; return; }
  if (t.k === "mail") { body.innerHTML = `<div class="mail">${esc(c.email)}</div>`; return; }
  body.innerHTML = `<div class="spin" aria-label="Loading"></div>`;
  try {
    const { blob, url } = await fileBlob(t.f); if (S.open !== my || S.tab !== myTab) return;
    if (dl) dl.innerHTML = `<a class="btn btn-g" href="${url}" download="${esc(t.f.name)}">${svg(I.dl, 15)}Download</a>`;
    if (/^image\//.test(t.f.type)) body.innerHTML = `<img src="${url}" alt="${esc(t.f.name)}" data-zoom />`;
    else if (/pdf/.test(t.f.type)) body.innerHTML = `<iframe src="${url}#view=FitH&toolbar=1" title="${esc(t.f.name)}"></iframe>`;
    else if (/officedocument|\.docx$/i.test(t.f.type + " " + t.f.name)) { const d = await loadDocx(); if (S.open !== my || S.tab !== myTab) return; body.innerHTML = `<div style="width:100%"></div>`; await d.renderAsync(blob, body.firstChild, null, { inWrapper: true, ignoreLastRenderedPageBreak: true, breakPages: true }); }
    else body.innerHTML = `<p class="msg">This file type can't be shown here. Use Download to open it.</p>`;
  } catch (e) { console.error(e); if (S.open === my) body.innerHTML = `<p class="msg">We couldn't open this file. Please try Download or refresh the page.</p>`; }
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target instanceof Element ? e.target : null; if (!t) return;
  const db_ = t.closest("[data-dec-btn]");
  if (db_) { const k = db_.dataset.decBtn; S.openMenu = S.openMenu === k ? null : k; document.querySelectorAll(".dec").forEach((d) => { const on = d.dataset.dec === S.openMenu; d.classList.toggle("is-open", on); if (on) d.classList.toggle("is-up", d.getBoundingClientRect().bottom + 230 > innerHeight && d.getBoundingClientRect().top > 260); d.querySelector(".dec-btn")?.setAttribute("aria-expanded", on); }); return; }
  const p = t.closest("[data-pick]"); if (p) { const [id, st] = p.dataset.pick.split("|"); pick(id, st); return; }
  if (S.openMenu && !t.closest(".dec")) { S.openMenu = null; document.querySelectorAll(".dec.is-open").forEach((d) => d.classList.remove("is-open")); }
  const sv = t.closest("[data-save]"); if (sv) { saveNote(sv.dataset.save); return; }
  const f = t.closest("[data-filter]"); if (f) { S.filter = f.dataset.filter; render(); return; }
  if (t.closest("[data-stop]")) return;
  const o = t.closest("[data-open]"); if (o) { const [id, tab] = o.dataset.open.split("|"); openDetail(id, tab); return; }
  const tb = t.closest("[data-tab]"); if (tb) { S.tab = Number(tb.dataset.tab); showTab(); return; }
  const z = t.closest("[data-zoom]"); if (z) { z.classList.toggle("is-zoom"); return; }
  if (t.closest("[data-close]") || t.id === "det") closeDetail();
});
document.addEventListener("input", (e) => {
  const id = e.target?.dataset?.note; if (!id) return;
  const c = S.cands.find((x) => x.id === id); S.drafts[id] = e.target.value;
  document.querySelectorAll(`[data-note="${CSS.escape(id)}"]`).forEach((x) => { if (x !== e.target) x.value = e.target.value; });
  document.querySelectorAll(`[data-save="${CSS.escape(id)}"]`).forEach((b) => { b.disabled = e.target.value === (c?.note ?? ""); });
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target?.matches?.(".row-open")) { e.preventDefault(); e.target.click(); return; }
  if (e.key === "Escape") { if (S.openMenu) { S.openMenu = null; document.querySelectorAll(".dec.is-open").forEach((d) => d.classList.remove("is-open")); } else if (S.open) closeDetail(); }
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && e.target?.dataset?.note) saveNote(e.target.dataset.note);
  if (S.open && !e.target.closest?.("textarea") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { const c = S.cands.find((x) => x.id === S.open); const n = tabsOf(c).length; if (n > 1) { S.tab = (S.tab + (e.key === "ArrowRight" ? 1 : n - 1)) % n; showTab(); } }
});
start();
