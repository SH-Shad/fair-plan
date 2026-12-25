import { employers, fair, majorNames, student } from "./data.js";
import { GO_BACK_AFTER, MAP, MIN_FIT, boothAt, fit, makePlan, route, timeToSeeEveryone, waitAt } from "./planner.js";

const byId = Object.fromEntries(employers.map((e) => [e.id, e]));
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;
const clockAm = (m) => `${clock(m)} ${m < 720 ? "AM" : "PM"}`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const span = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : plural(m / 60, "hour"));

/* ---------- State ---------- */

const KEY = "fair-plan-v2";
const fresh = () => ({
  start: 660, stay: 90, sponsorship: false,
  order: null,       // booth ids still to visit; null until the student asks for a plan
  pinned: [], skipped: [], done: [], late: 0, notes: {},
  here: null,        // { id, time }: the last booth the student was standing at, and when
  later: {},         // booth id -> { why, seen, from, stops }: come back after `stops` others, not before `from`
  busier: {},        // booth id -> times reported too crowded, which raises its line estimate
  following: employers.filter((e) => e.following).map((e) => e.id),
});
let state = load();
let undo = null;
const ui = { open: null, showAll: false, search: "", major: false, followingOnly: false };

function load() {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: the plan just won't persist */ }
}

const fits = () => Object.fromEntries(employers.map((e) =>
  [e.id, fit({ ...e, following: state.following.includes(e.id) }, student, state)]));
const endTime = () => Math.min(fair.closes, state.start + state.stay);
const now = () => (state.here?.time ?? state.start) + state.late;
const started = () => Boolean(state.here || state.late);
/** An employer, with its line adjusted for what the student has seen today. */
const live = (id) => ({ ...byId[id], line: byId[id].line + (state.busier[id] ?? 0) });

function compute(seed, F = fits()) {
  return makePlan({
    seed, fits: F, byId: Object.fromEntries(employers.map((e) => [e.id, live(e.id)])),
    start: now(), end: endTime(), at: state.here?.id ?? null,
    notBefore: Object.fromEntries(Object.entries(state.later).map(([id, l]) => [id, l.from])),
    after: Object.fromEntries(Object.entries(state.later).map(([id, l]) => [id, l.stops])),
    pinned: state.pinned, exclude: [...state.skipped, ...state.done.map((d) => d.id)],
  });
}

const names = (ids) => {
  const n = ids.map((id) => byId[id].name);
  return n.length > 2 ? `${n.slice(0, 2).join(", ")} and ${n.length - 2} more` : n.join(" and ");
};

/** Apply a change, re-plan, and say what moved. `scratch` rebuilds instead of adjusting. */
function change(edit, { scratch = false, say = "", ignore = [] } = {}) {
  const before = structuredClone(state), old = state.order ?? [];
  edit(state);
  const p = compute(scratch || !state.order ? null : state.order);
  state.order = p.order;
  if (p.unplaced.length) state.pinned = state.pinned.filter((id) => !p.unplaced.includes(id));
  save(); render();
  const gone = old.filter((id) => !p.order.includes(id) && !ignore.includes(id));
  const came = p.order.filter((id) => !old.includes(id) && !ignore.includes(id));
  const parts = [typeof say === "function" ? say(p) : say];
  if (p.unplaced.length) parts.push(`${names(p.unplaced)} can't fit in the time you have.`);
  if (before.order) {
    if (came.length) parts.push(`Added ${names(came)}.`);
    if (gone.length) parts.push(`Dropped ${names(gone)}.`);
  }
  toast(parts.filter(Boolean).join(" "), before.order ? before : null);
}

