// The planning logic. No DOM in here, so it can be tested on its own.

export const TALK = 6;        // minutes for one conversation
export const GO_BACK_AFTER = 3; // other stops to make before returning to a crowded or empty booth
export const MIN_FIT = 55;    // below this we don't suggest an employer, but you can still add one
const WALK_SPEED = 260;       // map units per minute in a crowded hall

/* ---------- Floor map ---------- */

// Booths sit in rows A-F, seven across. Rows share aisles: A+B, C+D, E+F.
export const MAP = { w: 440, h: 470, left: 18, right: 422, door: { x: 220, y: 452 } };
const AISLES = { A: 80, B: 80, C: 220, D: 220, E: 360, F: 360 };

export function boothAt(id) {
  const row = id[0], col = Number(id.slice(1)) - 1, aisle = AISLES[row];
  const above = "ACE".includes(row);
  return { x: 40 + col * 52, y: above ? aisle - 54 : aisle + 14, w: 48, h: 40, aisle, front: 64 + col * 52 };
}

const spot = (id) => (id ? { x: boothAt(id).front, y: boothAt(id).aisle } : MAP.door);

/** Points to walk through between two booths (null means the entrance). */
export function route(from, to) {
  const a = spot(from), b = spot(to);
  if (a.y === b.y) return [a, b];
  const viaLeft = a.x - MAP.left + (b.x - MAP.left);
  const viaRight = MAP.right - a.x + (MAP.right - b.x);
  const x = viaLeft <= viaRight ? MAP.left : MAP.right;
  // The entrance opens onto the bottom cross-aisle, so both cases turn at the side corridor.
  return [a, { x, y: a.y }, { x, y: b.y }, b];
}

export function walkMinutes(from, to) {
  const p = route(from, to);
  let d = 0;
  for (let i = 1; i < p.length; i++) d += Math.abs(p[i].x - p[i - 1].x) + Math.abs(p[i].y - p[i - 1].y);
  return Math.max(1, Math.round(d / WALK_SPEED));
}

/* ---------- Lines and fit ---------- */

/** Expected minutes in line. Faked: lines build to a peak at noon, then ease off. */
export function waitAt(employer, time) {
  const crowd = 0.35 + 0.65 * Math.exp(-(((time - 720) / 70) ** 2));
  return Math.round(employer.line * 6 * crowd);
}

const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** How well an employer suits a student, with the reasons in plain words. */
export function fit(employer, student, { sponsorship = false } = {}) {
  const reasons = [], checks = [], blockers = [];
  let score = 40;
  if (employer.type !== "Internship") blockers.push("Only hiring full-time");
  if (sponsorship && employer.sponsors === "no") blockers.push("Doesn't sponsor visas");
  if (sponsorship && employer.sponsors === "unknown") checks.push("They didn't say if they sponsor visas. Ask first.");

  if (!employer.majors) { score += 8; checks.push("They didn't list any majors, so check that yours counts."); }
  else if (employer.majors.includes(student.major)) { score += 25; reasons.push(`Hiring ${student.majorName} majors`); }
  else checks.push(`They didn't list ${student.majorName}. Some employers leave majors off, so it can be worth asking.`);

  const shared = employer.skills.filter((s) => student.skills.includes(s));
  score += shared.length * 10;
  if (shared.length) reasons.push(`Role uses your ${list(shared)}`);
  if (employer.following) { score += 15; reasons.push("You follow them"); }
  return { score: Math.min(100, score), reasons, checks, blockers, shared };
}

/* ---------- Schedule ---------- */

/**
 * Put real times on an ordered list of stops. Returns null if it doesn't fit.
 * ctx: { byId, start, end, at, notBefore } where `at` is the booth you're standing at (null for the
 * door), `notBefore` maps a booth to the earliest time worth going back to it, and `after` maps a
 * booth to how many other stops must come first.
 */
export function schedule(order, ctx) {
  const stops = [];
  let time = ctx.start, at = ctx.at ?? null;
  for (const id of order) {
    if (stops.length < (ctx.after?.[id] ?? 0)) return null;
    const e = ctx.byId[id];
    const walk = walkMinutes(at, id), arrive = Math.max(time + walk, ctx.notBefore?.[id] ?? 0);
    const idle = arrive - time - walk, wait = waitAt(e, arrive);
    const talk = arrive + wait, end = talk + TALK;
    if (end > ctx.end || end > e.leaves) return null;
    stops.push({ id, walk, idle, arrive, wait, talk, end });
    time = end; at = id;
  }
  return stops;
}

