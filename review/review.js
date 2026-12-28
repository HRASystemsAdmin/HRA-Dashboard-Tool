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
let FORCE_NUDGE = new URLSearchParams(location.search).get("nudge") === "1";   // test only: preview the 2-day reminder (also the button at the bottom)
const NUDGE_MS = 2 * 24 * 3600 * 1000;
const REASONS = { salary: "Salary expectations", exp: "Experience related", other: "Other" };
const LOGOS = { "phoenix products": "../assets/clients/phoenix-products.png" };
const S = { client: "", pool: "", lid: "", links: {}, cands: [], filter: "all", open: null, tab: 0, openMenu: null, drafts: {}, noteOpen: {}, pendNot: {}, blobs: new Map(), first: true };
let fs, db;
const seenKey = "hra_rv_seen_" + token;
let seen = {}; try { seen = JSON.parse(localStorage.getItem(seenKey) || "{}") || {}; } catch {}
const firstVisit = !Object.keys(seen).length;
const logoOf = (n) => LOGOS[String(n || "").trim().toLowerCase()] || "";
const forHtml = () => { const l = logoOf(S.client); return l ? `<img class="for-logo" src="${l}" alt="${esc(S.client)}" />` : `<b>${esc(S.client || "Our client")}</b>`; };

/* ---------- intro ---------- */
const introStart = performance.now();
function endIntro() {
  const el = $("#intro"); if (!el || el.dataset.ending) return; el.dataset.ending = "1";
  const wait = Math.max(0, 2900 - (performance.now() - introStart));
  setTimeout(() => { el.classList.add("is-leaving"); setTimeout(() => { el.classList.add("is-done"); document.body.classList.remove("is-intro"); setTimeout(() => el.remove(), 1000); }, 380); }, wait);
}
setTimeout(endIntro, 5500);   // never hold the page longer than this
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.body.classList.remove("is-intro");

function toast(msg, c) { const t = $("#toast"); t.innerHTML = `<i style="--c:${c || "#12B886"}"></i>${esc(msg)}`; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2600); }
function gate(title, text) { $("#app").innerHTML = `<div class="gate"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><h1>${esc(title)}</h1><p>${esc(text)}</p></div>`; endIntro(); }
const inactive = () => gate("This link isn't active", "Please contact your Hunter Recruitment Advisors account manager for a new link.");

/* ---------- data ---------- */
const candRef = (id) => fs.doc(db, "cr_pool", S.pool, "cands", id);
async function start() {
  if (token.length < 16) return gate("This link isn't complete", "Please open the full link you received from Hunter Recruitment Advisors.");
  try {
    const app = await import(FB + "firebase-app.js"); fs = await import(FB + "firebase-firestore.js");
    db = fs.getFirestore(app.initializeApp(FIREBASE));
    const share = await fs.getDoc(fs.doc(db, "cr_share", token));
    if (!share.exists() || share.data().on !== true || !share.data().pool) return inactive();
    S.client = share.data().client || ""; S.pool = share.data().pool; S.lid = share.data().lid || "";
    const ifor = $("#intro-for"); if (ifor && S.client) { ifor.innerHTML = `<span>Prepared for</span>${forHtml()}`; ifor.classList.toggle("has-logo", Boolean(logoOf(S.client))); }
    fs.onSnapshot(fs.doc(db, "cr_pool", S.pool), (d) => { if (!d.exists() || d.data().on !== true) return inactive(); S.links = d.data().links || {}; if (!S.first) render(); }, () => inactive());
    fs.onSnapshot(fs.collection(db, "cr_pool", S.pool, "cands"), (snap) => {
      S.cands = snap.docs.map((d) => ({ ...d.data(), id: d.id })).filter((c) => !c.archived).sort((a, b) => String(b.at).localeCompare(String(a.at)));
      if (S.first && firstVisit) { S.cands.forEach((c) => { seen[c.id] = 1; }); seen._ = 1; try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch {} }   // first visit: everything here now counts as seen; "New" marks what arrives later
      render(); if (S.first) { S.first = false; endIntro(); }
    }, () => inactive());
  } catch (e) {
    console.error(e);
    gate("We couldn't load the candidates", e?.code === "permission-denied" ? "This link isn't active. Please contact your account manager." : "Please check your connection and refresh the page.");
  }
}