let timer;
function toast(message, snapshot = null) {
  undo = snapshot;
  if (!message) { $("#toast").classList.remove("show"); return; }
  $("#toast").innerHTML = `<span>${esc(message)}</span>${snapshot ? `<button data-do="undo">Undo</button>` : ""}`;
  $("#toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("#toast").classList.remove("show"), 9000);
}

/* ---------- Pieces ---------- */

const icons = {
  home: "M3 11l9-7 9 7v9h-6v-6H9v6H3z", jobs: "M3 8h18v12H3zM9 8V4h6v4M3 13h18",
  center: "M3 9l9-5 9 5-9 5zM7 11.5V17c3 2.500 7 2.500 10 0v-5.500", events: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  inbox: "M4 5h16v14H4zM4 7l8 6 8-6", people: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1-4 4-5 8-5s7 1 8 5",
  save: "M6 4h12v16l-6-4-6 4z", check: "M5 12.500l4.500 4.500L19 7.500", search: "M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500",
};
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[n]}"/></svg>`;
const tints = ["#FFD9CC", "#DCE6FF", "#D9F3E5", "#FBE3F3", "#FFEBB8", "#D5F1F5"];
const logo = (e) => `<span class="logo" style="background:${tints[(e.name.charCodeAt(0) + e.name.length) % 6]}" aria-hidden="true">${e.name[0]}</span>`;
const view = () => (location.hash === "#plan" ? "plan" : "employers");

function renderNav() {
  const items = [["home", "Home"], ["jobs", "Jobs"], ["center", "Career center"], ["events", "Events"], ["people", "People"], ["inbox", "Inbox"]];
  $("#nav").innerHTML = `
    <span class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#D3FB52"/><path d="M16 5a9 9 0 00-9 9c0 6.500 9 13.500 9 13.500S25 20.500 25 14a9 9 0 00-9-9z" fill="#052326"/><path d="M12 14l3 3 5-5.500" fill="none" stroke="#D3FB52" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>Fair plan</b><small>Handshake concept</small></span></span>
    <ul>${items.map(([i, label]) => `<li>${label === "Events"
      ? `<a href="#employers" class="on" aria-current="page">${icon(i)}<span>${label}</span></a>`
      : `<button data-do="stub">${icon(i)}<span>${label}</span></button>`}</li>`).join("")}</ul>
    <div class="me"><span class="avatar" aria-hidden="true">MO</span><span>${student.name}<small>Class of ${student.classOf}</small></span></div>`;
}

const header = () => `
  <header class="fair">
    <p class="crumb">Career fairs at ${fair.school}</p>
    <h1>${fair.name}</h1>
    <p class="meta">${fair.date} · ${clockAm(fair.opens)} to ${clockAm(fair.closes)} · ${fair.place}</p>
    <nav class="tabs" aria-label="Career fair">
      <button data-do="stub">Details</button>
      ${[["employers", `Employers (${employers.length})`], ["plan", `My plan <em>New</em>`]].map(([id, label]) =>
        `<a href="#${id}" data-k="tab-${id}" ${view() === id ? 'class="on" aria-current="page"' : ""}>${label}</a>`).join("")}
    </nav>
  </header>`;

const options = (pairs, value) => pairs.map(([v, t]) => `<option value="${v}" ${v === value ? "selected" : ""}>${t}</option>`).join("");
const arrivals = Array.from({ length: 8 }, (_, i) => 600 + i * 30).map((t) => [t, clockAm(t)]);
const stays = [45, 60, 90, 120, 180].map((m) => [m, span(m)]);

const timeControls = () => `
  <label class="pill">Arrive <select data-set="start" data-k="start">${options(arrivals, state.start)}</select></label>
  <label class="pill">Stay <select data-set="stay" data-k="stay">${options(stays, state.stay)}</select></label>
  <label class="pill check"><input type="checkbox" data-set="sponsorship" data-k="sponsorship" ${state.sponsorship ? "checked" : ""}> I need visa sponsorship</label>`;

/* ---------- Employers tab: the page as it works today, plus one way into a plan ---------- */