const finish = (order, ctx) => {
  const s = schedule(order, ctx);
  return s ? (s.length ? s.at(-1).end : ctx.start) : Infinity;
};

const insertAt = (order, id, i) => [...order.slice(0, i), id, ...order.slice(i)];

function bestInsert(order, id, ctx) {
  let best = null;
  for (let i = 0; i <= order.length; i++) {
    const next = insertAt(order, id, i), end = finish(next, ctx);
    if (end < (best?.end ?? Infinity)) best = { order: next, end };
  }
  return best;
}

/** Try moving each stop somewhere else, keeping any move that finishes sooner. */
function tighten(order, ctx) {
  for (let improved = true; improved; ) {
    improved = false;
    for (const id of order) {
      const best = bestInsert(order.filter((x) => x !== id), id, ctx);
      if (best && best.end < finish(order, ctx)) { order = best.order; improved = true; break; }
    }
  }
  return order;
}

/**
 * Choose who to visit and in what order.
 * - seed: the current plan. Given one, we change as little as possible, so a plan
 *   you're already following doesn't reshuffle under you.
 * - pinned: employers you added yourself. They go in first and are dropped last.
 * - exclude: skipped or already visited.
 * - after: see schedule(). If there isn't time for that many stops first, we settle for fewer
 *   rather than lose the booth.
 */
export function makePlan({ after = {}, ...options }) {
  const most = Math.max(0, ...Object.values(after));
  for (let less = 0; ; less++) {
    const eased = Object.fromEntries(Object.entries(after).map(([id, n]) => [id, Math.max(0, n - less)]));
    const plan = attempt({ ...options, after: eased });
    if (less >= most || !plan.unplaced.some((id) => after[id])) return plan;
  }
}

function attempt({ seed = null, pinned = [], exclude = [], fits, ...ctx }) {
  const out = new Set(exclude), pins = pinned.filter((id) => !out.has(id));
  const score = (id) => fits[id].score;
  const weakest = (ids) => [...ids].sort((a, b) => score(a) - score(b))[0];
  const without = (order, id) => order.filter((x) => x !== id);
  const waits = (id) => ctx.after[id] ?? 0;
  const pool = Object.keys(fits).filter((id) => !out.has(id) && !waits(id) && !fits[id].blockers.length && score(id) >= MIN_FIT);

  // The best match per minute spent, in its best position. Null when nothing else fits.
  const addBest = (order) => {
    const now = finish(order, ctx);
    let pick = null;
    for (const id of pool) {
      if (order.includes(id)) continue;
      const best = bestInsert(order, id, ctx);
      if (!best) continue;
      const value = score(id) ** 3 / Math.max(3, best.end - now);
      if (value > (pick?.value ?? 0)) pick = { ...best, value };
    }
    return pick?.order ?? null;
  };

  // Booths to go back to are placed fresh each time, once the stops before them are known.
  let order = (seed ?? []).filter((id) => !out.has(id) && !waits(id) && (pins.includes(id) || !fits[id].blockers.length));

  // 1. If the current plan no longer fits, drop the weakest matches first.
  while (order.length && !schedule(order, ctx)) {
    const loose = order.filter((id) => !pins.includes(id));
    order = without(order, weakest(loose.length ? loose : order));
  }

  // 2. Make room for anything the student added, bumping suggestions if needed.
  for (const id of [...pins].sort((a, b) => waits(a) - waits(b) || score(b) - score(a))) {
    if (order.includes(id)) continue;
    let trial = order;
    while (trial.length < waits(id)) {
      const more = addBest(trial);
      if (!more) break;
      trial = more;
    }
    for (;;) {
      const best = bestInsert(trial, id, ctx);
      if (best) { order = best.order; break; }
      const loose = trial.filter((x) => !pins.includes(x));
      if (!loose.length) break;
      trial = without(trial, weakest(loose));
    }
  }

  // 3. Fill the time left.
  for (;;) {
    if (!seed) order = tighten(order, ctx);
    const more = addBest(order);
    if (!more) break;
    order = more;
  }

  return { order, stops: schedule(order, ctx) ?? [], unplaced: pins.filter((id) => !order.includes(id)) };
}

/** Total minutes to queue for and talk to every employer, for the "you can't see them all" line. */
export const timeToSeeEveryone = (employers, at) => employers.reduce((t, e) => t + waitAt(e, at) + TALK + 1, 0);