/* ---------- who has the candidate (same rule as the HRA dashboard) ---------- */
const lids = () => { const l = Object.entries(S.links).filter(([, v]) => v && v.on !== false).map(([k]) => k); if (S.lid && !l.includes(S.lid)) l.push(S.lid); return l; };
function stateOf(c) {
  const dec = c.dec || {}, ls = lids();
  const takers = ls.filter((l) => dec[l]?.s === "interested" || dec[l]?.s === "info").sort((a, b) => String(dec[a].at).localeCompare(String(dec[b].at)));
  if (takers.length) return { st: dec[takers[0]].s, owner: takers[0], nots: [] };
  const nots = ls.filter((l) => dec[l]?.s === "not");
  return { st: ls.length && nots.length === ls.length ? "not" : "waiting", owner: "", nots };
}
const mine = (c) => (c.dec || {})[S.lid] || {};
function stOf(c) { if (S.pendNot[c.id]) return "not"; const s = stateOf(c); if (s.owner === S.lid) return s.st; if (mine(c).s === "not") return "not"; return "waiting"; }
const visible = (c) => { if (S.pendNot[c.id]) return true; const s = stateOf(c); return !s.owner || s.owner === S.lid; };
const nudged = (() => { let forced = ""; return (c, list) => {
  if (stOf(c) !== "waiting" || mine(c).s) return false;
  const s = stateOf(c), d = c.dec || {};
  if (s.nots.some((l) => l !== S.lid && Date.now() - Date.parse(d[l]?.at || 0) > NUDGE_MS)) return true;
  if (FORCE_NUDGE) { if (!forced || !list.some((x) => x.id === forced)) forced = (list.find((x) => stOf(x) === "waiting" && !mine(x).s) || {}).id || ""; return c.id === forced; }
  return false;
}; })();
const isNew = (c) => !seen[c.id];