function employerRows() {
  const q = ui.search.trim().toLowerCase();
  const shown = employers.filter((e) =>
    (!q || `${e.name} ${e.industry} ${e.role}`.toLowerCase().includes(q)) &&
    (!ui.major || e.majors?.includes(student.major)) &&
    (!ui.followingOnly || state.following.includes(e.id)))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!shown.length) return `<p class="empty">No employers match. Try a different search or turn off a filter.</p>`;
  return `<ul class="rows">${shown.map((e) => {
    const inPlan = state.order?.includes(e.id), met = state.done.some((d) => d.id === e.id), f = state.following.includes(e.id);
    return `<li>${logo(e)}
      <div class="who"><small>${e.industry}</small><h3>${e.name}</h3>
        <p>${e.role} · ${e.type}</p>
        <p class="dim">Booth ${e.booth} · ${e.majors ? e.majors.map((m) => majorNames[m]).join(", ") : "Majors not listed"}</p></div>
      <div class="acts">
        ${met ? `<span class="tag">Visited</span>` : inPlan ? `<span class="tag lime">In your plan</span>`
          : `<button class="btn ghost" data-do="add" data-id="${e.id}" data-k="add-${e.id}" aria-label="Add ${e.name} to plan">Add to plan</button>`}
        <button class="save ${f ? "on" : ""}" data-do="follow" data-id="${e.id}" data-k="follow-${e.id}" aria-pressed="${f}" aria-label="Follow ${e.name}">${icon("save")}</button>
      </div></li>`;
  }).join("")}</ul>`;
}

function employersView() {
  const hours = Math.round(timeToSeeEveryone(employers, state.start) / 60);
  return `
    <section class="offer" aria-labelledby="offer-h">
      <div><h2 id="offer-h">${state.order ? "Your plan is ready" : `Seeing all ${employers.length} employers would take about ${hours} hours`}</h2>
        <p>${state.order ? `${plural(state.order.length, "stop")} left, finishing by ${clockAm(endTime())}.` : "Say when you'll be there and we'll pick who to see, in an order that keeps you out of long lines."}</p></div>
      ${state.order ? `<a class="btn lime" href="#plan">Open my plan</a>`
        : `<div class="controls">${timeControls()}<button class="btn lime" data-do="make" data-k="make">Plan my visit</button></div>`}
    </section>
    <div class="filters">
      <label class="pill search">${icon("search")}<input type="search" id="search" placeholder="Search employers" aria-label="Search employers" value="${esc(ui.search)}"></label>
      <button class="pill" data-do="filter" data-id="major" data-k="f-major" aria-pressed="${ui.major}">Hiring my major</button>
      <button class="pill" data-do="filter" data-id="followingOnly" data-k="f-following" aria-pressed="${ui.followingOnly}">Following only</button>
    </div>
    <div id="rows">${employerRows()}</div>`;
}

/* ---------- Plan tab ---------- */

function lineNote(e, s) {
  const peak = waitAt(e, 720);
  if (s.arrive < 720 && peak - s.wait >= 6) return `Line about ${s.wait} min, up to ${peak} by noon`;
  if (s.arrive > 720 && peak - s.wait >= 6) return `Line about ${s.wait} min, down from ${peak} at noon`;
  return `Line about ${s.wait} min`;
}

function stopCard(s, i, F) {
  const e = live(s.id), f = F[s.id], back = state.later[s.id], next = i === 0, open = ui.open === s.id || (next && ui.open === null);
  const skill = f.shared[0];
  const intro = `Hi, I'm ${student.first}, a junior in ${student.majorName}. ${skill ? `I built ${student.projects[skill]}, and I'd like to hear about your ${e.role} role.` : `I'd like to hear about your ${e.role} role.`}`;
  const skip = `<button class="btn ghost" data-do="skip" data-id="${e.id}" data-k="skip-${e.id}" aria-label="Skip ${e.name}">Skip</button>`;
  return `<li class="stop ${next ? "next" : ""}">
    <div class="when"><b>${clock(s.arrive)}</b><span class="num">${state.done.length + i + 1}</span></div>
    <article>
      <div class="top"><button class="head" data-do="open" data-id="${e.id}" data-k="open-${e.id}" aria-expanded="${open}">
        ${logo(e)}<span class="who"><small>${next ? "Next stop · " : ""}Booth ${e.booth} · ${s.walk} min walk</small><strong>${e.name}</strong><span>${e.role}</span></span>
        <span class="chev" aria-hidden="true"></span></button>${next ? "" : skip}</div>
      <p class="why">${[...f.reasons, lineNote(e, s)].join(" · ")}</p>
      ${back ? `<p class="heads">${back.why === "crowded" ? "Too crowded" : "Not set up"} at ${clock(back.seen)}, so you're going back.</p>` : ""}
      ${s.idle >= 3 ? `<p class="heads">You have ${s.idle} min free before this. Good time for notes or water.</p>` : ""}
      ${[...f.blockers, ...f.checks, ...(e.leaves < fair.closes ? [`Packs up at ${clockAm(e.leaves)}.`] : [])].map((c) => `<p class="heads">${c}</p>`).join("")}
      ${open ? `<dl class="prep"><dt>Open with</dt><dd>${intro}</dd><dt>Ask</dt><dd>${e.ask}</dd></dl>
        <label class="notes">Notes<textarea rows="2" data-note="${e.id}" data-k="note-${e.id}" placeholder="Who you met, what to follow up on">${esc(state.notes[e.id] ?? "")}</textarea></label>` : ""}
      ${next ? `<div class="acts"><button class="btn" data-do="done" data-id="${e.id}" data-k="done">Talked to them</button>
        <button class="btn ghost" data-do="crowded" data-id="${e.id}" data-k="crowded">Too crowded</button>
        <button class="btn ghost" data-do="closed" data-id="${e.id}" data-k="closed">Not set up yet</button>
        ${skip}<button class="btn ghost" data-do="late" data-k="late">I'm 10 min behind</button></div>` : ""}
    </article></li>`;
}

const doneCard = (d) => {
  const e = byId[d.id];
  return `<li class="stop done"><div class="when"><b>${clock(d.arrive)}</b><span class="num">${icon("check")}</span></div>
    <article><p class="who"><small>Visited · Booth ${e.booth}</small><strong>${e.name}</strong></p>
    <label class="notes">Notes<textarea rows="2" data-note="${e.id}" data-k="note-${e.id}" placeholder="Who you met, what to follow up on">${esc(state.notes[e.id] ?? "")}</textarea></label></article></li>`;
};

function floorMap(stops) {
  const number = Object.fromEntries(stops.map((s, i) => [s.id, state.done.length + i + 1]));
  const visited = new Set(state.done.map((d) => d.id));
  let at = state.here?.id ?? null;
  const legs = stops.map((s, i) => {
    const p = route(at, s.id), b = boothAt(s.id); at = s.id;
    const edge = b.y < b.aisle ? b.y + b.h : b.y;
    return `<path class="leg ${i === 0 ? "now" : ""}" d="M${[...p, { x: b.front, y: edge }].map((q) => `${q.x} ${q.y}`).join("L")}"/>`;
  }).reverse().join("");
  const booths = employers.map((e) => {
    const b = boothAt(e.id), n = number[e.id];
    return `<g class="booth ${n ? "in" : visited.has(e.id) ? "was" : ""}"><title>${e.name}, booth ${e.id}</title>
      <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6"/><text x="${b.front}" y="${b.y + 25}">${n ?? e.id}</text></g>`;
  }).join("");
  const h = state.here && boothAt(state.here.id);
  const you = h ? `<g class="youhere"><rect x="${h.front - 17}" y="${h.aisle - 10}" width="34" height="20" rx="10"/><text x="${h.front}" y="${h.aisle + 4.5}">You</text></g>` : "";
  const label = stops.length ? `Floor map. Route: ${stops.map((s) => `${byId[s.id].name} at ${s.id}`).join(", then ")}.` : "Floor map with no stops left.";
  return `<svg class="map" viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="${h ? `You are at booth ${state.here.id}. ` : ""}${label}">
    ${booths}${legs}<circle class="you" cx="${MAP.door.x}" cy="${MAP.door.y}" r="5"/><text class="door" x="${MAP.door.x + 12}" y="${MAP.door.y + 4}">Entrance</text>${you}</svg>`;
}