/* ---------- list ---------- */
function decHtml(c, where) {
  const st = stOf(c), open = S.openMenu === where + c.id;
  return `<div class="dec${open ? " is-open" : ""}" data-dec="${where}${esc(c.id)}">
    <button type="button" class="dec-btn is-${st}" data-dec-btn="${where}${esc(c.id)}" aria-haspopup="listbox" aria-expanded="${open}"><span class="dot"></span>${esc(st === "waiting" ? "Select your decision" : ST[st].l)}<span class="car">${svg(I.car)}</span></button>
    <div class="dec-menu" role="listbox">${["interested", "info", "not"].map((k) => `<button type="button" role="option" aria-selected="${st === k}" class="dec-opt o-${k}${st === k ? " is-cur" : ""}" data-pick="${esc(c.id)}|${k}"><i>${svg(ST[k].i)}</i><span>${ST[k].l}<small>${ST[k].d}</small></span></button>`).join("")}</div>
  </div>`;
}
function notesHtml(c, where) {
  const st = stOf(c), m = mine(c), id = esc(c.id);
  if (st === "not") {
    const p = S.pendNot[c.id] || { reason: m.reason || "", other: m.other || "" };
    const sent = m.s === "not" && !S.pendNot[c.id];
    const ready = p.reason && (p.reason !== "other" || (p.other || "").trim());
    return `<div class="notes is-open"><div><div class="notes-in why">
      <label for="r-${where}${id}">Reason</label>
      <select id="r-${where}${id}" class="why-sel${p.reason ? "" : " is-empty"}" data-reason="${id}"><option value="">Select a reason…</option>${Object.entries(REASONS).map(([k, l]) => `<option value="${k}"${p.reason === k ? " selected" : ""}>${l}</option>`).join("")}</select>
      ${p.reason === "other" ? `<textarea data-other="${id}" maxlength="2000" placeholder="Please tell us a little more…">${esc(p.other || "")}</textarea>` : ""}
      <div class="why-row">${sent ? `<small class="why-sent">${svg(I.yes, 13)}Sent ${esc(stamp(m.at))}</small>` : `<small class="why-hint">${p.reason === "other" ? "Add a few words to send your answer." : "Pick a reason to send your answer."}</small><button type="button" class="btn btn-p btn-no" data-sendnot="${id}"${ready ? "" : " disabled"}>Send</button>`}</div>
    </div></div></div>`;
  }
  const open = st !== "waiting" || S.noteOpen[c.id];
  const v = S.drafts[c.id] ?? m.note ?? "";
  const label = st === "info" ? "What would you like to know?" : "Notes or next steps";
  return `<div class="notes${open ? " is-open" : ""}"><div><div class="notes-in">
    <label for="n-${where}${id}">${label}</label>
    <textarea id="n-${where}${id}" data-note="${id}" maxlength="4000" placeholder="${st === "info" ? "Your questions for us…" : "Add a note for the HRA team…"}">${esc(v)}</textarea>
    <div class="notes-row"><small>${m.note ? `Saved ${esc(stamp(m.at))}` : ""}</small><button type="button" class="btn btn-p" data-save="${id}"${(S.drafts[c.id] ?? m.note ?? "") === (m.note ?? "") ? " disabled" : ""}>Save note</button></div>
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
function stamp(iso) { if (!iso) return ""; const d = new Date(iso); return `${d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })} · ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`; }
function render() {
  const vis = S.cands.filter(visible);
  if (S.open && !vis.some((c) => c.id === S.open)) closeDetail();
  const n = (k) => vis.filter((c) => stOf(c) === k).length;
  const list = vis.filter((c) => S.filter === "all" || stOf(c) === S.filter);
  const waiting = n("waiting"), nudges = vis.filter((c) => nudged(c, vis)).length;
  const app = $("#app"), firstPaint = !app.querySelector(".rows");
  const fa = document.activeElement, focusKey = fa?.dataset?.note ? ["note", fa.dataset.note] : fa?.dataset?.other ? ["other", fa.dataset.other] : null, selStart = fa?.selectionStart;
  app.innerHTML = `<header class="top"><div class="top-in"><img src="../assets/logo.png" alt="Hunter Recruitment Advisors" /><span class="top-sep"></span><span class="top-for"><small>Prepared for</small>${forHtml()}</span><span class="top-live"><i></i><span>Live</span></span></div></header>
  <main class="wrap">
    <section class="hero"><div><h1>Candidate review</h1></div>
      <div class="seg" role="tablist">${[["all", "All", vis.length], ["waiting", "Awaiting", waiting], ["interested", "Interested", n("interested")], ["info", "More info", n("info")], ["not", "Not interested", n("not")]].map(([k, l, c]) => `<button type="button" role="tab" aria-selected="${S.filter === k}" class="${S.filter === k ? "is-on" : ""}" data-filter="${k}">${l}<b>${c}</b></button>`).join("")}</div></section>
    ${nudges ? `<p class="nudge"><i></i>${nudges === 1 ? "1 candidate is" : `${nudges} candidates are`} waiting for your feedback</p>` : ""}
    <section class="rows">${list.length ? list.map((c, i) => `<article class="row is-${stOf(c)}${nudged(c, vis) ? " is-nudge" : ""}" style="--i:${firstPaint ? Math.min(i, 12) : 0};${firstPaint ? "--d:120ms" : "animation-duration:0s"}">
      <div class="row-open" role="button" tabindex="0" data-open="${esc(c.id)}|0"><span class="av">${esc(ini(c.name))}</span><span class="row-t"><b>${esc(c.name)}${isNew(c) ? `<span class="new">New</span>` : ""}</b><span class="pos">${esc(c.position || "Candidate")}</span>${contactHtml(c)}<small class="sub">Submitted ${esc(stamp(c.at))}${nudged(c, vis) ? ` · <em>Awaiting your feedback</em>` : ""}</small></span></div>
      <div class="chips">${fileChips(c)}</div>
      <div class="row-dec">${decHtml(c, "c")}</div>
      <div class="row-notes">${notesHtml(c, "c")}</div>
    </article>`).join("") : `<div class="empty"><b>${vis.length ? "Nothing here" : "No candidates yet"}</b>${vis.length ? "Try another filter." : "Your HRA team will add candidates here for you to review."}</div>`}</section>
    <p class="foot">Hunter Recruitment Advisors · Confidential candidate information</p>
    <p class="testbar"><button type="button" class="testbtn" data-testnudge>${FORCE_NUDGE ? "Hide" : "Test"} 2-day note</button></p>
  </main>`;
  if (focusKey) { const t = app.querySelector(`[data-${focusKey[0]}="${CSS.escape(focusKey[1])}"]`); if (t) { t.focus(); try { t.setSelectionRange(selStart, selStart); } catch {} } }
  if (S.open) renderSide();
}

/* ---------- decisions ---------- */
async function writeMine(id, val) {
  const c = S.cands.find((x) => x.id === id); if (!c) return false;
  const prev = c.dec; c.dec = { ...(c.dec || {}), [S.lid]: val }; render();
  try { await fs.updateDoc(candRef(id), { [`dec.${S.lid}`]: val }); return true; }
  catch (e) { console.error(e); c.dec = prev; render(); toast("That didn't save. Please try again.", "#E5484D"); return false; }
}
async function pick(id, st) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  S.openMenu = null; S.noteOpen[id] = true;
  if (st === "not") { if (mine(c).s !== "not") S.pendNot[id] = { reason: "", other: "" }; render(); setTimeout(() => document.querySelector(`[data-reason="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }), 380); return; }
  delete S.pendNot[id];
  const ok = await writeMine(id, { s: st, note: S.drafts[id] ?? mine(c).note ?? "", reason: "", other: "", at: new Date().toISOString() });
  if (ok) { delete S.drafts[id]; toast(`${c.name} · ${ST[st].l}`, st === "interested" ? "#12B886" : "#E0A800"); setTimeout(() => document.querySelector(`[data-note="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }), 420); }
}
async function sendNot(id) {
  const c = S.cands.find((x) => x.id === id), p = S.pendNot[id] || { reason: mine(c || {}).reason, other: mine(c || {}).other }; if (!c || !p.reason || (p.reason === "other" && !(p.other || "").trim())) return;
  const ok = await writeMine(id, { s: "not", note: "", reason: p.reason, other: p.reason === "other" ? p.other.trim().slice(0, 2000) : "", at: new Date().toISOString() });
  if (ok) { delete S.pendNot[id]; render(); toast(`${c.name} · Not interested`, "#E5484D"); }
}
async function saveNote(id) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  const note = (S.drafts[id] ?? mine(c).note ?? "").slice(0, 4000);
  const ok = await writeMine(id, { ...mine(c), note, at: mine(c).at || new Date().toISOString() });
  if (ok) { delete S.drafts[id]; render(); toast("Note saved"); }
}

/* ---------- detail view with the built-in viewer ---------- */
function tabsOf(c) { const ls = fileLabels(c); return [...(c.files || []).map((f, i) => ({ k: i, f, l: ls[i], ico: f.kind === "shot" ? I.img : I.doc })), ...(c.email ? [{ k: "mail", l: "Candidate's email", ico: I.mail }] : [])]; }
function openDetail(id, tab) {
  const c = S.cands.find((x) => x.id === id); if (!c) return;
  S.open = id; const tabs = tabsOf(c); S.tab = tab === "mail" ? tabs.findIndex((t) => t.k === "mail") : Number(tab) || 0; if (S.tab < 0) S.tab = 0;
  if (!seen[id]) { seen[id] = 1; try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch {} }
  if (S.lid && !(c.viewed || {})[S.lid]) fs.updateDoc(candRef(id), { [`viewed.${S.lid}`]: new Date().toISOString() }).catch(() => {});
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
  side.innerHTML = `<h3>Your decision</h3>${decHtml(c, "d")}${notesHtml(c, "d")}<div class="meta">Submitted <b>${esc(stamp(c.at))}</b>${c.by ? ` by <b>${esc(c.by)}</b>` : ""}<br/>${mine(c).s ? `Your answer: <b>${esc(ST[mine(c).s].l)}</b> · ${esc(stamp(mine(c).at))}` : ""}</div>`;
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
  const parts = await Promise.all(Array.from({ length: f.n || 1 }, (_, i) => fs.getDoc(fs.doc(db, "cr_pool", S.pool, "files", `${f.fid}_${i}`)).then((d) => (d.exists() ? d.data().d || "" : ""))));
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
  if (t.closest("[data-testnudge]")) { FORCE_NUDGE = !FORCE_NUDGE; render(); return; }
  const sn = t.closest("[data-sendnot]"); if (sn) { sendNot(sn.dataset.sendnot); return; }
  const f = t.closest("[data-filter]"); if (f) { S.filter = f.dataset.filter; render(); return; }
  if (t.closest("[data-stop]")) return;
  const o = t.closest("[data-open]"); if (o) { const [id, tab] = o.dataset.open.split("|"); openDetail(id, tab); return; }
  const tb = t.closest("[data-tab]"); if (tb) { S.tab = Number(tb.dataset.tab); showTab(); return; }
  const z = t.closest("[data-zoom]"); if (z) { z.classList.toggle("is-zoom"); return; }
  if (t.closest("[data-close]") || t.id === "det") closeDetail();
});
document.addEventListener("change", (e) => {
  const id = e.target?.dataset?.reason; if (!id) return;
  const c = S.cands.find((x) => x.id === id); const m = mine(c || {});
  S.pendNot[id] = { reason: e.target.value, other: (S.pendNot[id] || m).other || "" }; render();
  if (e.target.value === "other") setTimeout(() => document.querySelector(`[data-other="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }), 50);
});
document.addEventListener("input", (e) => {
  const oid = e.target?.dataset?.other;
  if (oid) { const c = S.cands.find((x) => x.id === oid); const p = S.pendNot[oid] || { reason: mine(c || {}).reason || "other", other: "" }; p.other = e.target.value; S.pendNot[oid] = p; document.querySelectorAll(`[data-other="${CSS.escape(oid)}"]`).forEach((x) => { if (x !== e.target) x.value = e.target.value; }); document.querySelectorAll(`[data-sendnot="${CSS.escape(oid)}"]`).forEach((b) => { b.disabled = !e.target.value.trim(); }); if (!document.querySelector(`[data-sendnot="${CSS.escape(oid)}"]`)) render(); return; }
  const id = e.target?.dataset?.note; if (!id) return;
  const c = S.cands.find((x) => x.id === id); S.drafts[id] = e.target.value;
  document.querySelectorAll(`[data-note="${CSS.escape(id)}"]`).forEach((x) => { if (x !== e.target) x.value = e.target.value; });
  document.querySelectorAll(`[data-save="${CSS.escape(id)}"]`).forEach((b) => { b.disabled = e.target.value === (mine(c || {}).note ?? ""); });
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target?.matches?.(".row-open")) { e.preventDefault(); e.target.click(); return; }
  if (e.key === "Escape") { if (S.openMenu) { S.openMenu = null; document.querySelectorAll(".dec.is-open").forEach((d) => d.classList.remove("is-open")); } else if (S.open) closeDetail(); }
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && e.target?.dataset?.note) saveNote(e.target.dataset.note);
  if (S.open && !e.target.closest?.("textarea") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { const c = S.cands.find((x) => x.id === S.open); const n = tabsOf(c).length; if (n > 1) { S.tab = (S.tab + (e.key === "ArrowRight" ? 1 : n - 1)) % n; showTab(); } }
});
start();