function others(F) {
  const taken = new Set([...state.order, ...state.done.map((d) => d.id)]);
  const rest = employers.filter((e) => !taken.has(e.id)).sort((a, b) =>
    (F[a.id].blockers.length ? 1 : 0) - (F[b.id].blockers.length ? 1 : 0) || F[b.id].score - F[a.id].score);
  const why = (e) => {
    const f = F[e.id];
    if (state.skipped.includes(e.id)) return "You skipped them";
    if (state.later[e.id]) return `${state.later[e.id].why === "crowded" ? "Too crowded" : "Not set up"} at ${clock(state.later[e.id].seen)}, and there's no time to go back`;
    if (f.blockers.length) return f.blockers.join(" · ");
    if (f.score >= MIN_FIT) return `Good match, but there wasn't time. Line is about ${waitAt(live(e.id), Math.min(now(), fair.closes))} min.`;
    return e.majors?.includes(student.major) ? "Hiring your major, but not your skills" : e.majors ? "Didn't list your major" : "Didn't list any majors";
  };
  const shown = ui.showAll ? rest : rest.slice(0, 5);
  return `<section class="others"><h2>Not in your plan</h2><p class="dim">Add anyone you like. We'll make room by dropping your weakest match.</p>
    <ul class="rows small">${shown.map((e) => `<li>${logo(e)}<div class="who"><h3>${e.name}</h3><p>${why(e)}</p></div>
      <button class="btn ghost" data-do="add" data-id="${e.id}" data-k="add-${e.id}" aria-label="Add ${e.name} to plan">Add</button></li>`).join("")}</ul>
    ${rest.length > 5 ? `<button class="link" data-do="all" data-k="all">${ui.showAll ? "Show fewer" : `Show all ${rest.length}`}</button>` : ""}</section>`;
}

function planView() {
  if (!state.order) return `<section class="offer"><div><h2>How long do you have?</h2>
    <p>We'll pick who to see, in an order that keeps you out of long lines.</p></div>
    <div class="controls">${timeControls()}<button class="btn lime" data-do="make" data-k="make">Plan my visit</button></div></section>`;
  const F = fits(), { stops } = compute(state.order, F);
  const inLine = stops.reduce((t, s) => t + s.wait, 0);
  const summary = stops.length
    ? `${plural(stops.length, "employer")}${started() ? " left" : ""}, done by ${clockAm(stops.at(-1).end)}`
    : state.done.length ? `You talked to ${plural(state.done.length, "employer")}` : "Nothing fits this window";
  return `
    <div class="bar"><div class="controls">${timeControls()}</div><button class="link" data-do="reset" data-k="reset">Start over</button></div>
    <div class="plan">
      <section aria-labelledby="sum"><h2 id="sum">${summary}</h2>
        <p class="dim">${stops.length ? `About ${span(inLine)} of that is waiting in line. Matched on your major, skills and who you follow.`
          : state.done.length ? "Send a follow-up while they still remember you. Your notes are below." : "Try arriving earlier or staying longer."}</p>
        <ol class="stops">${state.done.map(doneCard).join("")}${stops.map((s, i) => stopCard(s, i, F)).join("")}</ol></section>
      <aside><div class="mapbox">${floorMap(stops)}</div>${others(F)}</aside>
    </div>`;
}

/* ---------- Render and events ---------- */

function render() {
  const key = document.activeElement?.dataset?.k;
  $("#main").innerHTML = header() + `<div class="body">${view() === "plan" ? planView() : employersView()}</div>`;
  if (key) (document.querySelector(`[data-k="${key}"]`) ?? $("#main")).focus({ preventScroll: true });
}

/** The student is at the booth but can't use it now: move it later and fill the gap with someone else. */
function comeBack(id, why, minutes) {
  const s = compute(state.order).stops[0];
  ui.open = null;
  change((st) => {
    st.here = { id, time: s.arrive }; st.late = 0;
    st.later[id] = { why, seen: s.arrive, from: s.arrive + minutes, stops: GO_BACK_AFTER };
    if (why === "crowded") st.busier[id] = (st.busier[id] ?? 0) + 1;
    st.order = st.order.filter((x) => x !== id);
    st.pinned = [...new Set([...st.pinned, id])]; // they wanted this one, so hold a place for it
  }, { ignore: [id], say: ({ stops }) => {
    const i = stops.findIndex((x) => x.id === id);
    if (i < 0) return "";
    return `You'll go back to ${byId[id].name} at ${clock(stops[i].arrive)}${i ? `, after ${plural(i, "other stop")}` : ""}.`;
  } });
}

const actions = {
  stub: () => toast("That page isn't part of this prototype."),
  make() { ui.open = null; change(() => {}, { scratch: true }); location.hash = "plan"; scrollTo(0, 0); },
  open(id) {
    const first = state.order[0], isOpen = ui.open === id || (ui.open === null && id === first);
    ui.open = isOpen ? "" : id; render();
  },
  done(id) {
    const s = compute(state.order).stops[0];
    ui.open = null;
    change((st) => { st.done.push({ id, arrive: s.arrive, end: s.end }); st.here = { id, time: s.end }; st.late = 0; delete st.later[id];
      for (const l of Object.values(st.later)) l.stops = Math.max(0, l.stops - 1); st.order = st.order.filter((x) => x !== id); },
      { ignore: [id], say: `Marked ${byId[id].name} as visited.` });
  },
  crowded: (id) => comeBack(id, "crowded", 20),
  closed: (id) => comeBack(id, "closed", 30),
  skip(id) {
    ui.open = null;
    change((st) => { st.skipped.push(id); st.pinned = st.pinned.filter((x) => x !== id); }, { ignore: [id], say: `Skipped ${byId[id].name}.` });
  },
  late: () => change((st) => { st.late += 10; }, { say: "Moved everything back 10 minutes." }),
  add(id) {
    change((st) => { st.pinned = [...new Set([...st.pinned, id])]; st.skipped = st.skipped.filter((x) => x !== id); },
      { ignore: [id], say: ({ order }) => (order.includes(id) ? `Added ${byId[id].name}.` : "") });
  },
  follow(id) {
    const on = state.following.includes(id);
    state.following = on ? state.following.filter((x) => x !== id) : [...state.following, id];
    save(); render();
  },
  filter(id) { ui[id] = !ui[id]; render(); },
  all() { ui.showAll = !ui.showAll; render(); },
  reset() {
    const before = structuredClone(state);
    state = { ...fresh(), following: state.following }; ui.open = null; save(); render(); toast("Plan cleared.", before);
  },
  undo() { if (undo) { state = { ...undo, notes: { ...undo.notes, ...state.notes }, following: state.following }; undo = null; ui.open = null; save(); render(); } $("#toast").classList.remove("show"); },
};

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-do]");
  if (b) actions[b.dataset.do](b.dataset.id);
});
document.addEventListener("change", (ev) => {
  const name = ev.target.dataset.set;
  if (!name) return;
  const value = ev.target.type === "checkbox" ? ev.target.checked : Number(ev.target.value);
  if (!state.order) { state[name] = value; save(); render(); return; }
  ui.open = null;
  // Before the fair, new times mean a new plan. Once you've started, adjust what's left.
  change((st) => { st[name] = value; }, { scratch: !started() });
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "search") { ui.search = ev.target.value; $("#rows").innerHTML = employerRows(); }
  if (ev.target.dataset.note) { state.notes[ev.target.dataset.note] = ev.target.value; save(); }
});
addEventListener("hashchange", () => { if (location.hash !== "#main") render(); });

renderNav();
render();
